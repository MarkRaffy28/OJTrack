import { StatusBar } from "expo-status-bar";
import { ComponentType } from "react";
import { useRootLayoutStyles } from "@/styles/rootLayout.styles";

const TypedStatusBar = StatusBar as ComponentType<{
  style?: "light" | "dark" | "auto" | "inverted";
}>;

export function AppStatusBar() {
  const styles = useRootLayoutStyles();

  return <TypedStatusBar style={styles.statusBar.container} />;
}