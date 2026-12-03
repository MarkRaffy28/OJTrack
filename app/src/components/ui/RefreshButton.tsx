import { Platform, Pressable } from "react-native";
import { ActivityIndicator, Icon, Tooltip } from "react-native-paper";
import { ICON_SIZES } from "@/constants/icons.constants";

type Props = {
  refreshing: boolean;
  onPress: () => void;
};

export function RefreshButton({ refreshing, onPress }: Props) {
  if (Platform.OS !== "web") return null; 

  return (
    <Tooltip title="Refresh" enterTouchDelay={0}>
      <Pressable
        onPress={onPress}
        disabled={refreshing}
        style={{ paddingHorizontal: 16 }}
      >
        {refreshing ? (
          <ActivityIndicator />
        ) : (
          <Icon source="refresh" size={ICON_SIZES.md} />
        )}
      </Pressable>
    </Tooltip>
  );
}
