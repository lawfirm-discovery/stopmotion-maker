import { PDFDocument, PDFPage, PDFFont, rgb, StandardFonts } from "pdf-lib";

export type ContentType = "stopmotion" | "coloring";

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
  contentType?: ContentType;
};

const A4 = { width: 595.28, height: 841.89 }; // points

export async function renderPrintableSheetPdf(opts: PrintableSheetOptions) {
  const pageSize = opts.pageSize ?? "A4";
  const size = pageSize === "A4" ? A4 : A4;

  const isColoring = opts.contentType === "coloring";

  // Coloring book: larger images (2x2 grid), Stopmotion: more frames (4x4 grid)
  const defaultColumns = isColoring ? 2 : 4;
  const defaultRows = isColoring ? 2 : 4;

  const columns = Math.max(1, Math.min(6, opts.columns ?? defaultColumns));
  const rows = Math.max(1, Math.min(10, opts.rows ?? defaultRows));
  const cellsPerPage = columns * rows;

  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const margin = 36; // 0.5 inch
  const headerH = 72;
  const gutter = 10;

  const defaultTitle = isColoring ? "Coloring Book" : "Stopmotion Frames";

  const gridW = size.width - margin * 2;
  const gridH = size.height - margin * 2 - headerH;
  const cellW = (gridW - gutter * (columns - 1)) / columns;
  const cellH = (gridH - gutter * (rows - 1)) / rows;

  // Calculate number of pages needed
  const totalPages = Math.ceil(opts.frames.length / cellsPerPage);

  for (let pageNum = 0; pageNum < totalPages; pageNum++) {
    const page = pdfDoc.addPage([size.width, size.height]);
    const pageFrames = opts.frames.slice(
      pageNum * cellsPerPage,
      (pageNum + 1) * cellsPerPage
    );

    // Header
    const titleText = totalPages > 1
      ? `${opts.title ?? defaultTitle} (Page ${pageNum + 1}/${totalPages})`
      : (opts.title ?? defaultTitle);

    page.drawText(titleText, {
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

    // Draw frames on this page
    for (let i = 0; i < pageFrames.length; i++) {
      const frame = pageFrames[i];
      const r = Math.floor(i / columns);
      const c = i % columns;

      const x = gridLeft + c * (cellW + gutter);
      const yTop = gridTop - r * (cellH + gutter);
      const y = yTop - cellH;

      // Cell border - thinner for coloring book
      page.drawRectangle({
        x,
        y,
        width: cellW,
        height: cellH,
        borderColor: rgb(0.75, 0.75, 0.75),
        borderWidth: isColoring ? 0.5 : 1,
        color: rgb(1, 1, 1),
      });

      const labelH = isColoring ? 0 : 14; // No label for coloring book (cleaner look)
      const imgPad = isColoring ? 2 : 6; // Less padding for coloring book
      const imgBox = {
        x: x + imgPad,
        y: y + labelH + imgPad,
        w: cellW - imgPad * 2,
        h: cellH - labelH - imgPad * 2,
      };

      if (frame.pngBytes && frame.pngBytes.length > 0) {
        const png = await pdfDoc.embedPng(frame.pngBytes);
        const scale = Math.min(imgBox.w / png.width, imgBox.h / png.height);
        const w = png.width * scale;
        const h = png.height * scale;
        const cx = imgBox.x + (imgBox.w - w) / 2;
        const cy = imgBox.y + (imgBox.h - h) / 2;
        page.drawImage(png, { x: cx, y: cy, width: w, height: h });
      } else {
        // Placeholder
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

      // Label - only for stopmotion (coloring book has cleaner look without labels)
      if (!isColoring) {
        const label = `Frame ${frame.index}`;
        page.drawText(label, {
          x: x + 6,
          y: y + 4,
          size: 10,
          font: fontBold,
          color: rgb(0, 0, 0),
        });
      }
    }
  }

  return await pdfDoc.save();
}
