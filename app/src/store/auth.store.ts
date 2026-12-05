import axios from "axios";
import { create } from "zustand";

import { me } from "@/api/auth.api";
import { AuthSession } from "@/schemas/auth.schema";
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

export const useAuthStore = create<AuthStore>()((set, get) => ({
  ...DEFAULT_STATE,

  login: async (session) => {
    await AuthStorage.set(session);

    set({
      session,
      isHydrated: true,
    });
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

  hydrate: async () => {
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
export const useIsHydrated = () => useAuthStore((s) => s.isHydrated);
export const useRedirectPath = () => useAuthStore((s) => s.redirectPath);

export const useLogin = () => useAuthStore((s) => s.login);
export const useLogout = () => useAuthStore((s) => s.logout);
export const useUpdateUser = () => useAuthStore((s) => s.updateUser);
export const useSetRedirectPath = () => useAuthStore((s) => s.setRedirectPath);
