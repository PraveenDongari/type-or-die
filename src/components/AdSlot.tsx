import { useEffect, useMemo } from "react";
import { getBannerConfig, loadAdsense, type BannerPosition } from "../services/adService";

interface AdSlotProps {
  position: BannerPosition;
}

/**
 * One of exactly two fixed banner slots (above / below the game).
 * - Reserved size via the .ad-slot class (50px mobile, 90px large screens), so
 *   the layout never shifts whether or not an ad loads.
 * - Lives in normal flow outside the game area: it can never overlap the
 *   playfield or the typing input.
 * - Stays empty when no ad network is configured. No placeholder creatives.
 */
export function AdSlot({ position }: AdSlotProps) {
  const cfg = useMemo(() => getBannerConfig(position), [position]);
  const big = useMemo(
    () => window.matchMedia("(min-width: 768px) and (min-height: 720px)").matches,
    [],
  );

  useEffect(() => {
    if (!cfg) return;
    loadAdsense(cfg.client);
    try {
      const w = window as unknown as { adsbygoogle?: unknown[] };
      (w.adsbygoogle = w.adsbygoogle || []).push({});
    } catch {
      /* ad blocked: slot stays empty */
    }
  }, [cfg]);

  return (
    <div
      className="flex w-full shrink-0 items-center justify-center bg-bg2 px-2 py-1"
      data-ad-position={position}
    >
      <div
        className="ad-slot rounded border border-dashed border-line/60"
        role="complementary"
        aria-label={`Advertisement (${position})`}
      >
        {cfg ? (
          <ins
            className="adsbygoogle"
            style={{ display: "inline-block", width: big ? 728 : 320, height: big ? 90 : 50 }}
            data-ad-client={cfg.client}
            data-ad-slot={cfg.slot}
          />
        ) : (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-[10px] uppercase tracking-[0.25em] text-muted/40">
            Advertisement
          </span>
        )}
      </div>
    </div>
  );
}
