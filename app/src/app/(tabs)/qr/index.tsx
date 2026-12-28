import { useAuthUser } from "@/store/auth.store";
import StudentQrScannerScreen from "./student-qr-scanner";
import SupervisorQRScreen from "./supervisor-qr";

export default function QRScreen() {
  const user = useAuthUser();

  switch (user?.role) {
    case "student":
      return <StudentQrScannerScreen />;

    case "supervisor":
      return <SupervisorQRScreen />;

    default:
      return null;
  }
}