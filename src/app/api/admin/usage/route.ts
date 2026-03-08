import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [totalJobs, completedJobs, failedJobs, pendingJobs, processingJobs, totalApiCalls] =
      await Promise.all([
        prisma.job.count(),
        prisma.job.count({ where: { status: "COMPLETED" } }),
        prisma.job.count({ where: { status: "FAILED" } }),
        prisma.job.count({ where: { status: "PENDING" } }),
        prisma.job.count({ where: { status: "PROCESSING" } }),
        prisma.apiUsageLog.count(),
      ]);

    return NextResponse.json({
      success: true,
      data: {
        totalJobs,
        completedJobs,
        failedJobs,
        pendingJobs,
        processingJobs,
        totalApiCalls,
      },
    });
  } catch (error) {
    console.error("Error fetching usage stats:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
