import axios from "axios";
import { create } from "zustand";

import { me } from "@/api/auth.api";
import { getOJT } from "@/api/ojt.api";
import { officeRepository } from "@/database/repositories/office.repository";
import { AuthSession } from "@/schemas/auth.schema";
import { OJT } from "@/schemas/ojt.schema";
import { User } from "@/schemas/user.schema";
import { AuthStorage } from "@/storage/auth.storage";

type AuthState = {
  isHydrated: boolean;
  redirectPath: string | null;
  session: AuthSession | null;
};

type AuthActions = {
  login: (session: AuthSession) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (user: User) => Promise<void>;
  updateOjt: (ojt: OJT | null) => Promise<void>;
  setRedirectPath: (path: string | null) => void;

  hydrate: () => Promise<void>;
  reset: () => Promise<void>;
};

type AuthStore = AuthState & AuthActions;

const DEFAULT_STATE: AuthState = {
  isHydrated: false,
  redirectPath: null,
  session: null,
};

let hydrationPromise: Promise<void> | null = null;

export const useAuthStore = create<AuthStore>()((set, get) => ({
  ...DEFAULT_STATE,

  login: async (session) => {
    await AuthStorage.set(session);

    set({
      session,
      isHydrated: true,
    });

    try {
      if (session.user.role === "student") {
        const ojt = await getOJT();
        await get().updateOjt(ojt);
      } else if (session.user.role === "supervisor") {
        const response = await me();
        await get().updateUser(response.user);
      }
    } catch {
      // Non-blocking: student may lack an assigned OJT record, or supervisor profile refresh failed
    }
  },

  logout: async () => {
    await AuthStorage.clear();

    set({
      ...DEFAULT_STATE,
      isHydrated: true,
    });
  },

  setRedirectPath: (redirectPath) => set({ redirectPath }),

  updateUser: async (user) => {
    const session = get().session;

    if (!session) return;

    const updatedSession = {
      ...session,
      user,
    };

    await AuthStorage.set(updatedSession);

    set({
      session: updatedSession,
    });
  },

  updateOjt: async (ojt) => {
    const session = get().session;

    if (!session || session.user.role !== "student") return;

    if (ojt?.office) {
      await officeRepository.saveFromServer(ojt.office);
    } else {
      await officeRepository.clear();
    }

    const updatedSession: AuthSession = {
      ...session,
      user: {
        ...session.user,
        ojt,
      },
    };

    await AuthStorage.set(updatedSession);

    set({
      session: updatedSession,
    });
  },

  hydrate: () => {
    if (hydrationPromise) return hydrationPromise;

    hydrationPromise = (async () => {
      try {
        const session = await AuthStorage.get();

        if (!session) {
          set({
            session: null,
            isHydrated: true,
          });

          return;
        }

        set({ session });

        const response = await me();

        const updatedSession = {
          ...session,
          user: response.user,
        };

        await AuthStorage.set(updatedSession);

        set({
          session: updatedSession,
          isHydrated: true,
        });

        if (response.user.role === "student") {
          try {
            const ojt = await getOJT();
            await get().updateOjt(ojt);
          } catch {
            // A student may not have an assigned OJT yet.
          }
        }
      } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          await AuthStorage.clear();

          set({
            session: null,
            isHydrated: true,
          });

          return;
        }

        set({
          isHydrated: true,
        });
      }
    })().finally(() => {
      hydrationPromise = null;
    });

    return hydrationPromise;
  },

  reset: async () => {
    await AuthStorage.clear();

    set({
      ...DEFAULT_STATE,
      isHydrated: true,
    });
  },
}));

export const useAuthSession = () => useAuthStore((s) => s.session);
export const useAuthUser = () => useAuthStore((s) => s.session?.user);

export const useAuthOjt = () =>
  useAuthStore((s) =>
    s.session?.user.role === "student" ? (s.session.user.ojt ?? null) : null,
  );

export const useIsHydrated = () => useAuthStore((s) => s.isHydrated);
export const useRedirectPath = () => useAuthStore((s) => s.redirectPath);

export const useLogin = () => useAuthStore((s) => s.login);
export const useLogout = () => useAuthStore((s) => s.logout);
export const useUpdateUser = () => useAuthStore((s) => s.updateUser);
export const useUpdateOjt = () => useAuthStore((s) => s.updateOjt);
export const useSetRedirectPath = () => useAuthStore((s) => s.setRedirectPath);
