import { SaveFormat, useImageManipulator } from "expo-image-manipulator";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Image, ScrollView, StyleSheet, View } from "react-native";
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
} from "react-native-gesture-handler";
import { Button, Surface, Text } from "react-native-paper";
import Slider from "@react-native-community/slider";

import { CONTENT_MAX_WIDTH } from "@/constants/responsive.constants";
import { useTheme } from "@/store/settings.store";

export interface ImageEditorResult {
  uri: string;
  width: number;
  height: number;
}

const contentWidth = {
  width: "100%" as const,
  maxWidth: CONTENT_MAX_WIDTH,
  alignSelf: "center" as const,
};

export interface ImageEditorProps {
  uri: string;

  imageSize?: {
    width: number;
    height: number;
  };

  cropSize?: number;
  outputSize?: number;
  compression?: number;

  minZoom?: number;
  maxZoom?: number;
  zoomStep?: number;

  isSaving?: boolean;
  onCancel?: () => void;
  onComplete?: (result: ImageEditorResult) => void;
}

const DEFAULT_CROP_SIZE = 320;
const DEFAULT_OUTPUT_SIZE = 512;
const DEFAULT_COMPRESSION = 0.8;
const DEFAULT_MIN_ZOOM = 1;
const DEFAULT_MAX_ZOOM = 3;
const DEFAULT_ZOOM_STEP = 0.05;

