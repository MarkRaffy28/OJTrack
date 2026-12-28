import { Platform, Pressable } from "react-native";
import { Icon, Tooltip } from "react-native-paper";

import { ICON_SIZES } from "@/constants/icons.constants";
import { QrActivityIndicator } from "../QRActivityIndicator";
import { useRefreshButtonStyles } from "./styles";

type Props = {
  refreshing: boolean;
  onPress: () => void;
  color?: string;
  containerColor?: string;
  leftInset?: boolean;
  rightInset?: boolean;
};

export function RefreshButton({
  refreshing,
  onPress,
  color,
  containerColor,
  leftInset = false,
  rightInset = false,
}: Props) {
  if (Platform.OS !== "web") return null;

  const styles = useRefreshButtonStyles();

  return (
    <Tooltip title="Refresh" enterTouchDelay={0}>
      <Pressable
        onPress={onPress}
        disabled={refreshing}
        style={[
          styles.button(leftInset, rightInset),
          containerColor && styles.filled,
          containerColor && { backgroundColor: containerColor },
        ]}
      >
        {refreshing ? (
          <QrActivityIndicator color={color} />
        ) : (
          <Icon source="refresh" size={ICON_SIZES.md} color={color} />
        )}
      </Pressable>
    </Tooltip>
  );
}
