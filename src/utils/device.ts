export function isCoarsePointer(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
}

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Mobile browsers only open the on-screen keyboard when an input is focused
 * *inside* a user gesture. Call this from the Play / Restart click handler: it
 * focuses a throw-away input, and the game's real input takes focus a moment
 * later while the keyboard stays open.
 */
export function primeKeyboard(): void {
  try {
    const el = document.createElement("input");
    el.setAttribute("aria-hidden", "true");
    el.tabIndex = -1;
    el.style.cssText =
      "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px;pointer-events:none;";
    document.body.appendChild(el);
    el.focus({ preventScroll: true });
    window.setTimeout(() => el.remove(), 1500);
  } catch {
    /* non-critical */
  }
}

export function newSessionId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
