import { ReactNode } from "react";
import { View, ViewProps } from "react-native";

import { useAppStyles } from "@/styles/app.styles";

type Props = ViewProps & {
  children: ReactNode;
};

export function AppView({ children, style, ...props }: Props) {
  const styles = useAppStyles();

  return (
    <View {...props} style={[styles.appView, style]}>
      {children}
    </View>
  );
}
