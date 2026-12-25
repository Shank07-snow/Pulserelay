import React from "react";

export function InterestPicker({ available, selected, onToggle, max = 5 }) {
  return (
    <div className="flex flex-wrap gap-2">
      {available.map((tag) => {
        const isSelected = selected.includes(tag);
        const disabled = !isSelected && selected.length >= max;
        return (
          <button
            key={tag}
            type="button"
            disabled={disabled}
            onClick={() => onToggle(tag)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium capitalize transition ${
              isSelected
                ? "bg-accent text-white shadow-sm shadow-accent/30"
                : disabled
                  ? "cursor-not-allowed border border-white/5 bg-surface/40 text-slate-600"
                  : "border border-white/10 bg-surface text-slate-300 hover:border-accent/50 hover:text-white"
            }`}
          >
            {tag}
          </button>
        );
      })}
    </div>
  );
}
