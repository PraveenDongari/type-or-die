import { useEffect } from "react";

/**
 * Keeps --app-h / --app-top in sync with the *visual* viewport, so that the
 * whole layout (ads + game + typing input) shrinks above the on-screen
 * keyboard on iOS and Android instead of being covered by it.
 */
export function useViewportHeight(): void {
  useEffect(() => {
    const root = document.documentElement;
    const vv = window.visualViewport;

    const sync = () => {
      const h = vv ? vv.height : window.innerHeight;
      const top = vv ? vv.offsetTop : 0;
      root.style.setProperty("--app-h", `${Math.round(h)}px`);
      root.style.setProperty("--app-top", `${Math.round(top)}px`);
      // iOS scrolls the page to reveal a focused input; keep the shell pinned.
      if (window.scrollY !== 0) window.scrollTo(0, 0);
    };

    sync();
    vv?.addEventListener("resize", sync);
    vv?.addEventListener("scroll", sync);
    window.addEventListener("resize", sync);
    window.addEventListener("orientationchange", sync);
    return () => {
      vv?.removeEventListener("resize", sync);
      vv?.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
      window.removeEventListener("orientationchange", sync);
    };
  }, []);
}
