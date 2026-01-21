// Image Provider Types

export type ImageProviderType = "openai" | "stable_diffusion" | "grok";

export type ImageStyle =
  | "realistic"
  | "artistic"
  | "cartoon"
  | "anime"
  | "sketch"
  | "watercolor";

export type ImageQuality = "standard" | "high" | "ultra";

export type ImageSize =
  | "256x256"
  | "512x512"
  | "1024x1024"
  | "1024x768"
  | "768x1024"
  | "1536x1024";

export type ContentType = "stopmotion" | "coloring";

export interface ImageSettings {
  style?: ImageStyle;
  quality?: ImageQuality;
  size?: ImageSize;
}

export interface ImageGenerationRequest {
  prompt: string;
  provider: ImageProviderType;
  model?: string;
  settings?: ImageSettings;
  contentType?: ContentType;
  frameIndex?: number;
  totalFrames?: number;
}

export interface ImageGenerationResponse {
  success: boolean;
  imageData?: Uint8Array;
  error?: string;
  metadata?: {
    provider: ImageProviderType;
    model?: string;
    generationTimeMs?: number;
  };
}

export interface ProviderInfo {
  name: ImageProviderType;
  displayName: string;
  description: string;
  models: string[];
  supportedStyles: ImageStyle[];
  supportedSizes: ImageSize[];
  available: boolean;
}

export interface ImageProvider {
  readonly name: ImageProviderType;
  isAvailable(): Promise<boolean>;
  generate(request: ImageGenerationRequest): Promise<ImageGenerationResponse>;
  getInfo(): ProviderInfo;
}

// Coloring book prompt modifier
export function toColoringBookPrompt(prompt: string): string {
  return `coloring book page, simple line art of ${prompt}, black ink outlines only, perfectly white background, absolutely no shading no gray no gradients, bold clean strokes, printable coloring sheet for children, minimal detail, thick consistent line weight`;
}

// Stopmotion frame prompt modifier
export function toStopmotionFramePrompt(
  prompt: string,
  frameIndex: number,
  totalFrames: number
): string {
  return `${prompt}

This is frame ${frameIndex}/${totalFrames}.
Keep the character and background consistent across all frames.
Show slight, incremental motion only.
Maintain the same art style throughout the sequence.`;
}
