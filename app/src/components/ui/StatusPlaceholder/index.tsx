import { View } from "react-native";
import { Button, Icon, Text } from "react-native-paper";

import { AppView } from "../AppView";
import { QrActivityIndicator } from "../QRActivityIndicator";
import { useStatusPlaceholderStyles } from "./styles";

export type PlaceholderType =
  | "empty"
  | "error"
  | "warning"
  | "info"
  | "success"
  | "offline"
  | "loading";

type Props = {
  type?: PlaceholderType;
  title?: string;
  description?: string;
  actionLabel?: string;
  compact?: boolean;
  onAction?: () => void;
  onRefresh?: () => void;
};

const ICONS = {
  empty: "text-box-outline",
  error: "alert-circle-outline",
  warning: "alert-outline",
  info: "information-outline",
  success: "check-circle-outline",
  offline: "wifi-off",
};

export function StatusPlaceholder({
  type = "empty",
  title = "",
  description,
  actionLabel,
  compact = false,
  onAction,
  onRefresh,
}: Props) {
  const styles = useStatusPlaceholderStyles(compact);
  const buttonLabel = actionLabel ?? (onRefresh ? "Refresh" : undefined);

  const handlePress = onRefresh ?? onAction;

  return (
    <AppView style={styles.container}>
      <View style={styles.badge(type)}>
        {type === "loading" ? (
          <QrActivityIndicator size={styles.iconSize} color={styles.iconColor(type)} />
        ) : (
          <Icon
            source={ICONS[type]}
            size={styles.iconSize}
            color={styles.iconColor(type)}
          />
        )}
      </View>

      <Text variant="titleLarge" style={styles.title}>
        {title}
      </Text>

      {description || type === "offline" ? (
        <Text variant="bodyMedium" style={styles.description}>
          {description ?? "Check your internet connection and try again."}
        </Text>
      ) : null}

      {buttonLabel && handlePress ? (
        <Button mode="contained" onPress={handlePress} style={styles.action}>
          {buttonLabel}
        </Button>
      ) : null}
    </AppView>
  );
}
