import { create } from "zustand";

import { Props as SnackbarProps } from "@/components/ui/Snackbar";

type SnackbarState = Pick<
  SnackbarProps,
  "visible" | "message" | "type" | "icon" | "duration"
>;

type SnackbarActions = {
  showSnackbar: (
    message: SnackbarProps["message"],
    type?: SnackbarProps["type"],
    icon?: SnackbarProps["icon"],
    duration?: SnackbarProps["duration"],
  ) => void;

  hideSnackbar: () => void;
};

type SnackbarStore = SnackbarState & SnackbarActions;

const DEFAULT_STATE: SnackbarState = {
  visible: false,
  message: "",
  type: "success",
  icon: undefined,
  duration: 3000,
};

export const useSnackbarStore = create<SnackbarStore>((set, get) => ({
  ...DEFAULT_STATE,

  showSnackbar: (message, type = "success", icon, duration = 3000) => {
    if (get().visible) {
      set({ visible: false });
    }

    setTimeout(() => {
      set({
        visible: true,
        message,
        type,
        icon,
        duration,
      });
    }, 0);
  },

  hideSnackbar: () => set({ visible: false }),
}));

// State selectors
export const useSnackbarVisible = () => useSnackbarStore((s) => s.visible);
export const useSnackbarType = () => useSnackbarStore((s) => s.type);
export const useSnackbarMessage = () => useSnackbarStore((s) => s.message);
export const useSnackbarDuration = () => useSnackbarStore((s) => s.duration);
export const useSnackbarIcon = () => useSnackbarStore((s) => s.icon);

// Action selectors
export const useShowSnackbar = () => useSnackbarStore((s) => s.showSnackbar);
export const useHideSnackbar = () => useSnackbarStore((s) => s.hideSnackbar);
