import { BlurView } from "expo-blur";
import { useState } from "react";
import { Modal, Platform, Pressable, StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon, IconButton, Avatar as PaperAvatar } from "react-native-paper";

import { AVATAR_SIZES } from "@/constants/avatar.constants";
import { useTheme } from "@/store/settings.store";
import { ZoomableImage } from "../media/ZoomableImage";

const BORDER_WIDTH = 2;

interface AvatarProps {
  source?: string | null;
  text?: string;
  mode?: "view" | "edit";
  variant?: "small" | "medium" | "large";
  onPress?: () => void;
}

export function Avatar({
  source,
  text,
  mode = "view",
  variant = "medium",
  onPress,
}: AvatarProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const [viewerVisible, setViewerVisible] = useState(false);

  const closeViewer = () => setViewerVisible(false);

  const size = AVATAR_SIZES[variant];
  const innerSize = size - BORDER_WIDTH * 2;
  const isAndroid = Platform.OS === "android";

  const avatar = source ? (
    <PaperAvatar.Image source={{ uri: source }} size={innerSize} />
  ) : text ? (
    <PaperAvatar.Text label={text} size={innerSize} />
  ) : (
    <PaperAvatar.Icon icon="account" size={innerSize} />
  );

  const avatarWithBorder = (
    <View
      style={[
        {
          borderWidth: BORDER_WIDTH,
          borderColor: theme.colors.primary,
          backgroundColor: theme.colors.primary,
          borderRadius: size / 2,
          width: size,
          height: size,
          overflow: "hidden",
        },
      ]}
    >
      {avatar}
    </View>
  );

  const viewableAvatar = source ? (
    <>
      <Pressable
        onPress={() => setViewerVisible(true)}
        accessibilityRole="imagebutton"
        accessibilityLabel="View photo"
      >
        {avatarWithBorder}
      </Pressable>

      <Modal
        visible={viewerVisible}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={closeViewer}
      >
        <GestureHandlerRootView style={styles.viewer}>
          {!isAndroid && (
            <BlurView
              pointerEvents="none"
              intensity={60}
              tint={theme.dark ? "dark" : "light"}
              style={StyleSheet.absoluteFill}
            />
          )}

          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              isAndroid ? styles.scrimAndroid : styles.scrim,
              { backgroundColor: theme.colors.scrim },
            ]}
          />

          <ZoomableImage source={source} onClose={closeViewer} />

          <IconButton
            icon="close"
            mode="contained"
            containerColor={theme.colors.surface}
            iconColor={theme.colors.onSurface}
            onPress={closeViewer}
            style={[styles.closeButton, { top: insets.top + 8 }]}
            accessibilityLabel="Close photo"
          />
        </GestureHandlerRootView>
      </Modal>
    </>
  ) : (
    avatarWithBorder
  );

  if (mode !== "edit") {
    return viewableAvatar;
  }

  return (
    <View style={styles.container}>
      {viewableAvatar}

      <Pressable
        onPress={onPress}
        disabled={!onPress}
        style={({ pressed }) => [
          styles.cameraButtonWrapper,
          {
            backgroundColor: theme.colors.primary,
            borderColor: theme.colors.onPrimary,
          },
          pressed && onPress && { opacity: 0.8 },
        ]}
      >
        <Icon source="pencil" size={18} color={theme.colors.onPrimary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "relative",
    alignSelf: "flex-start",
  },

  cameraButtonWrapper: {
    position: "absolute",
    right: -8,
    bottom: -2,

    width: 36,
    height: 36,
    borderRadius: 18,

    alignItems: "center",
    justifyContent: "center",

    borderWidth: 2,
  },

  viewer: {
    flex: 1,
  },

  scrim: {
    opacity: 0.3,
  },

  scrimAndroid: {
    opacity: 0.85,
  },

  closeButton: {
    position: "absolute",
    right: 12,
  },
});