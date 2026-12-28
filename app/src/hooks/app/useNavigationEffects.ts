import { usePathname } from "expo-router";
import { useEffect } from "react";
import { useAuthSession, useIsHydrated, useSetRedirectPath } from "@/store/auth.store";
import { useTrackNavigation } from "../useBackNavigation";

const PUBLIC_ROUTES = [
  "/",
  "/onboarding",
  "/login",
  "/forgot-password",
  "/verify-email",
  "/complete-registration",
];

export function useNavigationEffects() {
  useTrackNavigation();

  const isAuthHydrated = useIsHydrated();
  const pathname = usePathname();
  const session = useAuthSession();
  const setRedirectPath = useSetRedirectPath();

  useEffect(() => {
    if (!isAuthHydrated || session) return;

    if (!PUBLIC_ROUTES.includes(pathname)) {
      setRedirectPath(pathname);
    }
  }, [isAuthHydrated, session, pathname, setRedirectPath]);
}
