import { AppVersionSchema } from "@/schemas/app.schema";
import { get } from "./request.api";

export const getAppVersion = async () => {
  return get("/app/version", AppVersionSchema);
};
