import { prisma } from "../lib/prisma";
import { processJob } from "../lib/queue";

const WORKER_INTERVAL_MS = 5000; // Check for new jobs every 5 seconds
const MAX_CONCURRENT_JOBS = 3;

let activeJobs = 0;

async function pollForJobs() {
  try {
    if (activeJobs >= MAX_CONCURRENT_JOBS) {
      return;
    }

    const availableSlots = MAX_CONCURRENT_JOBS - activeJobs;

    const pendingJobs = await prisma.job.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "asc" },
      take: availableSlots,
    });

    for (const job of pendingJobs) {
      activeJobs++;
      console.log(
        `[Worker] Processing job ${job.id} (${activeJobs}/${MAX_CONCURRENT_JOBS} active)`
      );

      processJob(job.id)
        .catch((err) => {
          console.error(`[Worker] Error processing job ${job.id}:`, err);
        })
        .finally(() => {
          activeJobs--;
          console.log(
            `[Worker] Job ${job.id} finished (${activeJobs}/${MAX_CONCURRENT_JOBS} active)`
          );
        });
    }

    if (pendingJobs.length > 0) {
      console.log(
        `[Worker] Started ${pendingJobs.length} job(s). Active: ${activeJobs}/${MAX_CONCURRENT_JOBS}`
      );
    }
  } catch (error) {
    console.error("[Worker] Error polling for jobs:", error);
  }
}

async function checkStaleJobs() {
  try {
    // Find jobs that have been processing for more than 30 minutes
    const staleThreshold = new Date(Date.now() - 30 * 60 * 1000);

    const staleJobs = await prisma.job.findMany({
      where: {
        status: "PROCESSING",
        updatedAt: { lt: staleThreshold },
      },
    });

    for (const job of staleJobs) {
      console.log(`[Worker] Resetting stale job ${job.id}`);

      if (job.retryCount < job.maxRetries) {
        await prisma.job.update({
          where: { id: job.id },
          data: {
            status: "PENDING",
            retryCount: { increment: 1 },
            errorMessage: "Job timed out, retrying...",
          },
        });
      } else {
        await prisma.job.update({
          where: { id: job.id },
          data: {
            status: "FAILED",
            errorMessage: "Job timed out after maximum retries",
          },
        });
      }
    }
  } catch (error) {
    console.error("[Worker] Error checking stale jobs:", error);
  }
}

async function startWorker() {
  console.log("[Worker] Starting job processing worker...");
  console.log(
    `[Worker] Poll interval: ${WORKER_INTERVAL_MS}ms, Max concurrent: ${MAX_CONCURRENT_JOBS}`
  );

  // Poll for new jobs
  setInterval(pollForJobs, WORKER_INTERVAL_MS);

  // Check for stale jobs every 5 minutes
  setInterval(checkStaleJobs, 5 * 60 * 1000);

  // Initial poll
  await pollForJobs();

  console.log("[Worker] Worker is running. Press Ctrl+C to stop.");
}

// Graceful shutdown
process.on("SIGINT", async () => {
  console.log("[Worker] Shutting down...");
  await prisma.$disconnect();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  console.log("[Worker] Shutting down...");
  await prisma.$disconnect();
  process.exit(0);
});

startWorker().catch(console.error);
