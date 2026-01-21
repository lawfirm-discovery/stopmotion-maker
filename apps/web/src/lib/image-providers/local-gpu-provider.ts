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

const LOCAL_GPU_URL =
  process.env.LOCAL_GPU_SERVER_URL || "https://40.40.40.10:8000";

type LocalGPUProviderType = "stable_diffusion" | "grok";

interface LocalGPUImageRequest {
  prompt: string;
  type: "image";
  provider: LocalGPUProviderType;
  model?: string;
  imageSettings?: {
    style: ImageStyle;
    quality: "standard" | "high" | "ultra";
    size: ImageSize;
  };
  numImages?: number;
  autoTranslate?: boolean;
}

interface LocalGPUImageResponse {
  success: boolean;
  fileUrl?: string;
  fileName?: string;
  fileType?: string;
  s3Key?: string;
  errorMessage?: string;
  imageData?: string; // base64
  metadata?: {
    provider: string;
    model: string;
    generationTimeMs: number;
  };
}

// Custom fetch that bypasses SSL verification for local servers
async function fetchWithSSLBypass(
  url: string,
  options: { method?: string; headers?: Record<string, string>; body?: string } = {}
): Promise<{ ok: boolean; status: number; statusText: string; text: () => Promise<string>; json: () => Promise<unknown>; arrayBuffer: () => Promise<ArrayBuffer> }> {
  // Dynamically set NODE_TLS_REJECT_UNAUTHORIZED for this request
  const originalValue = process.env.NODE_TLS_REJECT_UNAUTHORIZED;
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

  try {
    const response = await fetch(url, {
      method: options.method || "GET",
      headers: options.headers,
      body: options.body,
    });

    return response;
  } finally {
    // Restore original value
    if (originalValue !== undefined) {
      process.env.NODE_TLS_REJECT_UNAUTHORIZED = originalValue;
    } else {
      delete process.env.NODE_TLS_REJECT_UNAUTHORIZED;
    }
  }
}

export class LocalGPUProvider implements ImageProvider {
  readonly name: ImageProviderType;
  private localProviderType: LocalGPUProviderType;

  constructor(providerType: LocalGPUProviderType) {
    this.name = providerType;
    this.localProviderType = providerType;
  }

  async isAvailable(): Promise<boolean> {
    console.log(`[LocalGPU] Checking availability at ${LOCAL_GPU_URL}`);
    try {
      const response = await fetchWithSSLBypass(
        `${LOCAL_GPU_URL}/api/v1/ai-media-generation/health`,
        { method: "GET" }
      );
      const data = await response.json() as { status?: string };
      console.log(`[LocalGPU] Health check response:`, data);
      return data.status === "healthy";
    } catch (error) {
      console.error(`[LocalGPU] Health check failed:`, error);
      return false;
    }
  }

  getInfo(): ProviderInfo {
    if (this.localProviderType === "stable_diffusion") {
      return {
        name: "stable_diffusion",
        displayName: "Stable Diffusion (Local GPU)",
        description: "Local RTX6000 GPU Stable Diffusion",
        models: ["stable-diffusion-xl", "stable-diffusion-2.1"],
        supportedStyles: [
          "realistic",
          "artistic",
          "cartoon",
          "anime",
          "sketch",
          "watercolor",
        ],
        supportedSizes: ["1024x1024", "1024x768", "768x1024", "1536x1024"],
        available: true,
      };
    }

    return {
      name: "grok",
      displayName: "Grok (Local GPU)",
      description: "Local GPU Grok image generation",
      models: ["grok-2-image-1212"],
      supportedStyles: [
        "realistic",
        "artistic",
        "cartoon",
        "anime",
        "sketch",
        "watercolor",
      ],
      supportedSizes: ["1024x1024", "1024x768", "768x1024", "1536x1024"],
      available: true,
    };
  }

