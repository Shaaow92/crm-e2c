"use client";

import { Star } from "lucide-react";

interface StarRatingProps {
  value: number;
  onChange?: (next: number) => void;
  size?: "sm" | "md" | "lg";
  showValue?: boolean;
}

export function StarRating({
  value,
  onChange,
  size = "sm",
  showValue = false,
}: StarRatingProps) {
  const iconSize = size === "lg" ? 20 : size === "md" ? 16 : 13;

  return (
    <div className="inline-flex items-center gap-1">
      <div className="inline-flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= Math.round(value);
          if (onChange) {
            return (
              <button
                key={star}
                type="button"
                onClick={() => onChange(star)}
                aria-label={`Note ${star} sur 5`}
                className="p-0.5 rounded transition-transform hover:scale-110 cursor-pointer"
              >
                <Star
                  size={iconSize}
                  className={
                    filled
                      ? "fill-amber-400 text-amber-500"
                      : "fill-transparent text-slate-300 hover:text-amber-300"
                  }
                />
              </button>
            );
          }
          return (
            <Star
              key={star}
              size={iconSize}
              className={
                filled
                  ? "fill-amber-400 text-amber-500"
                  : "fill-transparent text-slate-300"
              }
            />
          );
        })}
      </div>
      {showValue && (
        <span className="text-xs font-mono font-semibold text-slate-600 ml-1">
          {value.toFixed(1)}/5
        </span>
      )}
    </div>
  );
}
