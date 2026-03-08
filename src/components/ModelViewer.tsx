"use client";

import { useEffect, useRef } from "react";

interface ModelViewerProps {
  src: string;
  poster?: string;
  alt?: string;
  className?: string;
}

export default function ModelViewer({
  src,
  poster,
  alt = "3D Model",
  className = "",
}: ModelViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Dynamically import model-viewer
    import("@google/model-viewer").catch(() => {
      // model-viewer may already be loaded
    });
  }, []);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {/* @ts-expect-error - model-viewer is a custom element */}
      <model-viewer
        src={src}
        poster={poster || ""}
        alt={alt}
        shadow-intensity="1"
        camera-controls=""
        touch-action="pan-y"
        auto-rotate=""
        ar=""
        style={{ width: "100%", height: "100%", minHeight: "400px" }}
      />
    </div>
  );
}
