"use client";

import { useState, useMemo } from "react";
import { signIn, signOut, useSession } from "next-auth/react";
import Link from "next/link";
import { ArrowLeft, Download, Loader2, Check, X, RefreshCw, ImageDown, FileArchive } from "lucide-react";
import JSZip from "jszip";

import {
  ContentTypeSelector,
  ContentType,
} from "@/components/generation/content-type-selector";
import {
  ProviderSelector,
  ImageProviderType,
} from "@/components/generation/provider-selector";
import {
  StyleSettings,
  ImageStyle,
  ImageQuality,
  ImageSize,
} from "@/components/generation/style-settings";
import { ShimmerButton } from "@/components/ui/shimmer-button";

type GeneratedImage = {
  index: number;
  success: boolean;
  error?: string;
  base64: string | null;
  selected: boolean;
};

export default function CreatePage() {
  const { data: session, status } = useSession();

  // Content settings
  const [contentType, setContentType] = useState<ContentType>("stopmotion");
  const [prompt, setPrompt] = useState(
    "A cute lemon character waving. White background. Minimal motion between frames."
  );
  const [frames, setFrames] = useState(12);

  // Default prompts for each content type
  const defaultPrompts = {
    stopmotion: "A cute lemon character waving. White background. Minimal motion between frames.",
    coloring: "a cute cat playing with a ball",
  };

  // Handle content type change
  function handleContentTypeChange(newType: ContentType) {
    setContentType(newType);
    // Adjust frame count and prompt based on content type
    if (newType === "coloring") {
      setFrames(4); // Fewer designs for coloring book
      if (prompt === defaultPrompts.stopmotion) {
        setPrompt(defaultPrompts.coloring);
      }
    } else {
      setFrames(12); // More frames for stopmotion
      if (prompt === defaultPrompts.coloring) {
        setPrompt(defaultPrompts.stopmotion);
      }
    }
  }

  // Provider settings
  const [provider, setProvider] = useState<ImageProviderType>("stable_diffusion");
  const [style, setStyle] = useState<ImageStyle>("artistic");
  const [quality, setQuality] = useState<ImageQuality>("high");
  const [size, setSize] = useState<ImageSize>("1024x1024");

  // UI state
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Generated images for preview
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
  const [showPreview, setShowPreview] = useState(false);

  const isLocalGPU = provider === "stable_diffusion" || provider === "grok";
  const canSubmit = useMemo(
    () => prompt.trim().length > 0 && !loading,
    [prompt, loading]
  );

  const selectedImages = useMemo(
    () => generatedImages.filter((img) => img.selected && img.base64),
    [generatedImages]
  );

  async function onGenerate() {
    setError(null);
    setLoading(true);
    setGeneratedImages([]);
    setShowPreview(false);

    try {
      const body: Record<string, unknown> = {
        prompt,
        frames,
        provider,
        contentType,
      };

      if (isLocalGPU) {
        body.imageSettings = { style, quality, size };
      }

      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j?.error ?? "GENERATION_FAILED");
      }

      const data = await res.json();

      // Set generated images with all selected by default
      const images: GeneratedImage[] = data.images.map((img: {
        index: number;
        success: boolean;
        error?: string;
        base64: string | null;
      }) => ({
        ...img,
        selected: img.success && img.base64 !== null,
      }));

      setGeneratedImages(images);
      setShowPreview(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "UNKNOWN_ERROR");
    } finally {
      setLoading(false);
    }
  }

  function toggleImageSelection(index: number) {
    setGeneratedImages((prev) =>
      prev.map((img) =>
        img.index === index ? { ...img, selected: !img.selected } : img
      )
    );
  }

  function selectAll() {
    setGeneratedImages((prev) =>
      prev.map((img) => ({ ...img, selected: img.success && img.base64 !== null }))
    );
  }

  function deselectAll() {
    setGeneratedImages((prev) =>
      prev.map((img) => ({ ...img, selected: false }))
    );
  }

  async function onDownloadPdf() {
    if (selectedImages.length === 0) {
      setError("Please select at least one image");
      return;
    }

    setDownloading(true);
    setError(null);

    try {
      const res = await fetch("/api/print", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          contentType,
          images: selectedImages.map((img) => ({
            index: img.index,
            base64: img.base64,
          })),
        }),
      });

      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j?.error ?? "PDF_GENERATION_FAILED");
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download =
        contentType === "coloring"
          ? "coloring-book.pdf"
          : "stopmotion-sheets.pdf";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "UNKNOWN_ERROR");
    } finally {
      setDownloading(false);
    }
  }

  // Download single image
  function downloadSingleImage(img: GeneratedImage) {
    if (!img.base64) return;

    const a = document.createElement("a");
    a.href = `data:image/png;base64,${img.base64}`;
    a.download = contentType === "coloring"
      ? `coloring-${img.index}.png`
      : `frame-${img.index}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  // Download all selected images as ZIP
  async function onDownloadZip() {
    if (selectedImages.length === 0) {
      setError("Please select at least one image");
      return;
    }

    setDownloading(true);
    setError(null);

    try {
      const zip = new JSZip();
      const folderName = contentType === "coloring" ? "coloring-book" : "stopmotion-frames";
      const folder = zip.folder(folderName);

      if (!folder) {
        throw new Error("Failed to create ZIP folder");
      }

      for (const img of selectedImages) {
        if (img.base64) {
          const fileName = contentType === "coloring"
            ? `coloring-${img.index}.png`
            : `frame-${img.index.toString().padStart(3, "0")}.png`;

          // Convert base64 to binary
          const binaryData = atob(img.base64);
          const bytes = new Uint8Array(binaryData.length);
          for (let i = 0; i < binaryData.length; i++) {
            bytes[i] = binaryData.charCodeAt(i);
          }

          folder.file(fileName, bytes);
        }
      }

      const blob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = contentType === "coloring"
        ? "coloring-book-images.zip"
        : "stopmotion-frames.zip";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "UNKNOWN_ERROR");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-950 dark:text-white">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-lg border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-2 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="hidden sm:block">Back</span>
          </Link>

          <h1 className="font-semibold">Create New</h1>

          <div className="flex items-center gap-2">
            {status === "authenticated" ? (
              <button
                onClick={() => signOut()}
                className="px-3 py-1.5 text-sm rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
              >
                Logout
              </button>
            ) : (
              <button
                onClick={() => signIn("google")}
                className="px-3 py-1.5 text-sm rounded-lg bg-black dark:bg-white text-white dark:text-black"
              >
                Login
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8 space-y-8">
        {/* Step 1: Content Type */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-full bg-black dark:bg-white text-white dark:text-black flex items-center justify-center text-sm font-medium">
              1
            </span>
            <h2 className="text-lg font-medium">Content Type</h2>
          </div>
          <ContentTypeSelector value={contentType} onChange={handleContentTypeChange} />
        </section>

        {/* Step 2: Provider */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-full bg-black dark:bg-white text-white dark:text-black flex items-center justify-center text-sm font-medium">
              2
            </span>
            <h2 className="text-lg font-medium">AI Provider</h2>
          </div>
          <ProviderSelector value={provider} onChange={setProvider} />

          {isLocalGPU && (
            <StyleSettings
              style={style}
              quality={quality}
              size={size}
              onStyleChange={setStyle}
              onQualityChange={setQuality}
              onSizeChange={setSize}
            />
          )}
        </section>

        {/* Step 3: Prompt & Settings */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-full bg-black dark:bg-white text-white dark:text-black flex items-center justify-center text-sm font-medium">
              3
            </span>
            <h2 className="text-lg font-medium">Prompt</h2>
          </div>

          <div className="space-y-4 p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
            <div className="space-y-2">
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                Prompt
              </label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                rows={4}
                className="w-full resize-none rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-black dark:focus:ring-white transition-shadow"
                placeholder={
                  contentType === "coloring"
                    ? "Describe the coloring book design..."
                    : "Describe the stopmotion scene..."
                }
              />
            </div>

            <div className="flex flex-wrap items-center gap-6">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  {contentType === "coloring" ? "Number of Designs" : "Number of Frames"}
                </label>
                <input
                  type="number"
                  min={1}
                  max={24}
                  value={frames}
                  onChange={(e) => setFrames(Number(e.target.value) || 12)}
                  className="w-24 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Error */}
        {error && (
          <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950 px-4 py-3 text-sm text-red-800 dark:text-red-200">
            {error}
          </div>
        )}

        {/* Generate Button */}
        {!showPreview && (
          <section className="flex justify-center pt-4">
            <ShimmerButton
              disabled={!canSubmit}
              onClick={onGenerate}
              className="px-8 py-4 text-lg disabled:opacity-50 disabled:cursor-not-allowed"
              shimmerColor="#ffffff"
              background={loading ? "rgba(100, 100, 100, 0.9)" : "rgba(0, 0, 0, 0.9)"}
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Generating...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  Generate Preview
                </span>
              )}
            </ShimmerButton>
          </section>
        )}

        {/* Preview Section */}
        {showPreview && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-black dark:bg-white text-white dark:text-black flex items-center justify-center text-sm font-medium">
                  4
                </span>
                <h2 className="text-lg font-medium">
                  Preview & Select ({selectedImages.length}/{generatedImages.filter(i => i.success).length} selected)
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={selectAll}
                  className="px-3 py-1.5 text-sm rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
                >
                  Select All
                </button>
                <button
                  onClick={deselectAll}
                  className="px-3 py-1.5 text-sm rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
                >
                  Deselect All
                </button>
                <button
                  onClick={() => {
                    setShowPreview(false);
                    setGeneratedImages([]);
                  }}
                  className="px-3 py-1.5 text-sm rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors flex items-center gap-1"
                >
                  <RefreshCw className="w-4 h-4" />
                  Regenerate
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {generatedImages.map((img) => (
                <div
                  key={img.index}
                  onClick={() => img.success && img.base64 && toggleImageSelection(img.index)}
                  className={`relative aspect-square rounded-xl border-2 overflow-hidden cursor-pointer transition-all ${
                    img.selected
                      ? "border-green-500 ring-2 ring-green-500/30"
                      : "border-zinc-200 dark:border-zinc-700 hover:border-zinc-400"
                  } ${!img.success || !img.base64 ? "opacity-50 cursor-not-allowed" : ""}`}
                >
                  {img.base64 ? (
                    <img
                      src={`data:image/png;base64,${img.base64}`}
                      alt={`Frame ${img.index}`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-zinc-100 dark:bg-zinc-800">
                      <X className="w-8 h-8 text-zinc-400" />
                    </div>
                  )}

                  {/* Selection indicator */}
                  {img.selected && (
                    <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-green-500 flex items-center justify-center">
                      <Check className="w-4 h-4 text-white" />
                    </div>
                  )}

                  {/* Frame number and download button */}
                  <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-xs px-2 py-1 flex items-center justify-between">
                    <span>{contentType === "coloring" ? `Design ${img.index}` : `Frame ${img.index}`}</span>
                    {img.success && img.base64 && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          downloadSingleImage(img);
                        }}
                        className="p-1 hover:bg-white/20 rounded transition-colors"
                        title="Download image"
                      >
                        <ImageDown className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  {/* Error indicator */}
                  {!img.success && (
                    <div className="absolute inset-0 flex items-center justify-center bg-red-500/20">
                      <span className="text-xs text-red-600 dark:text-red-400 px-2 text-center">
                        {img.error || "Failed"}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Download Buttons */}
            <div className="flex flex-col sm:flex-row justify-center gap-4 pt-4">
              {/* Download as ZIP */}
              <ShimmerButton
                disabled={selectedImages.length === 0 || downloading}
                onClick={onDownloadZip}
                className="px-6 py-3 text-base disabled:opacity-50 disabled:cursor-not-allowed"
                shimmerColor="#ffffff"
                background={downloading ? "rgba(100, 100, 100, 0.9)" : "rgba(0, 0, 0, 0.9)"}
              >
                {downloading ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Creating...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <FileArchive className="w-5 h-5" />
                    Download ZIP ({selectedImages.length})
                  </span>
                )}
              </ShimmerButton>

              {/* Download as PDF */}
              <ShimmerButton
                disabled={selectedImages.length === 0 || downloading}
                onClick={onDownloadPdf}
                className="px-6 py-3 text-base disabled:opacity-50 disabled:cursor-not-allowed"
                shimmerColor="#ffffff"
                background={downloading ? "rgba(100, 100, 100, 0.9)" : "rgba(0, 0, 0, 0.9)"}
              >
                {downloading ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Creating...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <Download className="w-5 h-5" />
                    Download PDF ({selectedImages.length})
                  </span>
                )}
              </ShimmerButton>
            </div>
          </section>
        )}

        {/* Tips */}
        <section className="p-4 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-sm text-zinc-600 dark:text-zinc-400">
          <h3 className="font-medium text-zinc-800 dark:text-zinc-200 mb-2">
            Tips
          </h3>
          <ul className="list-disc list-inside space-y-1">
            <li>Use Local GPU (Stable Diffusion, Grok) for faster generation.</li>
            <li>Click on images to select/deselect them for download.</li>
            <li>Download as ZIP for individual image files, or PDF for printable sheets.</li>
            <li>Click the download icon on each image to save it individually.</li>
          </ul>
        </section>
      </main>
    </div>
  );
}
