import { API_ENDPOINTS } from "./config";
import { GenerationRequest, GenerationResponse } from "./types";

export async function generateImages(
  request: GenerationRequest
): Promise<GenerationResponse> {
  const response = await fetch(API_ENDPOINTS.generate, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error?.message || "Generation failed");
  }

  return response.json();
}

export async function generatePdf(
  prompt: string,
  contentType: string,
  images: Array<{ index: number; base64: string }>
): Promise<Blob> {
  const response = await fetch(API_ENDPOINTS.print, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ prompt, contentType, images }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error?.message || "PDF generation failed");
  }

  return response.blob();
}
