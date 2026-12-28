import { useEffect, useRef } from "react";

import { api } from "@/api";
import { useAuthSession, useIsHydrated } from "@/store/auth.store";
import { useSettingsStore } from "@/store/settings.store";

export function useReportTemplates() {
  const isAuthHydrated = useIsHydrated();
  const session = useAuthSession();

  const loadedTemplatesForUserRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isAuthHydrated || !session) return;

    const userId = session.user.id;

    if (loadedTemplatesForUserRef.current === userId) return;

    loadedTemplatesForUserRef.current = userId;

    api
      .getReportTemplates()
      .then((templates) => {
        useSettingsStore.getState().setReportTemplates(templates);
      })
      .catch(() => {
        loadedTemplatesForUserRef.current = null;
      });
  }, [isAuthHydrated, session?.user.id]);
}
