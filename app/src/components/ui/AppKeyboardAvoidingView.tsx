import { ReactNode } from "react";
import { KeyboardAvoidingView, KeyboardAvoidingViewProps, Platform } from "react-native";

type Props = KeyboardAvoidingViewProps & {
  children: ReactNode;
}

export function AppKeyboardAvoidingView({ children, ...props }: Props ) {
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={0}
      {...props}
    >
      {children}
    </KeyboardAvoidingView>
  );
}