import NetInfo from "@react-native-community/netinfo";
import { Platform } from "react-native";

// The Google connectivity endpoint does not expose CORS headers, so it cannot
// be used by NetInfo in a browser. A same-origin probe avoids the false offline
// state on Expo Web while native platforms keep the standard probe.
const reachabilityUrl =
  Platform.OS === "web"
    ? globalThis.location?.origin || "http://localhost:8081"
    : "https://clients3.google.com/generate_204";

NetInfo.configure({
  reachabilityUrl,
  reachabilityMethod: Platform.OS === "web" ? "GET" : "HEAD",
  reachabilityTest: async (response) =>
    Platform.OS === "web"
      ? response.status >= 200 && response.status < 400
      : response.status === 204,
  reachabilityShortTimeout: 5_000,
  reachabilityLongTimeout: 60_000,
  reachabilityRequestTimeout: 15_000,
});