export function ImageEditor({
  uri,
  imageSize: providedImageSize,

  cropSize = DEFAULT_CROP_SIZE,
  outputSize = DEFAULT_OUTPUT_SIZE,
  compression = DEFAULT_COMPRESSION,

  minZoom = DEFAULT_MIN_ZOOM,
  maxZoom = DEFAULT_MAX_ZOOM,
  zoomStep = DEFAULT_ZOOM_STEP,

  isSaving = false,
  onCancel,
  onComplete,
}: ImageEditorProps) {
  const theme = useTheme();
  const context = useImageManipulator(uri);

  const [imageSize, setImageSize] = useState(
    providedImageSize ?? { width: 0, height: 0 },
  );

  const [zoom, setZoom] = useState(minZoom);
  const [rotation, setRotation] = useState(0);

  const [offset, setOffset] = useState({ x: 0, y: 0 });

  // Locks the ScrollView while the user pans/pinches the image
  const [isInteracting, setIsInteracting] = useState(false);

  useEffect(() => {
    if (providedImageSize?.width && providedImageSize?.height) {
      setImageSize(providedImageSize);
      return;
    }

    Image.getSize(
      uri,
      (width, height) => setImageSize({ width, height }),
      () => setImageSize({ width: cropSize, height: cropSize }),
    );
  }, [uri, cropSize, providedImageSize]);

  useEffect(() => {
    context.reset();

    setZoom(minZoom);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
  }, [uri, context, minZoom]);

  const baseScale = useMemo(() => {
    if (!imageSize.width || !imageSize.height) return 1;

    return Math.max(cropSize / imageSize.width, cropSize / imageSize.height);
  }, [imageSize, cropSize]);

  const displayWidth = imageSize.width * baseScale * zoom;

  const displayHeight = imageSize.height * baseScale * zoom;

  const bounds = useMemo(() => {
    return {
      x: Math.max(0, (displayWidth - cropSize) / 2),
      y: Math.max(0, (displayHeight - cropSize) / 2),
    };
  }, [displayWidth, displayHeight, cropSize]);

  const clampOffset = useCallback(
    (x: number, y: number) => ({
      x: Math.max(-bounds.x, Math.min(bounds.x, x)),

      y: Math.max(-bounds.y, Math.min(bounds.y, y)),
    }),
    [bounds],
  );

  const panGesture = usePanGesture({
    runOnJS: true,
    onBegin: () => setIsInteracting(true),

    onUpdate: (event) => {
      setOffset((current) =>
        clampOffset(current.x + event.changeX, current.y + event.changeY),
      );
    },

    onFinalize: () => setIsInteracting(false),
  });

  const pinchGesture = usePinchGesture({
    runOnJS: true,
    onBegin: () => setIsInteracting(true),
    onUpdate: (event) => {
      setZoom((current) => {
        const next = current * event.scaleChange;

        return Math.max(minZoom, Math.min(maxZoom, next));
      });
    },
    onFinalize: () => setIsInteracting(false),
  });

  const imageGesture = useSimultaneousGestures(panGesture, pinchGesture);

  const handleZoomChange = useCallback(
    (value: number) => {
      setZoom(value);

      setOffset((current) => clampOffset(current.x, current.y));
    },
    [clampOffset],
  );

  const handleRotate = useCallback(() => {
    setRotation((current) => (current + 90) % 360);

    setOffset({ x: 0, y: 0 });
  }, []);

  const handleReset = useCallback(() => {
    context.reset();

    setZoom(minZoom);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
  }, [context, minZoom]);

  const handleSave = useCallback(async () => {
    if (!imageSize.width || !imageSize.height || isSaving) {
      return;
    }

    context.reset();

    const rotationSteps = rotation / 90;

    for (let i = 0; i < rotationSteps; i++) {
      context.rotate(90);
    }

    const isRotated90or270 = rotation === 90 || rotation === 270;
    const effectiveWidth = isRotated90or270 ? imageSize.height : imageSize.width;
    const effectiveHeight = isRotated90or270 ? imageSize.width : imageSize.height;

    const scale = baseScale * zoom;

    const cropWidth = Math.min(cropSize / scale, effectiveWidth);
    const cropHeight = Math.min(cropSize / scale, effectiveHeight);

    const originX = effectiveWidth / 2 - cropWidth / 2 - offset.x / scale;
    const originY = effectiveHeight / 2 - cropHeight / 2 - offset.y / scale;

    const safeOriginX = Math.floor(
      Math.max(0, Math.min(effectiveWidth - cropWidth, originX)),
    );
    const safeOriginY = Math.floor(
      Math.max(0, Math.min(effectiveHeight - cropHeight, originY)),
    );

    const safeCropWidth = Math.floor(Math.min(cropWidth, effectiveWidth - safeOriginX));
    const safeCropHeight = Math.floor(
      Math.min(cropHeight, effectiveHeight - safeOriginY),
    );

    context.crop({
      originX: safeOriginX,
      originY: safeOriginY,
      width: safeCropWidth,
      height: safeCropHeight,
    });

    context.resize({
      width: outputSize,
      height: outputSize,
    });

    const rendered = await context.renderAsync();

    const result = await rendered.saveAsync({
      format: SaveFormat.JPEG,
      compress: compression,
    });

    onComplete?.({
      uri: result.uri,
      width: result.width,
      height: result.height,
    });
  }, [
    context,
    imageSize,
    baseScale,
    zoom,
    cropSize,
    offset,
    rotation,
    outputSize,
    compression,
    isSaving,
    onComplete,
  ]);

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      scrollEnabled={!isInteracting}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* Header */}
      <View style={styles.header}>
        <Text variant="headlineSmall" style={{ color: theme.colors.onSurface }}>
          Set your profile photo
        </Text>

        <Text
          variant="bodySmall"
          style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}
        >
          Zoom, pan, and rotate to frame your photo
        </Text>
      </View>

      {/* Editor Surface */}
      <Surface
        style={[
          styles.editorSurface,
          {
            width: cropSize,
            height: cropSize,
          },
        ]}
        elevation={2}
      >
        <GestureDetector gesture={imageGesture}>
          <View
            style={[
              styles.editor,
              {
                width: cropSize,
                height: cropSize,
                backgroundColor: theme.colors.surface,
              },
            ]}
          >
            <Image
              source={{ uri }}
              resizeMode="cover"
              style={{
                width: displayWidth,
                height: displayHeight,
                transform: [
                  {
                    translateX: offset.x,
                  },
                  {
                    translateY: offset.y,
                  },
                  {
                    rotate: `${rotation}deg`,
                  },
                ],
              }}
            />

            {/* Crop boundary */}
            <View
              pointerEvents="none"
              style={[
                styles.cropFrame,
                {
                  width: cropSize,
                  height: cropSize,
                  borderColor: theme.colors.primary,
                },
              ]}
            />
          </View>
        </GestureDetector>
      </Surface>

      {/* Zoom Control */}
      <View style={styles.zoomSection}>
        <View style={styles.zoomHeader}>
          <Text variant="labelMedium" style={{ color: theme.colors.onSurface }}>
            Zoom
          </Text>

          <Text
            variant="labelLarge"
            style={[styles.zoomValue, { color: theme.colors.primary }]}
          >
            {zoom.toFixed(2)}×
          </Text>
        </View>

        <Slider
          minimumValue={minZoom}
          maximumValue={maxZoom}
          step={zoomStep}
          value={zoom}
          onValueChange={handleZoomChange}
          disabled={isSaving}
          style={styles.slider}
          minimumTrackTintColor={theme.colors.primary}
          maximumTrackTintColor={theme.colors.surfaceVariant}
          thumbTintColor={theme.colors.primary}
        />
      </View>

      {/* Control Buttons */}
      <View style={styles.controlsRow}>
        <Button
          mode="outlined"
          onPress={handleReset}
          disabled={isSaving}
          icon="refresh"
          contentStyle={styles.iconTrailing}
          style={styles.button}
        >
          Reset
        </Button>

        <Button
          mode="outlined"
          onPress={handleRotate}
          disabled={isSaving}
          icon="rotate-right"
          contentStyle={styles.iconTrailing}
          style={styles.button}
        >
          Rotate
        </Button>
      </View>

      {/* Action Buttons */}
      <View style={styles.actionsRow}>
        <Button
          mode="outlined"
          onPress={onCancel}
          disabled={isSaving}
          style={styles.button}
        >
          Cancel
        </Button>

        <Button
          mode="contained"
          onPress={handleSave}
          disabled={isSaving}
          loading={isSaving}
          style={styles.button}
          icon={!isSaving ? "check" : undefined}
        >
          {isSaving ? "Saving…" : "Save"}
        </Button>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingVertical: 24,
    justifyContent: "flex-start",
    gap: 24,
  },

  header: {
    marginBottom: 8,
    alignItems: "center",
  },

  subtitle: {
    marginTop: 4,
  },

  editorSurface: {
    borderRadius: 28,
    overflow: "hidden",
    alignSelf: "center",
  },

  editor: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  cropFrame: {
    position: "absolute",
    borderWidth: 3,
    borderRadius: 28,
  },

  zoomSection: {
    ...contentWidth,
  },

  zoomHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },

  zoomValue: {
    fontWeight: "600",
  },

  slider: {
    width: "100%",
    height: 40,
  },

  controlsRow: {
    ...contentWidth,
    flexDirection: "row",
    gap: 12,
  },

  actionsRow: {
    ...contentWidth,
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
  },

  button: {
    flex: 1,
  },

  iconTrailing: {
    flexDirection: "row-reverse",
  },

  saveContent: {
    justifyContent: "center",
    alignItems: "center",
  },
});
