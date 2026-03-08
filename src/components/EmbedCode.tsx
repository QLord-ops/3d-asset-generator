"use client";

import { useState } from "react";
import { Check, Copy, Code } from "lucide-react";
import {
  generateModelViewerEmbed,
  generateThreeJsEmbed,
  generateReactThreeFiberEmbed,
} from "@/lib/embed";

interface EmbedCodeProps {
  modelUrl: string;
  posterUrl?: string;
}

type EmbedType = "model-viewer" | "threejs" | "r3f";

export default function EmbedCode({ modelUrl, posterUrl }: EmbedCodeProps) {
  const [activeTab, setActiveTab] = useState<EmbedType>("model-viewer");
  const [copied, setCopied] = useState(false);

  const embedCodes: Record<EmbedType, { label: string; code: string }> = {
    "model-viewer": {
      label: "Model Viewer",
      code: generateModelViewerEmbed(modelUrl, posterUrl),
    },
    threejs: {
      label: "Three.js",
      code: generateThreeJsEmbed(modelUrl),
    },
    r3f: {
      label: "React Three Fiber",
      code: generateReactThreeFiberEmbed(modelUrl),
    },
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(embedCodes[activeTab].code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <Code className="h-4 w-4 text-gray-500" />
          <h3 className="font-medium text-sm text-gray-900">Embed Code</h3>
        </div>
        <div className="flex gap-1">
          {(Object.keys(embedCodes) as EmbedType[]).map((key) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`px-3 py-1 text-xs rounded-md transition-colors ${
                activeTab === key
                  ? "bg-primary-100 text-primary-700"
                  : "text-gray-500 hover:text-gray-700 hover:bg-gray-100"
              }`}
            >
              {embedCodes[key].label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative">
        <pre className="p-4 text-xs text-gray-800 overflow-x-auto bg-gray-50 max-h-80">
          <code>{embedCodes[activeTab].code}</code>
        </pre>
        <button
          onClick={handleCopy}
          className="absolute top-2 right-2 p-2 bg-white rounded-md border border-gray-200 shadow-sm hover:bg-gray-50 transition-colors"
          title="Copy to clipboard"
        >
          {copied ? (
            <Check className="h-4 w-4 text-green-500" />
          ) : (
            <Copy className="h-4 w-4 text-gray-500" />
          )}
        </button>
      </div>
    </div>
  );
}
