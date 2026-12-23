import axios from "axios";

type AttendanceSyncErrorType = "retry" | "auth" | "conflict" | "validation" | "permanent";

export const classifyAttendanceSyncError = (error: unknown): AttendanceSyncErrorType => {
  if (!axios.isAxiosError(error)) {
    return "retry";
  }

  const status = error.response?.status;

  if (!status || status === 429 || status >= 500) {
    return "retry";
  }

  if (status === 401) {
    return "auth";
  }

  if (status === 409) {
    return "conflict";
  }

  if (status === 422) {
    return "validation";
  }

  return "permanent";
};
