import { Logo } from "./Logo";

interface HeaderProps {
  muted: boolean;
  onToggleMute: () => void;
  showLogo?: boolean;
}

export function SoundIcon({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M11 5 6 9H3v6h3l5 4V5Z" />
      {muted ? (
        <>
          <path d="m22 9-6 6" />
          <path d="m16 9 6 6" />
        </>
      ) : (
        <>
          <path d="M15.5 8.5a5 5 0 0 1 0 7" />
          <path d="M18.5 5.5a9 9 0 0 1 0 13" />
        </>
      )}
    </svg>
  );
}

export function Header({ muted, onToggleMute, showLogo = true }: HeaderProps) {
  return (
    <header className="flex items-center justify-between px-4 py-2">
      <div className="min-h-6">{showLogo && <Logo size="sm" />}</div>
      <button
        type="button"
        onClick={onToggleMute}
        aria-pressed={muted}
        aria-label={muted ? "Unmute sound" : "Mute sound"}
        title={muted ? "Sound off" : "Sound on"}
        className="flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-panel text-muted transition hover:text-ink"
      >
        <SoundIcon muted={muted} />
      </button>
    </header>
  );
}
