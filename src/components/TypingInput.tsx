import { forwardRef, useEffect, useState } from "react";
import { cn } from "../utils/cn";

interface TypingInputProps {
  value: string;
  onChange: (raw: string) => void;
  disabled?: boolean;
  /** Increment to flash the box on a typing error. */
  errorTick: number;
  placeholder?: string;
  onFocusChange?: (focused: boolean) => void;
}

/**
 * The always-visible typing box. It lives *below* the playfield in normal
 * flow, so neither ads nor overlays can ever cover it. Mobile-friendly:
 * 16px+ text (no iOS zoom), autocorrect/autocapitalize off.
 */
export const TypingInput = forwardRef<HTMLInputElement, TypingInputProps>(function TypingInput(
  { value, onChange, disabled, errorTick, placeholder, onFocusChange },
  ref,
) {
  const [shaking, setShaking] = useState(false);

  useEffect(() => {
    if (!errorTick) return;
    setShaking(true);
    const id = window.setTimeout(() => setShaking(false), 190);
    return () => window.clearTimeout(id);
  }, [errorTick]);

  return (
    <div
      className={cn(
        "flex items-center gap-2 border-t border-line bg-bg2 px-3 py-2",
        shaking && "animate-shake",
      )}
    >
      <span aria-hidden className="select-none font-mono text-xl font-black text-accent">
        ›
      </span>
      <input
        ref={ref}
        type="text"
        inputMode="text"
        enterKeyHint="done"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        data-lpignore="true"
        data-form-type="other"
        name="type-or-die-input"
        aria-label="Type the falling words here"
        value={value}
        disabled={disabled}
        placeholder={placeholder ?? "type here…"}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.preventDefault();
        }}
        onFocus={() => onFocusChange?.(true)}
        onBlur={() => onFocusChange?.(false)}
        className={cn(
          "h-12 min-w-0 flex-1 rounded-lg border-2 bg-panel px-3 font-mono text-lg font-bold tracking-wide text-ink outline-none transition-colors placeholder:font-normal placeholder:text-muted/60",
          shaking ? "border-danger" : "border-line focus:border-accent",
        )}
      />
    </div>
  );
});
