import { JobStatus, JobType, UserRole } from "@prisma/client";

export type { JobStatus, JobType, UserRole };

export interface JobWithUser {
  id: string;
  userId: string;
  type: JobType;
  status: JobStatus;
  prompt: string;
  style: string;
  imageUrl: string | null;
  meshyTaskId: string | null;
  progress: number;
  modelUrl: string | null;
  thumbnailUrl: string | null;
  modelFileSize: number | null;
  polyCount: number | null;
  errorMessage: string | null;
  retryCount: number;
  maxRetries: number;
  createdAt: Date;
  updatedAt: Date;
  completedAt: Date | null;
  user: {
    id: string;
    name: string | null;
    email: string | null;
    telegramName: string | null;
  };
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface UsageStats {
  totalJobs: number;
  completedJobs: number;
  failedJobs: number;
  pendingJobs: number;
  processingJobs: number;
  totalApiCalls: number;
  avgProcessingTime: number;
}

export const STYLES = [
  { value: "abstract", label: "Abstract" },
  { value: "futuristic", label: "Futuristic" },
  { value: "realistic", label: "Realistic" },
  { value: "low poly", label: "Low Poly" },
  { value: "product render", label: "Product Render" },
] as const;

export type StyleValue = (typeof STYLES)[number]["value"];
