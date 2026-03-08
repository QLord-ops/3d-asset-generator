import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminUsagePage() {
  const [totalApiCalls, recentLogs, jobsByDay] = await Promise.all([
    prisma.apiUsageLog.count(),
    prisma.apiUsageLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.$queryRaw<{ date: string; count: bigint }[]>`
      SELECT DATE(\"createdAt\") as date, COUNT(*)::bigint as count
      FROM "Job"
      WHERE "createdAt" > NOW() - INTERVAL '30 days'
      GROUP BY DATE("createdAt")
      ORDER BY date DESC
      LIMIT 30
    `.catch(() => [] as { date: string; count: bigint }[]),
  ]);

  const completedJobs = await prisma.job.findMany({
    where: {
      status: "COMPLETED",
      completedAt: { not: null },
    },
    select: {
      createdAt: true,
      completedAt: true,
    },
    take: 100,
    orderBy: { createdAt: "desc" },
  });

  const avgProcessingTime =
    completedJobs.length > 0
      ? Math.round(
          completedJobs.reduce((acc, job) => {
            if (job.completedAt) {
              return (
                acc +
                (job.completedAt.getTime() - job.createdAt.getTime()) / 1000
              );
            }
            return acc;
          }, 0) / completedJobs.length
        )
      : 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">API Usage</h1>
        <p className="mt-1 text-sm text-gray-500">
          Track API calls and processing metrics
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <p className="text-sm text-gray-500">Total API Calls</p>
          <p className="text-2xl font-bold text-gray-900">{totalApiCalls}</p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <p className="text-sm text-gray-500">Avg Processing Time</p>
          <p className="text-2xl font-bold text-gray-900">
            {avgProcessingTime}s
          </p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <p className="text-sm text-gray-500">Jobs (30 days)</p>
          <p className="text-2xl font-bold text-gray-900">
            {jobsByDay.reduce((acc, d) => acc + Number(d.count), 0)}
          </p>
        </div>
      </div>

      {jobsByDay.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <h3 className="font-medium text-gray-900 mb-4">
            Jobs per Day (Last 30 days)
          </h3>
          <div className="flex items-end gap-1 h-32">
            {jobsByDay
              .slice()
              .reverse()
              .map((day, i) => {
                const maxCount = Math.max(
                  ...jobsByDay.map((d) => Number(d.count))
                );
                const height =
                  maxCount > 0
                    ? (Number(day.count) / maxCount) * 100
                    : 0;
                return (
                  <div
                    key={i}
                    className="flex-1 bg-primary-500 rounded-t min-w-1"
                    style={{ height: `${Math.max(height, 4)}%` }}
                    title={`${day.date}: ${Number(day.count)} jobs`}
                  />
                );
              })}
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg border border-gray-200">
        <div className="px-4 py-3 border-b border-gray-200">
          <h2 className="font-medium text-gray-900">Recent API Calls</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left px-4 py-3 text-gray-500 font-medium">
                  Endpoint
                </th>
                <th className="text-left px-4 py-3 text-gray-500 font-medium">
                  Method
                </th>
                <th className="text-left px-4 py-3 text-gray-500 font-medium">
                  Status
                </th>
                <th className="text-left px-4 py-3 text-gray-500 font-medium">
                  Duration
                </th>
                <th className="text-left px-4 py-3 text-gray-500 font-medium">
                  Time
                </th>
              </tr>
            </thead>
            <tbody>
              {recentLogs.map((log) => (
                <tr
                  key={log.id}
                  className="border-b border-gray-50 hover:bg-gray-50"
                >
                  <td className="px-4 py-3 font-mono text-xs">{log.endpoint}</td>
                  <td className="px-4 py-3">
                    <span className="px-1.5 py-0.5 bg-gray-100 rounded text-xs font-mono">
                      {log.method}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-xs font-medium ${
                        log.statusCode && log.statusCode < 400
                          ? "text-green-600"
                          : "text-red-600"
                      }`}
                    >
                      {log.statusCode || "N/A"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500">
                    {log.duration ? `${log.duration}ms` : "N/A"}
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs">
                    {formatDate(log.createdAt)}
                  </td>
                </tr>
              ))}
              {recentLogs.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                    No API calls logged yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