  async generate(
    request: ImageGenerationRequest
  ): Promise<ImageGenerationResponse> {
    const startTime = Date.now();
    console.log(`[LocalGPU] ========== Starting Generation ==========`);
    console.log(`[LocalGPU] Provider: ${this.localProviderType}`);
    console.log(`[LocalGPU] GPU Server URL: ${LOCAL_GPU_URL}`);
    console.log(`[LocalGPU] Request:`, JSON.stringify(request, null, 2));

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

      console.log(`[LocalGPU] Final prompt: ${finalPrompt}`);

      // Use artistic style for coloring book to get cleaner line art
      const effectiveStyle = request.contentType === "coloring"
        ? "artistic"
        : (request.settings?.style || "artistic");

      const requestBody: LocalGPUImageRequest = {
        prompt: finalPrompt,
        type: "image",
        provider: this.localProviderType,
        model: request.model || this.getDefaultModel(),
        imageSettings: {
          style: effectiveStyle,
          quality: request.settings?.quality || "high",
          size: this.mapSize(request.settings?.size),
        },
        numImages: 1,
        autoTranslate: true,
      };

      const apiUrl = `${LOCAL_GPU_URL}/api/v1/ai-media-generation/image`;
      console.log(`[LocalGPU] Calling API: ${apiUrl}`);
      console.log(`[LocalGPU] Request body:`, JSON.stringify(requestBody, null, 2));

      const response = await fetchWithSSLBypass(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      console.log(`[LocalGPU] Response status: ${response.status} ${response.statusText}`);

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`[LocalGPU] HTTP Error: ${response.status} - ${errorText}`);
        return {
          success: false,
          error: `HTTP ${response.status}: ${errorText}`,
        };
      }

      const data = await response.json() as LocalGPUImageResponse;
      console.log(`[LocalGPU] Response data:`, JSON.stringify({
        success: data.success,
        errorMessage: data.errorMessage,
        hasImageData: !!data.imageData,
        imageDataLength: data.imageData?.length,
        hasFileUrl: !!data.fileUrl,
        fileUrl: data.fileUrl,
        metadata: data.metadata,
      }, null, 2));

      if (!data.success) {
        console.error(`[LocalGPU] Generation failed: ${data.errorMessage}`);
        return {
          success: false,
          error: data.errorMessage || "Failed to generate image",
        };
      }

      // Get image data - either from base64 or from URL
      let imageData: Uint8Array;

      if (data.imageData) {
        console.log(`[LocalGPU] Got base64 image data, length: ${data.imageData.length}`);
        imageData = Uint8Array.from(
          Buffer.from(data.imageData, "base64")
        );
        console.log(`[LocalGPU] Decoded image size: ${imageData.length} bytes`);
      } else if (data.fileUrl) {
        // Detect placeholder URLs - these indicate the GPU server is overloaded
        if (data.fileUrl.includes("placeholder.com") || data.fileUrl.includes("Setup+Required")) {
          console.error(`[LocalGPU] GPU server returned placeholder - server may be overloaded`);
          throw new Error("GPU server overloaded - returned placeholder instead of image");
        }

        console.log(`[LocalGPU] Fetching image from URL: ${data.fileUrl}`);
        const imageResponse = await fetchWithSSLBypass(data.fileUrl);
        if (!imageResponse.ok) {
          console.error(`[LocalGPU] Failed to fetch image: ${imageResponse.status}`);
          return {
            success: false,
            error: `Failed to fetch image: ${imageResponse.status}`,
          };
        }
        const arrayBuffer = await imageResponse.arrayBuffer();
        imageData = new Uint8Array(arrayBuffer);
        console.log(`[LocalGPU] Fetched image, size: ${imageData.length} bytes`);
      } else {
        console.error(`[LocalGPU] No image data in response`);
        return {
          success: false,
          error: "No image data received",
        };
      }

      const elapsed = Date.now() - startTime;
      console.log(`[LocalGPU] ========== Generation Complete ==========`);
      console.log(`[LocalGPU] Success! Time: ${elapsed}ms, Size: ${imageData.length} bytes`);

      return {
        success: true,
        imageData,
        metadata: {
          provider: this.name,
          model: request.model || this.getDefaultModel(),
          generationTimeMs: elapsed,
        },
      };
    } catch (error) {
      console.error(`[LocalGPU] ========== Exception ==========`);
      console.error(`[LocalGPU] Error:`, error);
      if (error instanceof Error) {
        console.error(`[LocalGPU] Stack:`, error.stack);
      }
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private getDefaultModel(): string {
    return this.localProviderType === "stable_diffusion"
      ? "stable-diffusion-xl"
      : "grok-2-image-1212";
  }

  private mapSize(size?: ImageSize): ImageSize {
    return size || "1024x1024";
  }
}

// Singleton instances
let stableDiffusionInstance: LocalGPUProvider | null = null;
let grokInstance: LocalGPUProvider | null = null;

export function getStableDiffusionProvider(): LocalGPUProvider {
  if (!stableDiffusionInstance) {
    stableDiffusionInstance = new LocalGPUProvider("stable_diffusion");
  }
  return stableDiffusionInstance;
}

export function getGrokProvider(): LocalGPUProvider {
  if (!grokInstance) {
    grokInstance = new LocalGPUProvider("grok");
  }
  return grokInstance;
}
