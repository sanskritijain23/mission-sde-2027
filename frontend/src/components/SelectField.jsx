import { ChevronDown } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const defaultClassName =
  "rounded-xl border border-zinc-200 bg-white/70 px-3 py-2 text-sm text-zinc-900 outline-none transition focus:border-emerald-500/60 dark:border-white/10 dark:bg-white/[0.04] dark:text-white";

function normalizeOptions(options) {
  return options.map((option) => {
    if (typeof option === "string") return { value: option, label: option };
    return { value: option.value ?? option.id, label: option.label ?? option.name ?? option.value ?? option.id };
  });
}

export default function SelectField({
  name,
  value,
  options,
  onChange,
  onValueChange,
  disabled = false,
  className = defaultClassName,
  ariaLabel,
}) {
  const id = useId();
  const rootRef = useRef(null);
  const listRef = useRef(null);
  const normalizedOptions = normalizeOptions(options);
  const selectedIndex = Math.max(0, normalizedOptions.findIndex((option) => option.value === value));
  const selectedOption = normalizedOptions[selectedIndex] ?? normalizedOptions[0];
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(selectedIndex);
  const [menuPosition, setMenuPosition] = useState(null);

  const updateMenuPosition = () => {
    const rect = rootRef.current?.getBoundingClientRect();
    if (!rect) return;

    setMenuPosition({
      left: rect.left,
      top: rect.bottom + 8,
      width: rect.width,
      maxHeight: Math.max(160, Math.min(256, window.innerHeight - rect.bottom - 16)),
    });
  };

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event) => {
      if (rootRef.current?.contains(event.target) || listRef.current?.contains(event.target)) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  useLayoutEffect(() => {
    if (!open) return;
    updateMenuPosition();

    window.addEventListener("resize", updateMenuPosition);
    window.addEventListener("scroll", updateMenuPosition, true);
    return () => {
      window.removeEventListener("resize", updateMenuPosition);
      window.removeEventListener("scroll", updateMenuPosition, true);
    };
  }, [open]);

  useEffect(() => {
    if (open) setActiveIndex(selectedIndex);
  }, [open, selectedIndex]);

  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector(`[data-index="${activeIndex}"]`)?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, open]);

  const emitChange = (nextValue) => {
    onValueChange?.(nextValue);
    onChange?.({
      target: { name, value: nextValue },
      currentTarget: { name, value: nextValue },
    });
  };

  const selectOption = (index) => {
    const option = normalizedOptions[index];
    if (!option || disabled) return;
    emitChange(option.value);
    setOpen(false);
  };

  const handleKeyDown = (event) => {
    if (disabled) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open) {
        updateMenuPosition();
        setOpen(true);
      }
      setActiveIndex((index) => Math.min(index + 1, normalizedOptions.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        updateMenuPosition();
        setOpen(true);
      }
      setActiveIndex((index) => Math.max(index - 1, 0));
    } else if (event.key === "Home") {
      event.preventDefault();
      updateMenuPosition();
      setOpen(true);
      setActiveIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      updateMenuPosition();
      setOpen(true);
      setActiveIndex(normalizedOptions.length - 1);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (open) selectOption(activeIndex);
      else {
        updateMenuPosition();
        setOpen(true);
      }
    } else if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
    }
  };

  const toggleOpen = () => {
    if (!open) updateMenuPosition();
    setOpen((current) => !current);
  };

  const menu =
    open && menuPosition && typeof document !== "undefined"
      ? createPortal(
          <div
            ref={listRef}
            id={`${id}-listbox`}
            role="listbox"
            aria-label={ariaLabel || name}
            tabIndex={-1}
            style={{
              left: menuPosition.left,
              top: menuPosition.top,
              width: menuPosition.width,
              maxHeight: menuPosition.maxHeight,
            }}
            className="fixed z-50 overflow-auto rounded-xl border border-zinc-200 bg-white p-1 text-sm text-zinc-900 shadow-xl shadow-zinc-900/10 outline-none dark:border-white/10 dark:bg-surface-900 dark:text-white dark:shadow-black/40"
          >
            {normalizedOptions.map((option, index) => {
              const selected = option.value === value;
              const active = index === activeIndex;
              return (
                <button
                  key={option.value}
                  id={`${id}-option-${index}`}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  data-index={index}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => selectOption(index)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left transition ${
                    selected
                      ? "bg-emerald-500 text-white"
                      : active
                      ? "bg-zinc-100 text-zinc-950 dark:bg-white/10 dark:text-white"
                      : "text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-200 dark:hover:bg-white/10 dark:hover:text-white"
                  }`}
                >
                  <span className="truncate">{option.label}</span>
                </button>
              );
            })}
          </div>,
          document.body
        )
      : null;

  return (
    <div ref={rootRef} className="relative min-w-0">
      <button
        type="button"
        disabled={disabled || normalizedOptions.length === 0}
        aria-label={ariaLabel || name}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-listbox`}
        aria-activedescendant={open ? `${id}-option-${activeIndex}` : undefined}
        onClick={toggleOpen}
        onKeyDown={handleKeyDown}
        className={`${className} flex w-full items-center justify-between gap-2 text-left disabled:cursor-not-allowed disabled:opacity-60`}
      >
        <span className="truncate">{selectedOption?.label || "Select"}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-zinc-500 transition dark:text-zinc-400 ${open ? "rotate-180" : ""}`} />
      </button>
      {menu}
    </div>
  );
}
