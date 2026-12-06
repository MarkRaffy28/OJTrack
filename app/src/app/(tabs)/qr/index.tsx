import { useAuthUser } from "@/store/auth.store";
import QRScannerScreen from "./scanner";
import SupervisorQRScreen from "./supervisor-qr";

export default function QRScreen() {
  const user = useAuthUser();

  if (user?.role === "student") {
    return <QRScannerScreen />;
  } else {
    return <SupervisorQRScreen />;
  }
}