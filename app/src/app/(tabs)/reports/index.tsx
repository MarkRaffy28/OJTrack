import { useAuthUser } from "@/store/auth.store";
import StudentReportsScreen from "./student-reports";
import SupervisorReportsScreen from "./supervisor-reports";

export default function ReportsScreen() {
  const user = useAuthUser();

  switch (user?.role) {
    case "student":
      return <StudentReportsScreen />;

    case "supervisor":
      return <SupervisorReportsScreen />;

    default:
      return null;
  }
}