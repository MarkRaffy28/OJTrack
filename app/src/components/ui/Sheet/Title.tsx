import { ReactNode, RefObject } from "react";
import { Text, TextProps } from "react-native-paper";
import { useSheetStyles } from "./styles";

type Props = Omit<TextProps<never>, "children" | "ref"> & {
  children: ReactNode;
  ref?: RefObject<any>;
};

export function SheetTitle({ children, style, ref, ...props }: Props) {
  const styles = useSheetStyles();

  return (
    <Text
      ref={ref}
      variant="titleLarge"
      style={[styles.title, style]}
      {...props}
    >
      {children}
    </Text>
  );
}

SheetTitle.displayName = "SheetTitle";