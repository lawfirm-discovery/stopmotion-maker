import sharp from "sharp";

/**
 * Convert an image to pure black and white line art
 * suitable for coloring books.
 *
 * Process:
 * 1. Convert to grayscale
 * 2. Apply threshold to get pure black/white
 * 3. Optionally invert if needed
 */
export async function toColoringBookImage(
  imageData: Uint8Array,
  options: {
    threshold?: number; // 0-255, default 200
    lineThickness?: "thin" | "normal" | "thick";
  } = {}
): Promise<Uint8Array> {
  const { threshold = 200, lineThickness = "normal" } = options;

  try {
    let pipeline = sharp(Buffer.from(imageData))
      // Convert to grayscale
      .grayscale()
      // Normalize to enhance contrast
      .normalize();

    // Apply slight blur for thicker lines if requested
    if (lineThickness === "thick") {
      pipeline = pipeline.blur(0.5);
    }

    // Apply threshold to convert to pure black and white
    // Pixels above threshold become white (255), below become black (0)
    const processed = await pipeline
      .threshold(threshold)
      .png()
      .toBuffer();

    return new Uint8Array(processed);
  } catch (error) {
    console.error("[ImageProcessor] Error processing image:", error);
    // Return original image if processing fails
    return imageData;
  }
}

/**
 * Check if sharp is available
 */
export async function isSharpAvailable(): Promise<boolean> {
  try {
    // Try to create a simple image to test sharp
    await sharp({
      create: {
        width: 1,
        height: 1,
        channels: 3,
        background: { r: 255, g: 255, b: 255 },
      },
    })
      .png()
      .toBuffer();
    return true;
  } catch {
    return false;
  }
}
