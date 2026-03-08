import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: {
        select: { jobs: true },
      },
    },
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
        <p className="mt-1 text-sm text-gray-500">
          View users and manage quotas
        </p>
      </div>

      <div className="bg-white rounded-lg border border-gray-200">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="text-left px-4 py-3 text-gray-500 font-medium">
                  Name
                </th>
                <th className="text-left px-4 py-3 text-gray-500 font-medium">
                  Email
                </th>
                <th className="text-left px-4 py-3 text-gray-500 font-medium">
                  Telegram
                </th>
                <th className="text-left px-4 py-3 text-gray-500 font-medium">
                  Role
                </th>
                <th className="text-left px-4 py-3 text-gray-500 font-medium">
                  Jobs
                </th>
                <th className="text-left px-4 py-3 text-gray-500 font-medium">
                  Quota
                </th>
                <th className="text-left px-4 py-3 text-gray-500 font-medium">
                  Joined
                </th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr
                  key={user.id}
                  className="border-b border-gray-50 hover:bg-gray-50"
                >
                  <td className="px-4 py-3 font-medium">
                    {user.name || "N/A"}
                  </td>
                  <td className="px-4 py-3 text-gray-500">
                    {user.email || "N/A"}
                  </td>
                  <td className="px-4 py-3 text-gray-500">
                    {user.telegramName || user.telegramId || "N/A"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                        user.role === "ADMIN"
                          ? "bg-purple-50 text-purple-700"
                          : "bg-gray-50 text-gray-700"
                      }`}
                    >
                      {user.role}
                    </span>
                  </td>
                  <td className="px-4 py-3">{user._count.jobs}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-sm ${
                        user.quotaUsed >= user.quotaLimit
                          ? "text-red-600 font-medium"
                          : "text-gray-600"
                      }`}
                    >
                      {user.quotaUsed} / {user.quotaLimit}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs">
                    {formatDate(user.createdAt)}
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
