import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

export function formatNumber(num: number): string {
  return num.toLocaleString("en-US");
}

export function getStatusColor(status: string): string {
  switch (status) {
    case "COMPLETED":
      return "text-green-600 bg-green-50 border-green-200";
    case "PROCESSING":
      return "text-blue-600 bg-blue-50 border-blue-200";
    case "PENDING":
      return "text-yellow-600 bg-yellow-50 border-yellow-200";
    case "FAILED":
      return "text-red-600 bg-red-50 border-red-200";
    case "CANCELLED":
      return "text-gray-600 bg-gray-50 border-gray-200";
    default:
      return "text-gray-600 bg-gray-50 border-gray-200";
  }
}
