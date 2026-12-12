import { ReactNode } from "react";
import { View, ViewProps } from "react-native";

import { useAppStyles } from "@/styles/app.styles";

type Props = ViewProps & {
  bottomInset?: boolean;
  children: ReactNode;
};

export function AppView({ bottomInset = false, children, style, ...props }: Props) {
  const styles = useAppStyles();

  return (
    <View {...props} style={[styles.appView(bottomInset), style]}>
      {children}
    </View>
  );
}
