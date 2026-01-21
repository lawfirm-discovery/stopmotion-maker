import { z } from "zod";
import { renderPrintableSheetPdf } from "@/lib/print/pdf";
import { ContentType } from "@/lib/image-providers";

const schema = z.object({
  prompt: z.string().min(1).max(2000),
  contentType: z
    .enum(["stopmotion", "coloring"])
    .optional()
    .default("stopmotion"),
  columns: z.number().int().min(1).max(6).optional(),
  rows: z.number().int().min(1).max(10).optional(),
  // Selected images as base64
  images: z.array(z.object({
    index: z.number().int().min(1),
    base64: z.string(),
  })),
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

  const { prompt, contentType, columns, rows, images } = parsed.data;

  // Convert base64 to Uint8Array
  const frames = images.map((img) => ({
    index: img.index,
    pngBytes: Uint8Array.from(Buffer.from(img.base64, "base64")),
  }));

  // Determine title based on content type
  const title =
    contentType === "coloring"
      ? "Coloring Book"
      : "Stopmotion Frames";

  const pdfBytes = await renderPrintableSheetPdf({
    title,
    prompt,
    columns,
    rows,
    contentType: contentType as ContentType,
    frames,
  });

  const body = pdfBytes.buffer.slice(
    pdfBytes.byteOffset,
    pdfBytes.byteOffset + pdfBytes.byteLength
  ) as ArrayBuffer;

  const filename =
    contentType === "coloring" ? "coloring-book.pdf" : "stopmotion-sheets.pdf";

  return new Response(body, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
