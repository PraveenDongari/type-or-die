# TYPE OR DIE

A free, no-login arcade typing-speed game. Words fall toward a red danger zone: type them before they land.
Built with **React + TypeScript + Vite + Tailwind CSS** and a small custom canvas engine (no Phaser, so it stays tiny and fast on mobile and free hosting).

```bash
npm install
npm run dev      # local dev server
npm run build    # production build -> dist/index.html (single self-contained file)
```

## Features

- **Modes:** Classic Survival, Time Attack (60 s), Endless, Boss Mode, Daily Challenge (UTC date-seeded: identical for everyone).
- **Difficulty:** Beginner / Easy / Normal / Hard / Expert. Each changes word length & vocabulary tier, fall speed, spawn rate, sentence length and score multiplier.
- **Enemies:** gold ×3, rusher, ghost, freeze, bomb, life/+time words. Four bosses, each with a unique mechanic (summon minions, fog of war, rage on typos, regeneration).
- **Scoring:** combo multiplier up to ×5, quick-kill bonus, clean-typing bonus, streak rewards (10/25/50/75/100).
- **Stats:** WPM (5 chars = 1 word), accuracy, correct/incorrect characters, combo, survival time. Personal bests and improvement vs. the previous best, per mode + difficulty.
- **Progress:** everything is stored in `localStorage` (`type-or-die:v1`). 21 achievements; 6 extra visual themes unlock through skill milestones (never playtime).
- **Mobile:** the layout follows the *visual* viewport, so ad slots, playfield and typing box stay above the on-screen keyboard.

## Project layout

```
src/
  components/        Header, GameCanvas, TypingInput, ScoreBoard, LivesDisplay, ComboDisplay,
                     AdSlot, GameOverScreen, PauseOverlay, selectors, ...
  pages/             Home, Game
  services/          storageService, scoreService, statisticsService, achievementService, adService
  data/              words (5 tiers), sentences (boss phrases)
  games/type-or-die/
    engine/          GameEngine (loop + state), Renderer (canvas), AudioEngine (WebAudio), layout
    systems/         TypingSystem, ScoreSystem, SpawnSystem
    entities/        shared types
    word-generator/  seeded RNG, WordGenerator, SpecFactory, dailyChallenge
    config/          difficulty, modes, bosses, themes, achievements, daily modifiers
```

## Advertising (nothing is faked)

There are exactly **two fixed banner slots**: one above and one below the game, in normal layout flow outside the playfield
(50 px tall on phones, 90 px on large screens, reserved even when empty, so they never shift or overlap the game or input).
With no ad network configured they simply stay empty.

Configure via build-time env vars (e.g. in the Cloudflare Pages dashboard):

| Variable | Purpose |
| --- | --- |
| `VITE_ADSENSE_CLIENT` | AdSense publisher id (`ca-pub-…`) |
| `VITE_ADSENSE_SLOT_TOP` / `VITE_ADSENSE_SLOT_BOTTOM` | AdSense ad-unit ids for the two banners |
| `VITE_GAM_REWARDED_AD_UNIT` | Google Ad Manager **rewarded** ad unit (e.g. `/1234567/type-or-die-rewarded`) |

**Rewarded extra life:** shown only on the Game Over screen, only after an explicit click on *Watch Ad – Get 1 Extra Life*,
at most once per game. The life is granted **only** if the provider fires its reward-granted event; skipped, failed,
empty or unavailable ads grant nothing and show a clear message. Without `VITE_GAM_REWARDED_AD_UNIT` (i.e. until the
site and account are approved for rewarded ads) the button reports that no ad is available. Never any pop-ups or autoplay.

## Deploy to Cloudflare Pages

1. Push the repo to GitHub/GitLab and create a Pages project from it.
2. Build command: `npm run build`  ·  Build output directory: `dist`  ·  Node 20+.
3. (Optional) add the `VITE_*` variables above, then redeploy.

`public/_headers` adds basic security headers. If you enable ads, extend the CSP to allow your ad provider's domains.
