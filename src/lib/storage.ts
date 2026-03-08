import { promises as fs } from "fs";
import path from "path";
import { v4 as uuidv4 } from "uuid";

const STORAGE_DIR = path.join(process.cwd(), "storage");
const PUBLIC_DIR = path.join(process.cwd(), "public", "uploads");

async function ensureDir(dir: string): Promise<void> {
  try {
    await fs.mkdir(dir, { recursive: true });
  } catch {
    // Directory already exists
  }
}

export interface StorageResult {
  fileName: string;
  filePath: string;
  publicUrl: string;
  fileSize: number;
}

export async function saveFile(
  buffer: Buffer,
  originalName: string,
  subfolder: string = "models"
): Promise<StorageResult> {
  const ext = path.extname(originalName);
  const fileName = `${uuidv4()}${ext}`;
  const dir = path.join(STORAGE_DIR, subfolder);
  const publicDir = path.join(PUBLIC_DIR, subfolder);

  await ensureDir(dir);
  await ensureDir(publicDir);

  const filePath = path.join(dir, fileName);
  const publicPath = path.join(publicDir, fileName);

  await fs.writeFile(filePath, buffer);
  // Also save to public directory for serving
  await fs.writeFile(publicPath, buffer);

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const publicUrl = `${appUrl}/uploads/${subfolder}/${fileName}`;

  return {
    fileName,
    filePath,
    publicUrl,
    fileSize: buffer.length,
  };
}

export async function deleteFile(filePath: string): Promise<void> {
  try {
    await fs.unlink(filePath);
  } catch {
    // File may not exist
  }
}

export async function getFileBuffer(filePath: string): Promise<Buffer> {
  return fs.readFile(filePath);
}

export function getFileSizeMB(bytes: number): number {
  return Math.round((bytes / (1024 * 1024)) * 100) / 100;
}
