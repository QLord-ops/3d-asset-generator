import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { STYLES } from "@/types";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const searchParams = req.nextUrl.searchParams;
    const page = parseInt(searchParams.get("page") || "1");
    const pageSize = parseInt(searchParams.get("pageSize") || "20");
    const status = searchParams.get("status");

    const where: Record<string, unknown> = { userId: session.user.id };
    if (status) {
      where.status = status;
    }

    const [jobs, total] = await Promise.all([
      prisma.job.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.job.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        items: jobs,
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  } catch (error) {
    console.error("Error fetching jobs:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { prompt, style, imageUrl } = await req.json();

    if (!prompt || typeof prompt !== "string" || prompt.trim().length === 0) {
      return NextResponse.json(
        { error: "Prompt is required" },
        { status: 400 }
      );
    }

    // Validate style
    const validStyles = STYLES.map((s) => s.value);
    const selectedStyle = validStyles.includes(style) ? style : "realistic";

    // Check user quota
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Reset quota if needed (monthly reset)
    const now = new Date();
    if (now > user.quotaResetAt) {
      const nextReset = new Date(now.getFullYear(), now.getMonth() + 1, 1);
      await prisma.user.update({
        where: { id: user.id },
        data: { quotaUsed: 0, quotaResetAt: nextReset },
      });
      user.quotaUsed = 0;
    }

    if (user.quotaUsed >= user.quotaLimit) {
      return NextResponse.json(
        { error: "Monthly quota exceeded. Please wait for quota reset or contact admin." },
        { status: 429 }
      );
    }

    const jobType = imageUrl ? "IMAGE_TO_3D" : "TEXT_TO_3D";

    const job = await prisma.job.create({
      data: {
        userId: session.user.id,
        type: jobType,
        prompt: prompt.trim(),
        style: selectedStyle,
        imageUrl: imageUrl || null,
      },
    });

    // Increment quota
    await prisma.user.update({
      where: { id: session.user.id },
      data: { quotaUsed: { increment: 1 } },
    });

    // Log API usage
    await prisma.apiUsageLog.create({
      data: {
        endpoint: "/api/jobs",
        method: "POST",
        statusCode: 201,
        userId: session.user.id,
      },
    });

    return NextResponse.json(
      { success: true, data: job },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating job:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
