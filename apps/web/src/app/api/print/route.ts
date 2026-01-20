import { z } from "zod";

import { generateFramePngsWithOpenAI } from "@/lib/print/openai";
import { renderPrintableSheetPdf } from "@/lib/print/pdf";

const schema = z.object({
  prompt: z.string().min(1).max(2000),
  frames: z.number().int().min(1).max(24).default(12),
  columns: z.number().int().min(1).max(6).optional(),
  rows: z.number().int().min(1).max(10).optional(),
  useAi: z.boolean().optional().default(true),
});

export async function POST(req: Request) {
  const json = await req.json().catch(() => null);
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    return Response.json(
      { error: "INVALID_INPUT", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { prompt, frames, columns, rows, useAi } = parsed.data;

  let pngs: Uint8Array[] = [];
  if (useAi) {
    try {
      pngs = await generateFramePngsWithOpenAI({ prompt, frames });
    } catch {
      pngs = [];
    }
  }

  const pdfBytes = await renderPrintableSheetPdf({
    prompt,
    columns,
    rows,
    frames: Array.from({ length: frames }, (_, idx) => ({
      index: idx + 1,
      pngBytes: pngs[idx],
    })),
  });

  const body = pdfBytes.buffer.slice(
    pdfBytes.byteOffset,
    pdfBytes.byteOffset + pdfBytes.byteLength,
  ) as ArrayBuffer;

  return new Response(body, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="stopmotion-sheets.pdf"',
      "Cache-Control": "no-store",
    },
  });
}


