import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import Link from "next/link";
import {
  ArrowLeft,
  Download,
  RefreshCw,
  AlertTriangle,
  FileBox,
  Layers,
} from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDate, formatFileSize, getStatusColor, formatNumber } from "@/lib/utils";
import ModelViewer from "@/components/ModelViewer";
import EmbedCode from "@/components/EmbedCode";
import RegenerateButton from "./RegenerateButton";

export const dynamic = "force-dynamic";

interface PageProps {
  params: { id: string };
}

export default async function JobDetailPage({ params }: PageProps) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/login");

  const job = await prisma.job.findUnique({
    where: { id: params.id },
  });

  if (!job || (job.userId !== session.user.id && session.user.role !== "ADMIN")) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link
          href="/dashboard"
          className="p-2 hover:bg-gray-100 rounded-md transition-colors"
        >
          <ArrowLeft className="h-5 w-5 text-gray-500" />
        </Link>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-gray-900 line-clamp-1">
            {job.prompt}
          </h1>
          <div className="flex items-center gap-3 mt-1">
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(
                job.status
              )}`}
            >
              {job.status}
            </span>
            <span className="text-sm text-gray-500 capitalize">
              {job.style}
            </span>
            <span className="text-sm text-gray-500">
              {formatDate(job.createdAt)}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {job.modelUrl && (
            <a
              href={job.modelUrl}
              download
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 transition-colors text-sm font-medium"
            >
              <Download className="h-4 w-4" />
              Download GLB
            </a>
          )}
          <RegenerateButton jobId={job.id} />
        </div>
      </div>

      {job.status === "PROCESSING" && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center gap-3">
            <RefreshCw className="h-5 w-5 text-blue-500 animate-spin" />
            <div className="flex-1">
              <p className="text-sm font-medium text-blue-800">
                Processing your 3D model...
              </p>
              <div className="mt-2 flex items-center gap-3">
                <div className="flex-1 bg-blue-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all"
                    style={{ width: `${job.progress}%` }}
                  />
                </div>
                <span className="text-sm text-blue-700">{job.progress}%</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {job.status === "FAILED" && job.errorMessage && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-red-500" />
            <div>
              <p className="text-sm font-medium text-red-800">
                Generation failed
              </p>
              <p className="text-sm text-red-600 mt-1">{job.errorMessage}</p>
            </div>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {job.modelUrl && (
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="p-4 border-b border-gray-200">
                <h2 className="font-medium text-gray-900">3D Preview</h2>
              </div>
              <ModelViewer
                src={job.modelUrl}
                poster={job.thumbnailUrl || undefined}
                className="h-96"
              />
            </div>
          )}

          {job.modelUrl && (
            <EmbedCode
              modelUrl={job.modelUrl}
              posterUrl={job.thumbnailUrl || undefined}
            />
          )}
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <h3 className="font-medium text-gray-900 mb-3">Details</h3>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-gray-500">Type</dt>
                <dd className="text-gray-900 font-medium">{job.type.replace("_", " ")}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Style</dt>
                <dd className="text-gray-900 font-medium capitalize">
                  {job.style}
                </dd>
              </div>
              <div>
                <dt className="text-gray-500">Created</dt>
                <dd className="text-gray-900">{formatDate(job.createdAt)}</dd>
              </div>
              {job.completedAt && (
                <div>
                  <dt className="text-gray-500">Completed</dt>
                  <dd className="text-gray-900">
                    {formatDate(job.completedAt)}
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-gray-500">Retries</dt>
                <dd className="text-gray-900">
                  {job.retryCount} / {job.maxRetries}
                </dd>
              </div>
            </dl>
          </div>

          {job.modelFileSize && (
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              <h3 className="font-medium text-gray-900 mb-3">
                Optimization Report
              </h3>
              <div className="space-y-3">
                <div className="flex items-center gap-3 text-sm">
                  <FileBox className="h-4 w-4 text-gray-400" />
                  <span className="text-gray-500">File Size:</span>
                  <span className="font-medium text-gray-900">
                    {formatFileSize(job.modelFileSize)}
                  </span>
                </div>
                {job.polyCount && (
                  <div className="flex items-center gap-3 text-sm">
                    <Layers className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-500">Est. Polygons:</span>
                    <span className="font-medium text-gray-900">
                      ~{formatNumber(job.polyCount)}
                    </span>
                  </div>
                )}
                <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded text-xs text-green-700">
                  GLB format - optimized for web
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
