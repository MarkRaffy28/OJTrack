  import { View } from "react-native";

export default function Onboarding() {
  return (
    <View style={{ flex: 1 }}>
      <iframe
        src="https://web.ojtrack.online/?auth_source=app"
        style={{
          width: "100%",
          height: "100%",
          border: 0,
        }}
      />
    </View>
  );
}