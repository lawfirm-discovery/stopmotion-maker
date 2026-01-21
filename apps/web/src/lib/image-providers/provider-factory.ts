import {
  ImageProvider,
  ImageProviderType,
  ImageGenerationRequest,
  ImageGenerationResponse,
  ProviderInfo,
  ContentType,
  ImageSettings,
} from "./types";
import { getOpenAIProvider } from "./openai-provider";
import {
  getStableDiffusionProvider,
  getGrokProvider,
} from "./local-gpu-provider";
import { toColoringBookImage } from "./image-processor";

// Get provider instance by type
export function getProvider(type: ImageProviderType): ImageProvider {
  switch (type) {
    case "openai":
      return getOpenAIProvider();
    case "stable_diffusion":
      return getStableDiffusionProvider();
    case "grok":
      return getGrokProvider();
    default:
      throw new Error(`Unknown provider type: ${type}`);
  }
}

// Get all available providers
export async function getAvailableProviders(): Promise<ProviderInfo[]> {
  const providers: ImageProvider[] = [
    getOpenAIProvider(),
    getStableDiffusionProvider(),
    getGrokProvider(),
  ];

  const results: ProviderInfo[] = [];

  for (const provider of providers) {
    const info = provider.getInfo();
    const available = await provider.isAvailable();
    results.push({ ...info, available });
  }

  return results;
}

// Retry helper with exponential backoff
async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  baseDelayMs: number = 2000  // Increased base delay for GPU recovery
): Promise<T> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      const errorMsg = lastError.message.substring(0, 50);
      console.error(`[Retry] Attempt ${attempt + 1}/${maxRetries} FAILED: ${errorMsg}`);

      if (attempt < maxRetries - 1) {
        const delay = baseDelayMs * Math.pow(2, attempt);
        console.log(`[Retry] Waiting ${delay}ms before retry...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  console.error(`[Retry] All ${maxRetries} attempts failed`);
  throw lastError;
}

// Process items with limited concurrency
async function processWithConcurrency<T, R>(
  items: T[],
  fn: (item: T, index: number) => Promise<R>,
  concurrency: number
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let currentIndex = 0;

  async function processNext(): Promise<void> {
    while (currentIndex < items.length) {
      const index = currentIndex++;
      results[index] = await fn(items[index], index);
    }
  }

  const workers = Array(Math.min(concurrency, items.length))
    .fill(null)
    .map(() => processNext());

  await Promise.all(workers);
  return results;
}

// Generate multiple frames for stopmotion (with concurrent generation)
export async function generateFrames(opts: {
  prompt: string;
  provider: ImageProviderType;
  model?: string;
  settings?: ImageSettings;
  contentType: ContentType;
  frameCount: number;
  concurrency?: number;
  maxRetries?: number;
  onProgress?: (current: number, total: number) => void;
}): Promise<ImageGenerationResponse[]> {
  const {
    prompt,
    provider,
    model,
    settings,
    contentType,
    frameCount,
    concurrency = 2,  // Generate 2 frames concurrently (GPU server rate limits at higher concurrency)
    maxRetries = 3,   // More retries to handle intermittent GPU overload
    onProgress
  } = opts;

  const providerInstance = getProvider(provider);
  const frameIndices = Array.from({ length: frameCount }, (_, i) => i + 1);
  let completedCount = 0;

  console.log(`[generateFrames] Starting generation of ${frameCount} frames with concurrency ${concurrency}`);
  const startTime = Date.now();

  const results = await processWithConcurrency(
    frameIndices,
    async (frameIndex) => {
      const request: ImageGenerationRequest = {
        prompt,
        provider,
        model,
        settings,
        contentType,
        frameIndex,
        totalFrames: frameCount,
      };

      // Try generation with retry logic
      let response: ImageGenerationResponse;
      try {
        response = await withRetry(
          () => providerInstance.generate(request),
          maxRetries
        );
      } catch (error) {
        // If all retries fail, return error response
        response = {
          success: false,
          error: error instanceof Error ? error.message : "Generation failed after retries",
        };
      }

      // Post-process coloring book images to ensure pure black/white line art
      if (contentType === "coloring" && response.success && response.imageData) {
        try {
          console.log(`[generateFrames] Post-processing coloring book image ${frameIndex}`);
          response.imageData = await toColoringBookImage(response.imageData, {
            threshold: 200,  // Higher value = more white (cleaner lines)
            lineThickness: "normal",
          });
          console.log(`[generateFrames] Post-processing complete for frame ${frameIndex}`);
        } catch (err) {
          console.error(`[generateFrames] Post-processing failed:`, err);
          // Continue with original image if post-processing fails
        }
      }

      completedCount++;
      onProgress?.(completedCount, frameCount);

      return response;
    },
    concurrency
  );

  const elapsed = Date.now() - startTime;
  const successCount = results.filter(r => r.success).length;
  console.log(`[generateFrames] Completed: ${successCount}/${frameCount} successful in ${elapsed}ms`);

  return results;
}

// Generate single preview image
export async function generatePreview(opts: {
  prompt: string;
  provider: ImageProviderType;
  model?: string;
  settings?: ImageSettings;
  contentType: ContentType;
}): Promise<ImageGenerationResponse> {
  const { prompt, provider, model, settings, contentType } = opts;

  const providerInstance = getProvider(provider);

  return providerInstance.generate({
    prompt,
    provider,
    model,
    settings,
    contentType,
    frameIndex: 1,
    totalFrames: 1,
  });
}

// Export types
export * from "./types";
