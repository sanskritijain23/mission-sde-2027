import { useRef } from "react";

const STATUS_OPTIONS = ["Planned", "Learning", "Completed"];

export function ProgressSlider({
  id,
  label = "Progress",
  value,
  onChange,
  onCommit,
  disabled = false,
  ariaLabel,
}) {
  const numericValue = clampProgress(value);
  const skipNextBlurRef = useRef(false);

  const commit = (source) => {
    if (!disabled) onCommit?.(numericValue);
    if (source !== "blur") skipNextBlurRef.current = true;
  };

  const handleKeyUp = (event) => {
    if (["ArrowLeft", "ArrowRight", "Home", "End", "PageUp", "PageDown"].includes(event.key)) {
      commit("key");
    }
  };

  const handleBlur = () => {
    if (skipNextBlurRef.current) {
      skipNextBlurRef.current = false;
      return;
    }
    commit("blur");
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3 text-sm">
        <label htmlFor={id} className="font-medium text-zinc-700 dark:text-zinc-200">
          {label}
        </label>
        <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-sm font-semibold text-emerald-600 dark:text-emerald-300">
          {numericValue}%
        </span>
      </div>
      <input
        id={id}
        type="range"
        min="0"
        max="100"
        value={numericValue}
        disabled={disabled}
        aria-label={ariaLabel || label}
        onChange={(event) => onChange?.(Number(event.target.value))}
        onPointerUp={() => commit("pointer")}
        onKeyUp={handleKeyUp}
        onBlur={handleBlur}
        className="h-2 w-full cursor-pointer appearance-none rounded-full bg-zinc-200 accent-emerald-500 outline-none transition focus-visible:ring-2 focus-visible:ring-emerald-500/50 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white/10"
      />
    </div>
  );
}

export function StatusSegmentedControl({
  value,
  onChange,
  options = STATUS_OPTIONS,
  disabled = false,
  label = "Status",
}) {
  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-zinc-700 dark:text-zinc-200">{label}</p>
      <div
        className="grid grid-cols-3 overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100 p-1 dark:border-white/10 dark:bg-white/[0.04]"
        role="group"
        aria-label={label}
      >
        {options.map((option) => {
          const selected = value === option;
          return (
            <button
              key={option}
              type="button"
              disabled={disabled}
              aria-pressed={selected}
              onClick={() => onChange?.(option)}
              className={[
                "min-w-0 rounded-lg px-2.5 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm",
                selected
                  ? "bg-emerald-500 text-white shadow-sm shadow-emerald-500/20"
                  : "text-zinc-600 hover:bg-white hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white",
              ].join(" ")}
            >
              {option}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function MutationStatus({ status }) {
  if (!status) return null;

  const styles = {
    saving: "text-amber-600 dark:text-amber-300",
    saved: "text-emerald-600 dark:text-emerald-300",
    error: "text-rose-600 dark:text-rose-300",
  };

  const labels = {
    saving: "Saving...",
    saved: "Saved",
    error: "Failed to save",
  };

  return (
    <p className={`text-xs font-medium ${styles[status] || styles.error}`} role="status">
      {labels[status] || labels.error}
    </p>
  );
}

function clampProgress(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 0;
  return Math.min(100, Math.max(0, Math.round(parsed)));
}
