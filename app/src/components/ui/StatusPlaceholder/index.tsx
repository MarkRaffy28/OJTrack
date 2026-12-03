import { View } from "react-native";
import { Button, Icon, Text } from "react-native-paper";
import { ICON_SIZES } from "@/constants/icons.constants";
import { AppView } from "../AppView";
import { useStatusPlaceholderStyles } from "./styles";

export type PlaceholderType = "empty" | "error" | "warning" | "info" | "success";

type Props = {
  type?: PlaceholderType;
  compact?: boolean;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function StatusPlaceholder({
  type = "empty",
  compact = false,
  title,
  description,
  actionLabel,
  onAction,
}: Props) {
  const styles = useStatusPlaceholderStyles(compact);

  return (
    <AppView style={styles.container}>
      <View style={styles.badge(type)}>
        <Icon
          source={styles.icon(type)}
          size={ICON_SIZES["3xl"]}
          color={styles.iconColor(type)}
        />
      </View>

      <Text variant="titleLarge" style={styles.title}>
        {title}
      </Text>

      {description ? (
        <Text variant="bodyMedium" style={styles.description}>
          {description}
        </Text>
      ) : null}

      {actionLabel && onAction ? (
        <Button mode="contained" onPress={onAction} style={styles.action}>
          {actionLabel}
        </Button>
      ) : null}
    </AppView>
  );
}
