export type ContentType = "stopmotion" | "coloring";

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

export interface GeneratedImage {
  index: number;
  success: boolean;
  error?: string;
  base64: string | null;
  selected: boolean;
}

export interface GenerationRequest {
  prompt: string;
  frames: number;
  provider: ImageProviderType;
  contentType: ContentType;
  imageSettings?: {
    style: ImageStyle;
    quality: ImageQuality;
    size: ImageSize;
  };
}

export interface GenerationResponse {
  success: boolean;
  images: Array<{
    index: number;
    success: boolean;
    error?: string;
    base64: string | null;
  }>;
  prompt: string;
  contentType: ContentType;
}
