import { prisma } from "@/lib/prisma";
import { formatDate, getStatusColor, formatFileSize } from "@/lib/utils";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function AdminJobsPage() {
  const jobs = await prisma.job.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      user: { select: { name: true, email: true, telegramName: true } },
    },
  });

  const failedJobs = jobs.filter((j) => j.status === "FAILED");

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Job Management</h1>
        <p className="mt-1 text-sm text-gray-500">
          View and manage all generation jobs
        </p>
      </div>

      {failedJobs.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <h3 className="font-medium text-red-800 mb-2">
            Failed Jobs ({failedJobs.length})
          </h3>
          <div className="space-y-2">
            {failedJobs.slice(0, 5).map((job) => (
              <div
                key={job.id}
                className="flex items-center justify-between text-sm"
              >
                <span className="text-red-700">
                  {job.id.slice(0, 8)} - {job.prompt.slice(0, 50)}...
                </span>
                <span className="text-red-500 text-xs">
                  {job.errorMessage?.slice(0, 50)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg border border-gray-200">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="text-left px-4 py-3 text-gray-500 font-medium">
                  ID
                </th>
                <th className="text-left px-4 py-3 text-gray-500 font-medium">
                  User
                </th>
                <th className="text-left px-4 py-3 text-gray-500 font-medium">
                  Prompt
                </th>
                <th className="text-left px-4 py-3 text-gray-500 font-medium">
                  Style
                </th>
                <th className="text-left px-4 py-3 text-gray-500 font-medium">
                  Status
                </th>
                <th className="text-left px-4 py-3 text-gray-500 font-medium">
                  Size
                </th>
                <th className="text-left px-4 py-3 text-gray-500 font-medium">
                  Retries
                </th>
                <th className="text-left px-4 py-3 text-gray-500 font-medium">
                  Created
                </th>
                <th className="text-left px-4 py-3 text-gray-500 font-medium">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => (
                <tr
                  key={job.id}
                  className="border-b border-gray-50 hover:bg-gray-50"
                >
                  <td className="px-4 py-3 font-mono text-xs text-gray-500">
                    {job.id.slice(0, 8)}
                  </td>
                  <td className="px-4 py-3">
                    {job.user.name || job.user.email || job.user.telegramName || "N/A"}
                  </td>
                  <td className="px-4 py-3 max-w-xs truncate">{job.prompt}</td>
                  <td className="px-4 py-3 capitalize">{job.style}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(
                        job.status
                      )}`}
                    >
                      {job.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500">
                    {job.modelFileSize ? formatFileSize(job.modelFileSize) : "-"}
                  </td>
                  <td className="px-4 py-3 text-gray-500">
                    {job.retryCount}/{job.maxRetries}
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs">
                    {formatDate(job.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/dashboard/jobs/${job.id}`}
                      className="text-primary-600 hover:text-primary-800 text-xs font-medium"
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
