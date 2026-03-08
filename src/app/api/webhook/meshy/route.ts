import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { downloadFile } from "@/lib/meshy";
import { saveFile } from "@/lib/storage";
import { analyzeModel } from "@/lib/optimizer";

// Meshy webhook handler for task completion notifications
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { task_id, status, model_urls, thumbnail_url, error } = body;

    if (!task_id) {
      return NextResponse.json(
        { error: "Missing task_id" },
        { status: 400 }
      );
    }

    const job = await prisma.job.findFirst({
      where: { meshyTaskId: task_id },
    });

    if (!job) {
      console.warn(`No job found for Meshy task: ${task_id}`);
      return NextResponse.json({ success: true });
    }

    if (status === "SUCCEEDED" && model_urls?.glb) {
      // Download and save the model
      const modelBuffer = await downloadFile(model_urls.glb);
      const modelResult = await saveFile(
        modelBuffer,
        `${job.id}.glb`,
        "models"
      );

      const optimReport = analyzeModel(modelBuffer, `${job.id}.glb`);

      let thumbnailPublicUrl: string | null = null;
      if (thumbnail_url) {
        const thumbBuffer = await downloadFile(thumbnail_url);
        const thumbResult = await saveFile(
          thumbBuffer,
          `${job.id}.png`,
          "thumbnails"
        );
        thumbnailPublicUrl = thumbResult.publicUrl;
      }

      await prisma.job.update({
        where: { id: job.id },
        data: {
          status: "COMPLETED",
          modelUrl: modelResult.publicUrl,
          thumbnailUrl: thumbnailPublicUrl,
          modelFileSize: modelResult.fileSize,
          polyCount: optimReport.estimatedPolyCount,
          progress: 100,
          completedAt: new Date(),
        },
      });
    } else if (status === "FAILED") {
      await prisma.job.update({
        where: { id: job.id },
        data: {
          status: "FAILED",
          errorMessage: error || "Task failed on Meshy",
        },
      });
    }

    // Log webhook call
    await prisma.apiUsageLog.create({
      data: {
        endpoint: "/api/webhook/meshy",
        method: "POST",
        statusCode: 200,
        userId: job.userId,
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Webhook error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
