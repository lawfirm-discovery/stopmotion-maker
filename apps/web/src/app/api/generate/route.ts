import { z } from "zod";

import {
  generateFrames,
  ImageProviderType,
  ContentType,
  ImageStyle,
  ImageQuality,
  ImageSize,
} from "@/lib/image-providers";

const schema = z.object({
  prompt: z.string().min(1).max(2000),
  frames: z.number().int().min(1).max(24).default(12),
  provider: z
    .enum(["openai", "stable_diffusion", "grok"])
    .optional()
    .default("stable_diffusion"),
  contentType: z
    .enum(["stopmotion", "coloring"])
    .optional()
    .default("stopmotion"),
  imageSettings: z
    .object({
      style: z
        .enum([
          "realistic",
          "artistic",
          "cartoon",
          "anime",
          "sketch",
          "watercolor",
        ])
        .optional(),
      quality: z.enum(["standard", "high", "ultra"]).optional(),
      size: z
        .enum([
          "256x256",
          "512x512",
          "1024x1024",
          "1024x768",
          "768x1024",
          "1536x1024",
        ])
        .optional(),
    })
    .optional(),
  model: z.string().optional(),
  concurrency: z.number().int().min(1).max(10).optional(),
  maxRetries: z.number().int().min(0).max(5).optional(),
});

export async function POST(req: Request) {
  const json = await req.json().catch(() => null);
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    return Response.json(
      { error: "INVALID_INPUT", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const {
    prompt,
    frames,
    provider,
    contentType,
    imageSettings,
    model,
    concurrency,
    maxRetries,
  } = parsed.data;

  try {
    const results = await generateFrames({
      prompt,
      provider: provider as ImageProviderType,
      model,
      settings: imageSettings
        ? {
            style: imageSettings.style as ImageStyle,
            quality: imageSettings.quality as ImageQuality,
            size: imageSettings.size as ImageSize,
          }
        : undefined,
      contentType: contentType as ContentType,
      frameCount: frames,
      concurrency,
      maxRetries,
    });

    // Convert to base64 for preview
    const images = results.map((r, idx) => ({
      index: idx + 1,
      success: r.success,
      error: r.error,
      base64: r.success && r.imageData
        ? Buffer.from(r.imageData).toString("base64")
        : null,
      metadata: r.metadata,
    }));

    return Response.json({
      success: true,
      images,
      prompt,
      contentType,
    });
  } catch (error) {
    console.error("Image generation failed:", error);
    return Response.json(
      { error: "GENERATION_FAILED", message: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
