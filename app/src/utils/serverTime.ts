import { useAppStore } from "@/store/app.store";

export const getEstimatedServerTime = () => {
  const { serverTime, serverTimeSyncedAt } = useAppStore.getState();

  if (serverTime === null || serverTimeSyncedAt === null) {
    return null;
  }

  const elapsed = performance.now() - serverTimeSyncedAt;

  if (elapsed < 0) return null;

  return serverTime + elapsed;
};
