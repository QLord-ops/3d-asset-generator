"use client";

import { STYLES } from "@/types";
import { cn } from "@/lib/utils";

interface StyleSelectorProps {
  value: string;
  onChange: (value: string) => void;
}

const styleIcons: Record<string, string> = {
  abstract: "🎨",
  futuristic: "🚀",
  realistic: "📷",
  "low poly": "🔷",
  "product render": "📦",
};

export default function StyleSelector({ value, onChange }: StyleSelectorProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
      {STYLES.map((style) => (
        <button
          key={style.value}
          type="button"
          onClick={() => onChange(style.value)}
          className={cn(
            "flex flex-col items-center gap-1 p-3 rounded-lg border-2 transition-all text-sm",
            value === style.value
              ? "border-primary-500 bg-primary-50 text-primary-700"
              : "border-gray-200 hover:border-gray-300 text-gray-600"
          )}
        >
          <span className="text-2xl">{styleIcons[style.value]}</span>
          <span className="font-medium">{style.label}</span>
        </button>
      ))}
    </div>
  );
}
