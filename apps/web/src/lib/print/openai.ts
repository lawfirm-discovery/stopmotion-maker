import OpenAI from "openai";

export async function generateFramePngsWithOpenAI({
  prompt,
  frames,
  size = "512x512",
}: {
  prompt: string;
  frames: number;
  size?: "256x256" | "512x512" | "1024x1024";
}): Promise<Uint8Array[]> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return [];

  const client = new OpenAI({ apiKey });

  const out: Uint8Array[] = [];

  for (let i = 1; i <= frames; i++) {
    const framePrompt =
      `${prompt}\n\n` +
      `This is frame ${i}/${frames}. Keep the character and background consistent. Slight motion only.`;

    const res = await client.images.generate({
      model: "gpt-image-1",
      prompt: framePrompt,
      size,
    });

    const b64 = res.data?.[0]?.b64_json;
    if (!b64) continue;
    out.push(Uint8Array.from(Buffer.from(b64, "base64")));
  }

  return out;
}





