import { useEffect } from "react";
import { router, useNavigation, usePathname, type Href } from "expo-router";

let pathChanges = 0;
let lastPath: string | null = null;

export function useTrackNavigation() {
  const pathname = usePathname();

  useEffect(() => {
    if (lastPath !== null && lastPath !== pathname) {
      pathChanges += 1;
    }
    lastPath = pathname;
  }, [pathname]);
}

function getParentPath(pathname: string): Href {
  const segments = pathname.split("/").filter(Boolean);

  segments.pop();

  return (segments.length ? `/${segments.join("/")}` : "/") as Href;
}

export function useBackNavigation() {
  const navigation = useNavigation();
  const pathname = usePathname();

  const canGoBack = () => navigation.canGoBack();

  const goBack = (fallbackRoute?: Href) => {
    if (pathChanges > 0 && canGoBack()) {
      router.back();
      return;
    }

    router.replace(fallbackRoute ?? getParentPath(pathname));
  };

  return { goBack, canGoBack };
}