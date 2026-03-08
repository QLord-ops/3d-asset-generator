export interface OptimizationReport {
  fileSize: number;
  fileSizeMB: number;
  estimatedPolyCount: number;
  isGLB: boolean;
  warnings: string[];
  passed: boolean;
}

const MAX_FILE_SIZE_MB = 50;
const MAX_POLY_COUNT = 500000;
const RECOMMENDED_FILE_SIZE_MB = 10;
const RECOMMENDED_POLY_COUNT = 100000;

export function analyzeModel(
  buffer: Buffer,
  fileName: string
): OptimizationReport {
  const fileSize = buffer.length;
  const fileSizeMB = Math.round((fileSize / (1024 * 1024)) * 100) / 100;
  const isGLB = fileName.toLowerCase().endsWith(".glb");

  // Estimate poly count from file size (rough heuristic for GLB)
  // Average GLB file: ~100 bytes per triangle (varies widely)
  const estimatedPolyCount = Math.round(fileSize / 100);

  const warnings: string[] = [];

  if (fileSizeMB > MAX_FILE_SIZE_MB) {
    warnings.push(
      `File size (${fileSizeMB}MB) exceeds maximum of ${MAX_FILE_SIZE_MB}MB`
    );
  } else if (fileSizeMB > RECOMMENDED_FILE_SIZE_MB) {
    warnings.push(
      `File size (${fileSizeMB}MB) exceeds recommended ${RECOMMENDED_FILE_SIZE_MB}MB for web use`
    );
  }

  if (estimatedPolyCount > MAX_POLY_COUNT) {
    warnings.push(
      `Estimated poly count (~${estimatedPolyCount.toLocaleString()}) exceeds maximum of ${MAX_POLY_COUNT.toLocaleString()}`
    );
  } else if (estimatedPolyCount > RECOMMENDED_POLY_COUNT) {
    warnings.push(
      `Estimated poly count (~${estimatedPolyCount.toLocaleString()}) exceeds recommended ${RECOMMENDED_POLY_COUNT.toLocaleString()} for web use`
    );
  }

  if (!isGLB) {
    warnings.push("File is not in GLB format. GLB is recommended for web use");
  }

  const passed =
    fileSizeMB <= MAX_FILE_SIZE_MB &&
    estimatedPolyCount <= MAX_POLY_COUNT &&
    isGLB;

  return {
    fileSize,
    fileSizeMB,
    estimatedPolyCount,
    isGLB,
    warnings,
    passed,
  };
}

export function getOptimizationTips(report: OptimizationReport): string[] {
  const tips: string[] = [];

  if (report.fileSizeMB > RECOMMENDED_FILE_SIZE_MB) {
    tips.push("Consider using Draco compression to reduce file size");
    tips.push("Remove unused textures or reduce texture resolution");
  }

  if (report.estimatedPolyCount > RECOMMENDED_POLY_COUNT) {
    tips.push("Consider decimating the mesh to reduce polygon count");
    tips.push("Use LOD (Level of Detail) for web applications");
  }

  if (!report.isGLB) {
    tips.push("Convert to GLB format for best web compatibility");
  }

  if (tips.length === 0) {
    tips.push("Model is well-optimized for web use!");
  }

  return tips;
}
