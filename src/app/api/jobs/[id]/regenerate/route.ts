import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const originalJob = await prisma.job.findUnique({
      where: { id: params.id },
    });

    if (!originalJob) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    if (originalJob.userId !== session.user.id && session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Check quota
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (user.quotaUsed >= user.quotaLimit) {
      return NextResponse.json(
        { error: "Monthly quota exceeded" },
        { status: 429 }
      );
    }

    // Create new job with same parameters
    const newJob = await prisma.job.create({
      data: {
        userId: session.user.id,
        type: originalJob.type,
        prompt: originalJob.prompt,
        style: originalJob.style,
        imageUrl: originalJob.imageUrl,
      },
    });

    await prisma.user.update({
      where: { id: session.user.id },
      data: { quotaUsed: { increment: 1 } },
    });

    return NextResponse.json(
      { success: true, data: newJob },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error regenerating job:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
