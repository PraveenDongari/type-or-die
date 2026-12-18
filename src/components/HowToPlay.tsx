import { Logo } from "./Logo";

const LEGEND: { glyph: string; name: string; text: string; color: string }[] = [
  { glyph: "★", name: "Gold", text: "×3 points", color: "text-gold" },
  { glyph: "⚡", name: "Rusher", text: "falls fast, ×2", color: "text-danger" },
  { glyph: "👻", name: "Ghost", text: "flickers, ×2", color: "text-muted" },
  { glyph: "❄", name: "Freeze", text: "slows time 4s", color: "text-ice" },
  { glyph: "💣", name: "Bomb", text: "clears the screen", color: "text-accent2" },
  { glyph: "♥", name: "Life", text: "+1 life (+4s in Time Attack)", color: "text-good" },
];

export function HowToPlay() {
  return (
    <div className="space-y-3 text-sm leading-relaxed">
      <ol className="list-decimal space-y-1.5 pl-5 marker:font-bold marker:text-accent">
        <li>
          Words fall toward the <b className="text-danger">danger zone</b>. Type a word and it explodes the
          instant you finish it. No Enter key needed.
        </li>
        <li>
          Wrong keys are ignored and counted as errors. A word that reaches the danger zone costs{" "}
          <b>1 life</b> (or 2 seconds in Time Attack).
        </li>
        <li>
          Chain words without a miss to build a <b className="text-accent">combo</b>. Every 5 in a row adds
          ×0.5 to your multiplier (max ×5). On Normal and above a typo also breaks the combo.
        </li>
        <li>
          Destroy words early and without typos for <b className="text-gold">bonus points</b>. Streaks of 10,
          25, 50, 75 and 100 pay out extra.
        </li>
        <li>
          <b className="text-danger">Bosses</b> need whole phrases. Each boss has its own trick: summoned
          minions, fog, rage or regeneration. Beat one to earn a life back.
        </li>
        <li>
          Pause any time with the button or <kbd className="rounded border border-line bg-bg2 px-1 font-mono text-xs">Esc</kbd>.
          On phones, tap the playfield to bring the keyboard back.
        </li>
      </ol>
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
        {LEGEND.map((l) => (
          <div key={l.name} className="flex items-center gap-2 rounded-lg border border-line bg-bg2 px-2 py-1.5">
            <span className={`text-base ${l.color}`} aria-hidden>
              {l.glyph}
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block text-xs font-bold">{l.name}</span>
              <span className="block truncate text-[10px] text-muted">{l.text}</span>
            </span>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted">
        WPM uses the standard convention of 5 characters per word. Accuracy is correct keystrokes divided by all
        keystrokes. <Logo size="sm" className="inline" /> saves your progress on this device only.
      </p>
    </div>
  );
}
