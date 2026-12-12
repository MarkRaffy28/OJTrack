import { StyleSheet, ViewStyle } from "react-native";

export const useRefreshButtonStyles = () => {
  const styles = StyleSheet.create({
    filled: {
      width: 40,
      height: 40,
      borderRadius: 20,
      paddingHorizontal: 0,
      alignItems: "center",
      justifyContent: "center",
    },
  });

  return {
    ...styles,

    button: (leftInset = false, rightInset = false): ViewStyle => ({
      paddingLeft: leftInset ? 16 : undefined,
      paddingRight: rightInset ? 16 : undefined,
    }),
  };
};
