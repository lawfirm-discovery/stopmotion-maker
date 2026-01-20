import { PDFDocument, rgb, StandardFonts } from "pdf-lib";

export type PrintableSheetOptions = {
  title?: string;
  prompt: string;
  frames: Array<{
    index: number; // 1-based
    pngBytes?: Uint8Array; // optional image; fallback placeholder if missing
  }>;
  pageSize?: "A4";
  columns?: number;
  rows?: number;
};

const A4 = { width: 595.28, height: 841.89 }; // points

export async function renderPrintableSheetPdf(opts: PrintableSheetOptions) {
  const pageSize = opts.pageSize ?? "A4";
  const size = pageSize === "A4" ? A4 : A4;

  const columns = Math.max(1, Math.min(6, opts.columns ?? 4));
  const rows = Math.max(1, Math.min(10, opts.rows ?? 4));

  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([size.width, size.height]);

  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const margin = 36; // 0.5 inch
  const headerH = 72;
  const gutter = 10;

  // Header
  page.drawText(opts.title ?? "Stopmotion Maker — Printable Frames", {
    x: margin,
    y: size.height - margin - 18,
    size: 16,
    font: fontBold,
    color: rgb(0, 0, 0),
  });
  page.drawText(`Prompt: ${opts.prompt}`.slice(0, 140), {
    x: margin,
    y: size.height - margin - 40,
    size: 10,
    font,
    color: rgb(0.2, 0.2, 0.2),
  });

  const gridTop = size.height - margin - headerH;
  const gridLeft = margin;
  const gridW = size.width - margin * 2;
  const gridH = size.height - margin * 2 - headerH;

  const cellW = (gridW - gutter * (columns - 1)) / columns;
  const cellH = (gridH - gutter * (rows - 1)) / rows;

  const maxCells = columns * rows;
  const frames = opts.frames.slice(0, maxCells);

  for (let i = 0; i < frames.length; i++) {
    const r = Math.floor(i / columns);
    const c = i % columns;

    const x = gridLeft + c * (cellW + gutter);
    const yTop = gridTop - r * (cellH + gutter);
    const y = yTop - cellH;

    // cell border
    page.drawRectangle({
      x,
      y,
      width: cellW,
      height: cellH,
      borderColor: rgb(0.75, 0.75, 0.75),
      borderWidth: 1,
      color: rgb(1, 1, 1),
    });

    const labelH = 14;
    const imgPad = 6;
    const imgBox = {
      x: x + imgPad,
      y: y + labelH + imgPad,
      w: cellW - imgPad * 2,
      h: cellH - labelH - imgPad * 2,
    };

    const frame = frames[i];

    if (frame.pngBytes && frame.pngBytes.length > 0) {
      const png = await pdfDoc.embedPng(frame.pngBytes);
      const scale = Math.min(imgBox.w / png.width, imgBox.h / png.height);
      const w = png.width * scale;
      const h = png.height * scale;
      const cx = imgBox.x + (imgBox.w - w) / 2;
      const cy = imgBox.y + (imgBox.h - h) / 2;
      page.drawImage(png, { x: cx, y: cy, width: w, height: h });
    } else {
      // placeholder
      page.drawRectangle({
        x: imgBox.x,
        y: imgBox.y,
        width: imgBox.w,
        height: imgBox.h,
        color: rgb(0.98, 0.98, 0.98),
      });
      page.drawText("AI image placeholder", {
        x: imgBox.x + 8,
        y: imgBox.y + imgBox.h / 2,
        size: 8,
        font,
        color: rgb(0.55, 0.55, 0.55),
      });
    }

    // label
    page.drawText(`Frame ${frame.index}`, {
      x: x + 6,
      y: y + 4,
      size: 10,
      font: fontBold,
      color: rgb(0, 0, 0),
    });
  }

  return await pdfDoc.save();
}





