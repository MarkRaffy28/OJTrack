import { Platform, Pressable, StyleSheet } from "react-native";
import { ActivityIndicator, Icon, Tooltip } from "react-native-paper";

import { ICON_SIZES } from "@/constants/icons.constants";

type Props = {
  refreshing: boolean;
  onPress: () => void;
  color?: string;
  containerColor?: string;
};

export function RefreshButton({ refreshing, onPress, color, containerColor }: Props) {
  if (Platform.OS !== "web") return null;

  return (
    <Tooltip title="Refresh" enterTouchDelay={0}>
      <Pressable
        onPress={onPress}
        disabled={refreshing}
        style={[
          styles.button,
          containerColor && styles.filled,
          containerColor && { backgroundColor: containerColor },
        ]}
      >
        {refreshing ? (
          <ActivityIndicator color={color} />
        ) : (
          <Icon source="refresh" size={ICON_SIZES.md} color={color} />
        )}
      </Pressable>
    </Tooltip>
  );
}

const styles = StyleSheet.create({
  button: {
    paddingHorizontal: 16,
  },

  filled: {
    width: 40,
    height: 40,
    borderRadius: 20,
    paddingHorizontal: 0,
    alignItems: "center",
    justifyContent: "center",
  },
});
