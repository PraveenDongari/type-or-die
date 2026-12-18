/**
 * Advertising integration.
 *
 * Nothing here ever fakes an ad or a reward:
 *  - Banner slots stay empty unless an AdSense publisher + slot ids are configured.
 *  - The rewarded "extra life" only runs through Google Ad Manager's rewarded
 *    format (GPT) when VITE_GAM_REWARDED_AD_UNIT is set - i.e. only when the
 *    site and the account are eligible and approved. Otherwise the player gets
 *    a clear "no ad available" message and no reward.
 *  - A reward is granted ONLY after the provider fires its "granted" event.
 *    Skipped, failed, closed-early and unavailable ads never grant anything.
 *  - Nothing is ever shown automatically; showRewardedAd() is only called from
 *    an explicit button press on the Game Over screen.
 */

export type BannerPosition = "top" | "bottom";

export interface BannerConfig {
  client: string;
  slot: string;
}

export type RewardedStatus = "completed" | "skipped" | "failed" | "unavailable";

export interface RewardedResult {
  status: RewardedStatus;
  message: string;
}

const env = import.meta.env;

export function getBannerConfig(position: BannerPosition): BannerConfig | null {
  const client = env.VITE_ADSENSE_CLIENT;
  const slot = position === "top" ? env.VITE_ADSENSE_SLOT_TOP : env.VITE_ADSENSE_SLOT_BOTTOM;
  return client && slot ? { client, slot } : null;
}

let adsenseLoaded = false;
export function loadAdsense(client: string): void {
  if (adsenseLoaded || typeof document === "undefined") return;
  adsenseLoaded = true;
  const s = document.createElement("script");
  s.async = true;
  s.crossOrigin = "anonymous";
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`;
  s.onerror = () => {
    adsenseLoaded = false; // blocked or offline: slot simply stays empty
  };
  document.head.appendChild(s);
}

// ------------------------------------------------------------------ rewarded

const NO_AD: RewardedResult = {
  status: "unavailable",
  message: "No rewarded ad is available right now. Please try again later.",
};

export function isRewardedConfigured(): boolean {
  return !!env.VITE_GAM_REWARDED_AD_UNIT;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
type Gpt = any;

declare global {
  interface Window {
    googletag?: Gpt;
  }
}

let gptPromise: Promise<void> | null = null;

function loadGpt(): Promise<void> {
  if (gptPromise) return gptPromise;
  gptPromise = new Promise<void>((resolve, reject) => {
    window.googletag = window.googletag || { cmd: [] };
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://securepubads.g.doubleclick.net/tag/js/gpt.js";
    s.onload = () => resolve();
    s.onerror = () => {
      gptPromise = null;
      reject(new Error("ad script blocked"));
    };
    document.head.appendChild(s);
  });
  return gptPromise;
}

let inFlight = false;

/**
 * Requests and shows one rewarded ad. Resolves with status "completed" only
 * when the provider confirmed that the reward was earned.
 */
export async function showRewardedAd(): Promise<RewardedResult> {
  const unit = env.VITE_GAM_REWARDED_AD_UNIT;
  if (!unit) return NO_AD;
  if (inFlight) return { status: "failed", message: "An ad request is already in progress." };
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return { status: "unavailable", message: "You appear to be offline, so no ad can be shown." };
  }

  inFlight = true;
  try {
    await loadGpt();
  } catch {
    inFlight = false;
    return NO_AD;
  }

  return new Promise<RewardedResult>((resolve) => {
    const gt: Gpt = window.googletag;
    let settled = false;
    let granted = false;
    let slot: Gpt = null;
    let readyTimer: ReturnType<typeof setTimeout> | undefined;
    let graceTimer: ReturnType<typeof setTimeout> | undefined;
    const handlers: [string, (e: Gpt) => void][] = [];

    const finish = (r: RewardedResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(readyTimer);
      clearTimeout(graceTimer);
      try {
        const pubads = gt.pubads();
        handlers.forEach(([name, fn]) => pubads.removeEventListener(name, fn));
        if (slot) gt.destroySlots([slot]);
      } catch {
        /* ignore */
      }
      inFlight = false;
      resolve(r);
    };

    // If nothing is ready within 8s there is no ad to show.
    readyTimer = setTimeout(() => finish(NO_AD), 8000);

    gt.cmd.push(() => {
      try {
        slot = gt.defineOutOfPageSlot(unit, gt.enums.OutOfPageFormat.REWARDED);
        if (!slot) {
          finish(NO_AD);
          return;
        }
        slot.addService(gt.pubads());

        const on = (name: string, fn: (e: Gpt) => void) => {
          const wrapped = (e: Gpt) => {
            if (!e.slot || e.slot === slot) fn(e);
          };
          handlers.push([name, wrapped]);
          gt.pubads().addEventListener(name, wrapped);
        };

        on("rewardedSlotReady", (e) => {
          clearTimeout(readyTimer); // an ad is ready; the player decides from here
          e.makeRewardedVisible();
        });
        on("slotRenderEnded", (e) => {
          if (e.isEmpty) finish(NO_AD);
        });
        on("rewardedSlotGranted", () => {
          granted = true;
          // Resolve when the player closes the ad (or shortly after, as a fallback).
          graceTimer = setTimeout(
            () => finish({ status: "completed", message: "Reward earned!" }),
            6000,
          );
        });
        on("rewardedSlotClosed", () => {
          finish(
            granted
              ? { status: "completed", message: "Reward earned!" }
              : { status: "skipped", message: "The ad was skipped, so no extra life was granted." },
          );
        });

        gt.enableServices();
        gt.display(slot);
      } catch {
        finish({ status: "failed", message: "The ad could not be loaded. No extra life was granted." });
      }
    });
  });
}
