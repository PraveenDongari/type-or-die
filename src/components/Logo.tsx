import { cn } from "../utils/cn";

interface LogoProps {
  size?: "sm" | "xl";
  className?: string;
}

export function Logo({ size = "xl", className }: LogoProps) {
  return (
    <div
      className={cn("select-none font-mono font-black leading-none tracking-tighter", className)}
      aria-label="Type or Die"
      role="img"
    >
      {size === "xl" ? (
        <div className="flex flex-col items-center gap-1">
          <div
            className="text-5xl text-ink sm:text-7xl"
            style={{ textShadow: "0 0 24px color-mix(in oklab, var(--c-accent) 60%, transparent)" }}
          >
            TYPE
          </div>
          <div className="flex items-center gap-3 text-4xl sm:text-6xl">
            <span className="text-accent2">OR</span>
            <span
              className="text-danger"
              style={{ textShadow: "0 0 24px color-mix(in oklab, var(--c-danger) 70%, transparent)" }}
            >
              DIE<span className="animate-blink text-accent">_</span>
            </span>
          </div>
        </div>
      ) : (
        <span className="text-base">
          <span className="text-ink">TYPE</span> <span className="text-accent2">OR</span>{" "}
          <span className="text-danger">DIE</span>
          <span className="animate-blink text-accent">_</span>
        </span>
      )}
    </div>
  );
}
