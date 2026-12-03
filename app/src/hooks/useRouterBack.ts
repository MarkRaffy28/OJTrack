import { router, type Href } from "expo-router";

export function useRouterBack() {
  const goBack = (fallbackRoute?: Href) => {
    if (router.canGoBack()) {
      router.back();
      return;
    }

    if (fallbackRoute) {
      router.replace(fallbackRoute as never);
    }
  };

  return { goBack, canGoBack: router.canGoBack };
}
