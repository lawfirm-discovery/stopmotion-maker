import { useState, useMemo } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Image,
  Alert,
  Share,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import * as MediaLibrary from "expo-media-library";

import { generateImages, generatePdf } from "../lib/api";
import {
  ContentType,
  ImageProviderType,
  ImageStyle,
  ImageQuality,
  GeneratedImage,
} from "../lib/types";

export default function CreateScreen() {
  // Content settings
  const [contentType, setContentType] = useState<ContentType>("stopmotion");
  const [prompt, setPrompt] = useState("");
  const [frames, setFrames] = useState(contentType === "coloring" ? 4 : 12);

  // Provider settings
  const [provider] = useState<ImageProviderType>("stable_diffusion");
  const [style, setStyle] = useState<ImageStyle>("artistic");
  const [quality] = useState<ImageQuality>("high");

  // UI state
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
  const [showPreview, setShowPreview] = useState(false);

  const defaultPrompts = {
    stopmotion: "A cute lemon character waving",
    coloring: "a cute cat playing with a ball",
  };

  const selectedImages = useMemo(
    () => generatedImages.filter((img) => img.selected && img.base64),
    [generatedImages]
  );

  const canSubmit = useMemo(
    () => (prompt.trim().length > 0 || defaultPrompts[contentType]) && !loading,
    [prompt, loading, contentType]
  );

  function handleContentTypeChange(type: ContentType) {
    setContentType(type);
    setFrames(type === "coloring" ? 4 : 12);
    if (!prompt) {
      // Keep prompt empty, placeholder will show default
    }
  }

  function toggleImageSelection(index: number) {
    setGeneratedImages((prev) =>
      prev.map((img) =>
        img.index === index ? { ...img, selected: !img.selected } : img
      )
    );
  }

  async function onGenerate() {
    setError(null);
    setLoading(true);
    setGeneratedImages([]);
    setShowPreview(false);

    const finalPrompt = prompt.trim() || defaultPrompts[contentType];

    try {
      const response = await generateImages({
        prompt: finalPrompt,
        frames,
        provider,
        contentType,
        imageSettings: {
          style,
          quality,
          size: "1024x1024",
        },
      });

      const images: GeneratedImage[] = response.images.map((img) => ({
        ...img,
        selected: img.success && img.base64 !== null,
      }));

      setGeneratedImages(images);
      setShowPreview(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Generation failed");
      Alert.alert("Error", e instanceof Error ? e.message : "Generation failed");
    } finally {
      setLoading(false);
    }
  }

  async function downloadSingleImage(img: GeneratedImage) {
    if (!img.base64) return;

    try {
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission needed", "Please allow access to save images");
        return;
      }

      const filename =
        contentType === "coloring"
          ? `coloring-${img.index}.png`
          : `frame-${img.index}.png`;

      // Convert base64 to bytes and save using new File API
      const cacheDir = Paths.cache;
      const file = new File(cacheDir, filename);

      // Decode base64 to bytes
      const bytes = Uint8Array.from(atob(img.base64), c => c.charCodeAt(0));
      await file.write(bytes);

      await MediaLibrary.saveToLibraryAsync(file.uri);
      Alert.alert("Saved", `Image saved to gallery`);
    } catch (e) {
      console.error("Save error:", e);
      Alert.alert("Error", "Failed to save image");
    }
  }

  async function downloadAllImages() {
    if (selectedImages.length === 0) {
      Alert.alert("No images", "Please select at least one image");
      return;
    }

    setDownloading(true);

    try {
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission needed", "Please allow access to save images");
        setDownloading(false);
        return;
      }

      const cacheDir = Paths.cache;

      for (const img of selectedImages) {
        if (img.base64) {
          const filename =
            contentType === "coloring"
              ? `coloring-${img.index}.png`
              : `frame-${img.index.toString().padStart(3, "0")}.png`;

          const file = new File(cacheDir, filename);
          const bytes = Uint8Array.from(atob(img.base64), c => c.charCodeAt(0));
          await file.write(bytes);
          await MediaLibrary.saveToLibraryAsync(file.uri);
        }
      }

      Alert.alert("Saved", `${selectedImages.length} images saved to gallery`);
    } catch (e) {
      console.error("Save error:", e);
      Alert.alert("Error", "Failed to save images");
    } finally {
      setDownloading(false);
    }
  }

  async function downloadPdf() {
    if (selectedImages.length === 0) {
      Alert.alert("No images", "Please select at least one image");
      return;
    }

    setDownloading(true);

    try {
      const finalPrompt = prompt.trim() || defaultPrompts[contentType];
      const blob = await generatePdf(
        finalPrompt,
        contentType,
        selectedImages.map((img) => ({
          index: img.index,
          base64: img.base64!,
        }))
      );

      const filename =
        contentType === "coloring" ? "coloring-book.pdf" : "stopmotion-frames.pdf";

      // Convert blob to array buffer then to file
      const arrayBuffer = await blob.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);

      const cacheDir = Paths.cache;
      const file = new File(cacheDir, filename);
      await file.write(bytes);

      await Sharing.shareAsync(file.uri, {
        mimeType: "application/pdf",
        dialogTitle: "Save PDF",
      });
    } catch (e) {
      console.error("PDF error:", e);
      Alert.alert("Error", "Failed to create PDF");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Step 1: Content Type */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.stepBadge}>
              <Text style={styles.stepText}>1</Text>
            </View>
            <Text style={styles.sectionTitle}>Content Type</Text>
          </View>

          <View style={styles.contentTypeContainer}>
            <TouchableOpacity
              style={[
                styles.contentTypeButton,
                contentType === "stopmotion" && styles.contentTypeButtonActive,
              ]}
              onPress={() => handleContentTypeChange("stopmotion")}
            >
              <Ionicons
                name="film-outline"
                size={24}
                color={contentType === "stopmotion" ? "#000" : "#fff"}
              />
              <Text
                style={[
                  styles.contentTypeText,
                  contentType === "stopmotion" && styles.contentTypeTextActive,
                ]}
              >
                스톱모션
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.contentTypeButton,
                contentType === "coloring" && styles.contentTypeButtonActive,
              ]}
              onPress={() => handleContentTypeChange("coloring")}
            >
              <Ionicons
                name="color-palette-outline"
                size={24}
                color={contentType === "coloring" ? "#000" : "#fff"}
              />
              <Text
                style={[
                  styles.contentTypeText,
                  contentType === "coloring" && styles.contentTypeTextActive,
                ]}
              >
                색칠공부
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Step 2: Style */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.stepBadge}>
              <Text style={styles.stepText}>2</Text>
            </View>
            <Text style={styles.sectionTitle}>Style</Text>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.styleContainer}>
              {(["artistic", "cartoon", "anime", "realistic", "sketch"] as ImageStyle[]).map(
                (s) => (
                  <TouchableOpacity
                    key={s}
                    style={[styles.styleButton, style === s && styles.styleButtonActive]}
                    onPress={() => setStyle(s)}
                  >
                    <Text
                      style={[styles.styleText, style === s && styles.styleTextActive]}
                    >
                      {s}
                    </Text>
                  </TouchableOpacity>
                )
              )}
            </View>
          </ScrollView>
        </View>

        {/* Step 3: Prompt */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.stepBadge}>
              <Text style={styles.stepText}>3</Text>
            </View>
            <Text style={styles.sectionTitle}>Prompt</Text>
          </View>

          <TextInput
            style={styles.promptInput}
            placeholder={defaultPrompts[contentType]}
            placeholderTextColor="#666"
            value={prompt}
            onChangeText={setPrompt}
            multiline
            numberOfLines={3}
          />

          <View style={styles.frameCountContainer}>
            <Text style={styles.frameCountLabel}>
              {contentType === "coloring" ? "Designs" : "Frames"}:
            </Text>
            <View style={styles.frameCountButtons}>
              <TouchableOpacity
                style={styles.frameCountButton}
                onPress={() => setFrames(Math.max(1, frames - 1))}
              >
                <Ionicons name="remove" size={20} color="#fff" />
              </TouchableOpacity>
              <Text style={styles.frameCountText}>{frames}</Text>
              <TouchableOpacity
                style={styles.frameCountButton}
                onPress={() => setFrames(Math.min(24, frames + 1))}
              >
                <Ionicons name="add" size={20} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Error */}
        {error && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {/* Generate Button */}
        {!showPreview && (
          <TouchableOpacity
            style={[styles.generateButton, !canSubmit && styles.generateButtonDisabled]}
            onPress={onGenerate}
            disabled={!canSubmit}
          >
            {loading ? (
              <ActivityIndicator color="#000" />
            ) : (
              <>
                <Ionicons name="sparkles" size={20} color="#000" />
                <Text style={styles.generateButtonText}>Generate</Text>
              </>
            )}
          </TouchableOpacity>
        )}

        {/* Preview Section */}
        {showPreview && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.stepBadge}>
                <Text style={styles.stepText}>4</Text>
              </View>
              <Text style={styles.sectionTitle}>
                Preview ({selectedImages.length}/{generatedImages.filter((i) => i.success).length})
              </Text>
            </View>

            <View style={styles.previewGrid}>
              {generatedImages.map((img) => (
                <TouchableOpacity
                  key={img.index}
                  style={[
                    styles.previewItem,
                    img.selected && styles.previewItemSelected,
                    !img.success && styles.previewItemError,
                  ]}
                  onPress={() => img.success && img.base64 && toggleImageSelection(img.index)}
                  onLongPress={() => img.success && img.base64 && downloadSingleImage(img)}
                >
                  {img.base64 ? (
                    <Image
                      source={{ uri: `data:image/png;base64,${img.base64}` }}
                      style={styles.previewImage}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.previewPlaceholder}>
                      <Ionicons name="close" size={24} color="#666" />
                    </View>
                  )}

                  {img.selected && (
                    <View style={styles.selectedBadge}>
                      <Ionicons name="checkmark" size={14} color="#fff" />
                    </View>
                  )}

                  <View style={styles.previewLabel}>
                    <Text style={styles.previewLabelText}>
                      {contentType === "coloring" ? `D${img.index}` : `F${img.index}`}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>

            {/* Download Buttons */}
            <View style={styles.downloadButtons}>
              <TouchableOpacity
                style={[styles.downloadButton, downloading && styles.downloadButtonDisabled]}
                onPress={downloadAllImages}
                disabled={downloading || selectedImages.length === 0}
              >
                {downloading ? (
                  <ActivityIndicator color="#000" size="small" />
                ) : (
                  <>
                    <Ionicons name="images-outline" size={18} color="#000" />
                    <Text style={styles.downloadButtonText}>Save Images</Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.downloadButton, downloading && styles.downloadButtonDisabled]}
                onPress={downloadPdf}
                disabled={downloading || selectedImages.length === 0}
              >
                {downloading ? (
                  <ActivityIndicator color="#000" size="small" />
                ) : (
                  <>
                    <Ionicons name="document-outline" size={18} color="#000" />
                    <Text style={styles.downloadButtonText}>Save PDF</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            {/* Regenerate Button */}
            <TouchableOpacity
              style={styles.regenerateButton}
              onPress={() => {
                setShowPreview(false);
                setGeneratedImages([]);
              }}
            >
              <Ionicons name="refresh" size={18} color="#fff" />
              <Text style={styles.regenerateButtonText}>Regenerate</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0a0a0a",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  stepBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },
  stepText: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#000",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
  },
  contentTypeContainer: {
    flexDirection: "row",
    gap: 12,
  },
  contentTypeButton: {
    flex: 1,
    backgroundColor: "#1a1a1a",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#333",
  },
  contentTypeButtonActive: {
    backgroundColor: "#fff",
    borderColor: "#fff",
  },
  contentTypeText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#fff",
    marginTop: 8,
  },
  contentTypeTextActive: {
    color: "#000",
  },
  styleContainer: {
    flexDirection: "row",
    gap: 8,
  },
  styleButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#1a1a1a",
    borderWidth: 1,
    borderColor: "#333",
  },
  styleButtonActive: {
    backgroundColor: "#fff",
    borderColor: "#fff",
  },
  styleText: {
    fontSize: 14,
    color: "#fff",
    textTransform: "capitalize",
  },
  styleTextActive: {
    color: "#000",
  },
  promptInput: {
    backgroundColor: "#1a1a1a",
    borderRadius: 12,
    padding: 16,
    color: "#fff",
    fontSize: 14,
    minHeight: 80,
    textAlignVertical: "top",
    borderWidth: 1,
    borderColor: "#333",
  },
  frameCountContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
  },
  frameCountLabel: {
    fontSize: 14,
    color: "#888",
  },
  frameCountButtons: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  frameCountButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#333",
    alignItems: "center",
    justifyContent: "center",
  },
  frameCountText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#fff",
    minWidth: 30,
    textAlign: "center",
  },
  errorContainer: {
    backgroundColor: "#3d1515",
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    color: "#ff6b6b",
    fontSize: 14,
  },
  generateButton: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  generateButtonDisabled: {
    opacity: 0.5,
  },
  generateButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
  },
  previewGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  previewItem: {
    width: "23%",
    aspectRatio: 1,
    borderRadius: 8,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "#333",
  },
  previewItemSelected: {
    borderColor: "#4ade80",
  },
  previewItemError: {
    opacity: 0.5,
  },
  previewImage: {
    width: "100%",
    height: "100%",
  },
  previewPlaceholder: {
    flex: 1,
    backgroundColor: "#1a1a1a",
    alignItems: "center",
    justifyContent: "center",
  },
  selectedBadge: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#4ade80",
    alignItems: "center",
    justifyContent: "center",
  },
  previewLabel: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(0,0,0,0.6)",
    padding: 2,
  },
  previewLabelText: {
    fontSize: 10,
    color: "#fff",
    textAlign: "center",
  },
  downloadButtons: {
    flexDirection: "row",
    gap: 12,
    marginTop: 16,
  },
  downloadButton: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  downloadButtonDisabled: {
    opacity: 0.5,
  },
  downloadButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000",
  },
  regenerateButton: {
    marginTop: 12,
    borderRadius: 10,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: "#333",
  },
  regenerateButtonText: {
    fontSize: 14,
    color: "#fff",
  },
});
