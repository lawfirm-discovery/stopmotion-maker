import OpenAI from "openai";
import {
  ImageProvider,
  ImageProviderType,
  ImageGenerationRequest,
  ImageGenerationResponse,
  ProviderInfo,
  ImageStyle,
  ImageSize,
  toColoringBookPrompt,
  toStopmotionFramePrompt,
} from "./types";

export class OpenAIProvider implements ImageProvider {
  readonly name: ImageProviderType = "openai";
  private client: OpenAI | null = null;

  private getClient(): OpenAI | null {
    if (this.client) return this.client;
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) return null;
    this.client = new OpenAI({ apiKey });
    return this.client;
  }

  async isAvailable(): Promise<boolean> {
    return !!process.env.OPENAI_API_KEY;
  }

  getInfo(): ProviderInfo {
    return {
      name: "openai",
      displayName: "OpenAI DALL-E",
      description: "OpenAI의 DALL-E 모델을 사용한 고품질 이미지 생성",
      models: ["gpt-image-1"],
      supportedStyles: ["realistic", "artistic", "cartoon", "anime"],
      supportedSizes: ["256x256", "512x512", "1024x1024"],
      available: !!process.env.OPENAI_API_KEY,
    };
  }

  async generate(
    request: ImageGenerationRequest
  ): Promise<ImageGenerationResponse> {
    const client = this.getClient();
    if (!client) {
      return {
        success: false,
        error: "OpenAI API key not configured",
      };
    }

    const startTime = Date.now();

    try {
      // Build prompt based on content type
      let finalPrompt = request.prompt;

      if (request.contentType === "coloring") {
        finalPrompt = toColoringBookPrompt(request.prompt);
      } else if (
        request.contentType === "stopmotion" &&
        request.frameIndex &&
        request.totalFrames
      ) {
        finalPrompt = toStopmotionFramePrompt(
          request.prompt,
          request.frameIndex,
          request.totalFrames
        );
      }

      // Map size to OpenAI supported sizes
      const size = this.mapSize(request.settings?.size);

      const response = await client.images.generate({
        model: request.model || "gpt-image-1",
        prompt: finalPrompt,
        size,
      });

      const b64 = response.data?.[0]?.b64_json;
      if (!b64) {
        return {
          success: false,
          error: "No image data received from OpenAI",
        };
      }

      const imageData = Uint8Array.from(Buffer.from(b64, "base64"));

      return {
        success: true,
        imageData,
        metadata: {
          provider: "openai",
          model: request.model || "gpt-image-1",
          generationTimeMs: Date.now() - startTime,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private mapSize(
    size?: ImageSize
  ): "256x256" | "512x512" | "1024x1024" {
    switch (size) {
      case "256x256":
        return "256x256";
      case "1024x1024":
      case "1024x768":
      case "768x1024":
      case "1536x1024":
        return "1024x1024";
      default:
        return "512x512";
    }
  }
}

// Singleton instance
let instance: OpenAIProvider | null = null;

export function getOpenAIProvider(): OpenAIProvider {
  if (!instance) {
    instance = new OpenAIProvider();
  }
  return instance;
}
