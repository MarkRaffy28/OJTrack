import { Text, View } from "react-native";
import {
  Icon,
  Portal,
  Snackbar as PaperSnackbar,
  SnackbarProps as PaperSnackbarProps,
} from "react-native-paper";
import { IconSource } from "react-native-paper/lib/typescript/components/Icon";
import { useSnackbarStyles } from "./styles";

export type SnackbarPosition = "top" | "bottom";

export interface Props extends Omit<PaperSnackbarProps, "children"> {
  message: string;
  type: "success" | "error" | "warning" | "info";
  icon?: IconSource;
  position?: SnackbarPosition;
}

const ICONS = {
  success: "check-circle",
  error: "alert-circle",
  warning: "alert",
  info: "information",
};

export function Snackbar({
  message,
  type = "success",
  duration = 3000,
  icon,
  position = "top",
  style,
  wrapperStyle,
  contentStyle,
  ...props
}: Props) {
  const styles = useSnackbarStyles();
  const iconSource = icon ?? ICONS[type];

  return (
    <Portal>
      <PaperSnackbar
        duration={duration}
        wrapperStyle={[styles.wrapper(position), wrapperStyle]}
        style={[styles.container(type), style]}
        contentStyle={[styles.content(type), contentStyle]}
        onIconPress={props.onDismiss}
        theme={styles.snackbarTheme(type)}
        {...props}
      >
        <View style={styles.innerContainer}>
          <Icon source={iconSource} size={20} color={styles.iconColor(type)} />

          <Text style={styles.children(type)}>{message}</Text>
        </View>
      </PaperSnackbar>
    </Portal>
  );
}

Snackbar.displayName = "Snackbar";
