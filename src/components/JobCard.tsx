"use client";

import Link from "next/link";
import Image from "next/image";
import { Clock, Download, Eye, RefreshCw } from "lucide-react";
import { formatDate, formatFileSize, getStatusColor } from "@/lib/utils";

interface JobCardProps {
  job: {
    id: string;
    prompt: string;
    style: string;
    status: string;
    progress: number;
    thumbnailUrl: string | null;
    modelUrl: string | null;
    modelFileSize: number | null;
    createdAt: string | Date;
    completedAt: string | Date | null;
    errorMessage: string | null;
  };
}

export default function JobCard({ job }: JobCardProps) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 overflow-hidden hover:shadow-md transition-shadow">
      <div className="aspect-video relative bg-gray-100">
        {job.thumbnailUrl ? (
          <Image
            src={job.thumbnailUrl}
            alt={job.prompt}
            fill
            className="object-cover"
            unoptimized
          />
        ) : (
          <div className="flex items-center justify-center h-full text-gray-400">
            <div className="text-center">
              {job.status === "PROCESSING" ? (
                <div className="animate-spin">
                  <RefreshCw className="h-8 w-8 mx-auto" />
                </div>
              ) : job.status === "PENDING" ? (
                <Clock className="h-8 w-8 mx-auto" />
              ) : (
                <Eye className="h-8 w-8 mx-auto" />
              )}
              <p className="mt-2 text-sm">{job.status}</p>
            </div>
          </div>
        )}
        {job.status === "PROCESSING" && (
          <div className="absolute bottom-0 left-0 right-0 bg-black/50 px-3 py-1">
            <div className="flex items-center gap-2">
              <div className="flex-1 bg-gray-600 rounded-full h-2">
                <div
                  className="bg-blue-500 h-2 rounded-full transition-all"
                  style={{ width: `${job.progress}%` }}
                />
              </div>
              <span className="text-white text-xs">{job.progress}%</span>
            </div>
          </div>
        )}
      </div>

      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-medium text-gray-900 line-clamp-2 text-sm">
            {job.prompt}
          </h3>
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(
              job.status
            )}`}
          >
            {job.status}
          </span>
        </div>

        <div className="mt-2 flex items-center gap-2 text-xs text-gray-500">
          <span className="capitalize">{job.style}</span>
          <span>&middot;</span>
          <span>{formatDate(job.createdAt)}</span>
          {job.modelFileSize && (
            <>
              <span>&middot;</span>
              <span>{formatFileSize(job.modelFileSize)}</span>
            </>
          )}
        </div>

        {job.errorMessage && job.status === "FAILED" && (
          <p className="mt-2 text-xs text-red-500 line-clamp-2">
            {job.errorMessage}
          </p>
        )}

        <div className="mt-3 flex items-center gap-2">
          <Link
            href={`/dashboard/jobs/${job.id}`}
            className="flex-1 text-center px-3 py-1.5 bg-primary-600 text-white rounded-md text-sm hover:bg-primary-700 transition-colors"
          >
            <Eye className="h-3 w-3 inline mr-1" />
            View
          </Link>
          {job.modelUrl && (
            <a
              href={job.modelUrl}
              download
              className="px-3 py-1.5 border border-gray-300 rounded-md text-sm text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <Download className="h-3 w-3 inline" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
