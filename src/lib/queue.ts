import { prisma } from "./prisma";
import {
  getTaskStatus,
  downloadFile,
  createTextTo3DTask,
  createImageTo3DTask,
} from "./meshy";
import { saveFile } from "./storage";
import { analyzeModel } from "./optimizer";

const POLL_INTERVAL_MS = 10000; // 10 seconds
const MAX_RETRIES = 3;

export async function processJob(jobId: string): Promise<void> {
  const job = await prisma.job.findUnique({ where: { id: jobId } });
  if (!job) {
    console.error(`Job ${jobId} not found`);
    return;
  }

  try {
    await prisma.job.update({
      where: { id: jobId },
      data: { status: "PROCESSING" },
    });

    // Create Meshy task if not already created
    let meshyTaskId = job.meshyTaskId;
    if (!meshyTaskId) {
      if (job.type === "IMAGE_TO_3D" && job.imageUrl) {
        meshyTaskId = await createImageTo3DTask({ imageUrl: job.imageUrl });
      } else {
        meshyTaskId = await createTextTo3DTask({
          prompt: job.prompt,
          artStyle: job.style,
        });
      }

      await prisma.job.update({
        where: { id: jobId },
        data: { meshyTaskId },
      });
    }

    // Poll for completion
    let completed = false;
    while (!completed) {
      await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));

      const taskStatus = await getTaskStatus(meshyTaskId);

      await prisma.job.update({
        where: { id: jobId },
        data: { progress: taskStatus.progress },
      });

      if (taskStatus.status === "SUCCEEDED") {
        completed = true;

        // Download and save model
        const glbUrl = taskStatus.model_urls?.glb;
        if (!glbUrl) {
          throw new Error("No GLB model URL in completed task");
        }

        const modelBuffer = await downloadFile(glbUrl);
        const modelResult = await saveFile(
          modelBuffer,
          `${jobId}.glb`,
          "models"
        );

        // Run optimization checks
        const optimReport = analyzeModel(modelBuffer, `${jobId}.glb`);

        // Download and save thumbnail
        let thumbnailUrl: string | null = null;
        if (taskStatus.thumbnail_url) {
          const thumbBuffer = await downloadFile(taskStatus.thumbnail_url);
          const thumbResult = await saveFile(
            thumbBuffer,
            `${jobId}.png`,
            "thumbnails"
          );
          thumbnailUrl = thumbResult.publicUrl;
        }

        await prisma.job.update({
          where: { id: jobId },
          data: {
            status: "COMPLETED",
            modelUrl: modelResult.publicUrl,
            thumbnailUrl,
            modelFileSize: modelResult.fileSize,
            polyCount: optimReport.estimatedPolyCount,
            progress: 100,
            completedAt: new Date(),
          },
        });

        console.log(`Job ${jobId} completed successfully`);
      } else if (
        taskStatus.status === "FAILED" ||
        taskStatus.status === "EXPIRED"
      ) {
        const errorMsg =
          taskStatus.task_error?.message ||
          taskStatus.error ||
          "Task failed on Meshy";
        throw new Error(errorMsg);
      }
    }
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    console.error(`Job ${jobId} failed:`, errorMessage);

    const currentJob = await prisma.job.findUnique({ where: { id: jobId } });
    const retryCount = (currentJob?.retryCount || 0) + 1;

    if (retryCount < MAX_RETRIES) {
      // Schedule retry
      await prisma.job.update({
        where: { id: jobId },
        data: {
          status: "PENDING",
          retryCount,
          errorMessage: `Retry ${retryCount}/${MAX_RETRIES}: ${errorMessage}`,
        },
      });
      console.log(`Job ${jobId} scheduled for retry (${retryCount}/${MAX_RETRIES})`);
    } else {
      await prisma.job.update({
        where: { id: jobId },
        data: {
          status: "FAILED",
          retryCount,
          errorMessage,
        },
      });
    }
  }
}

export async function processPendingJobs(): Promise<void> {
  const pendingJobs = await prisma.job.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: "asc" },
    take: 5,
  });

  for (const job of pendingJobs) {
    // Process each job (in production, these would run concurrently with limits)
    processJob(job.id).catch((err) =>
      console.error(`Error processing job ${job.id}:`, err)
    );
  }
}
