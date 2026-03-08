import { Telegraf, Context } from "telegraf";
import { prisma } from "../lib/prisma";
import { STYLES } from "../types";

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;

if (!BOT_TOKEN) {
  console.error("TELEGRAM_BOT_TOKEN is not set");
  process.exit(1);
}

const bot = new Telegraf(BOT_TOKEN);

// Helper: find or create user by Telegram ID
async function getOrCreateUser(ctx: Context) {
  const telegramId = ctx.from?.id?.toString();
  const telegramName =
    ctx.from?.username || ctx.from?.first_name || "Unknown";

  if (!telegramId) throw new Error("No Telegram user ID");

  let user = await prisma.user.findUnique({
    where: { telegramId },
  });

  if (!user) {
    user = await prisma.user.create({
      data: {
        telegramId,
        telegramName,
        name: ctx.from?.first_name || telegramName,
      },
    });
  }

  return user;
}

// /start - Welcome message
bot.start(async (ctx) => {
  try {
    await getOrCreateUser(ctx);
    await ctx.reply(
      `Welcome to 3D Asset Generator! 🎨\n\n` +
        `I can generate website-ready 3D models from your text descriptions.\n\n` +
        `Commands:\n` +
        `/create <prompt> - Generate a 3D model\n` +
        `/status <job_id> - Check job status\n` +
        `/myjobs - View your recent jobs\n` +
        `/help - Show help\n\n` +
        `Try: /create A futuristic robot head with glowing eyes`
    );
  } catch (error) {
    console.error("Error in /start:", error);
    await ctx.reply("Something went wrong. Please try again.");
  }
});

// /help - Show help
bot.help(async (ctx) => {
  const stylesList = STYLES.map((s) => `  • ${s.label}`).join("\n");
  await ctx.reply(
    `🎨 3D Asset Generator Help\n\n` +
      `Commands:\n` +
      `/create <prompt> - Generate a 3D model\n` +
      `/create [style] <prompt> - Generate with specific style\n` +
      `/status <job_id> - Check job status\n` +
      `/myjobs - View your recent jobs\n\n` +
      `Available styles:\n${stylesList}\n\n` +
      `Examples:\n` +
      `/create A chrome spacecraft\n` +
      `/create [low poly] A medieval castle\n` +
      `/create [futuristic] A cyberpunk helmet\n\n` +
      `You can also send an image to generate a 3D model from it!`
  );
});

// /create - Create a new 3D generation job
bot.command("create", async (ctx) => {
  try {
    const user = await getOrCreateUser(ctx);
    const input = ctx.message.text.replace(/^\/create\s*/i, "").trim();

    if (!input) {
      await ctx.reply(
        "Please provide a description for your 3D model.\n\n" +
          "Example: /create A futuristic robot head with glowing eyes\n" +
          "With style: /create [low poly] A medieval castle"
      );
      return;
    }

    // Check quota
    if (user.quotaUsed >= user.quotaLimit) {
      await ctx.reply(
        "You've reached your monthly quota. Please wait for the reset or contact the admin."
      );
      return;
    }

    // Parse style from input like [style] prompt
    let style = "realistic";
    let prompt = input;

    const styleMatch = input.match(/^\[([^\]]+)\]\s*(.*)/);
    if (styleMatch) {
      const requestedStyle = styleMatch[1].toLowerCase().trim();
      const validStyle = STYLES.find(
        (s) => s.value === requestedStyle || s.label.toLowerCase() === requestedStyle
      );
      if (validStyle) {
        style = validStyle.value;
        prompt = styleMatch[2];
      }
    }

    if (!prompt.trim()) {
      await ctx.reply("Please provide a description after the style tag.");
      return;
    }

    const job = await prisma.job.create({
      data: {
        userId: user.id,
        type: "TEXT_TO_3D",
        prompt: prompt.trim(),
        style,
      },
    });

    await prisma.user.update({
      where: { id: user.id },
      data: { quotaUsed: { increment: 1 } },
    });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    await ctx.reply(
      `🚀 Job created!\n\n` +
        `Job ID: ${job.id}\n` +
        `Prompt: ${prompt.trim()}\n` +
        `Style: ${style}\n` +
        `Status: PENDING\n\n` +
        `I'll notify you when it's ready. You can also check:\n` +
        `/status ${job.id}\n\n` +
        `View on web: ${appUrl}/dashboard/jobs/${job.id}`
    );
  } catch (error) {
    console.error("Error in /create:", error);
    await ctx.reply("Failed to create job. Please try again.");
  }
});

// /status - Check job status
bot.command("status", async (ctx) => {
  try {
    const user = await getOrCreateUser(ctx);
    const jobId = ctx.message.text.replace(/^\/status\s*/i, "").trim();

    if (!jobId) {
      await ctx.reply("Please provide a job ID.\nUsage: /status <job_id>");
      return;
    }

    const job = await prisma.job.findUnique({ where: { id: jobId } });

    if (!job || job.userId !== user.id) {
      await ctx.reply("Job not found. Check the ID and try again.");
      return;
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    let statusMsg =
      `📊 Job Status\n\n` +
      `ID: ${job.id}\n` +
      `Prompt: ${job.prompt}\n` +
      `Style: ${job.style}\n` +
      `Status: ${job.status}\n` +
      `Progress: ${job.progress}%\n`;

    if (job.status === "COMPLETED" && job.modelUrl) {
      statusMsg +=
        `\n✅ Your model is ready!\n\n` +
        `📥 Download: ${job.modelUrl}\n` +
        `🌐 Preview: ${appUrl}/dashboard/jobs/${job.id}\n\n` +
        `File size: ${job.modelFileSize ? (job.modelFileSize / 1024 / 1024).toFixed(2) + " MB" : "N/A"}\n` +
        `Est. polygons: ${job.polyCount ? job.polyCount.toLocaleString() : "N/A"}`;
    } else if (job.status === "FAILED") {
      statusMsg += `\n❌ Error: ${job.errorMessage || "Unknown error"}`;
      if (job.retryCount < job.maxRetries) {
        statusMsg += `\nRetries: ${job.retryCount}/${job.maxRetries}`;
      }
    }

    await ctx.reply(statusMsg);

    // Send thumbnail if available
    if (job.thumbnailUrl && job.status === "COMPLETED") {
      try {
        await ctx.replyWithPhoto(job.thumbnailUrl);
      } catch {
        // Thumbnail may not be accessible
      }
    }
  } catch (error) {
    console.error("Error in /status:", error);
    await ctx.reply("Failed to fetch job status. Please try again.");
  }
});

// /myjobs - List recent jobs
bot.command("myjobs", async (ctx) => {
  try {
    const user = await getOrCreateUser(ctx);

    const jobs = await prisma.job.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 10,
    });

    if (jobs.length === 0) {
      await ctx.reply(
        "You don't have any jobs yet.\nUse /create to generate your first 3D model!"
      );
      return;
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const statusEmoji: Record<string, string> = {
      PENDING: "⏳",
      PROCESSING: "🔄",
      COMPLETED: "✅",
      FAILED: "❌",
      CANCELLED: "🚫",
    };

    let msg = `📋 Your Recent Jobs (${jobs.length})\n\n`;
    for (const job of jobs) {
      const emoji = statusEmoji[job.status] || "❓";
      msg += `${emoji} ${job.prompt.slice(0, 40)}${job.prompt.length > 40 ? "..." : ""}\n`;
      msg += `   ID: ${job.id}\n`;
      msg += `   Status: ${job.status} | Style: ${job.style}\n\n`;
    }

    msg += `\nView all on web: ${appUrl}/dashboard`;

    await ctx.reply(msg);
  } catch (error) {
    console.error("Error in /myjobs:", error);
    await ctx.reply("Failed to fetch jobs. Please try again.");
  }
});

// Handle photo messages - Image to 3D
bot.on("photo", async (ctx) => {
  try {
    const user = await getOrCreateUser(ctx);

    if (user.quotaUsed >= user.quotaLimit) {
      await ctx.reply("You've reached your monthly quota.");
      return;
    }

    // Get the largest photo
    const photos = ctx.message.photo;
    const photo = photos[photos.length - 1];
    const file = await ctx.telegram.getFile(photo.file_id);
    const fileUrl = `https://api.telegram.org/file/bot${BOT_TOKEN}/${file.file_path}`;

    const caption = ctx.message.caption || "3D model from image";

    const job = await prisma.job.create({
      data: {
        userId: user.id,
        type: "IMAGE_TO_3D",
        prompt: caption,
        imageUrl: fileUrl,
        style: "realistic",
      },
    });

    await prisma.user.update({
      where: { id: user.id },
      data: { quotaUsed: { increment: 1 } },
    });

    await ctx.reply(
      `🖼️ Image received! Creating 3D model...\n\n` +
        `Job ID: ${job.id}\n` +
        `Status: PENDING\n\n` +
        `Check progress: /status ${job.id}`
    );
  } catch (error) {
    console.error("Error handling photo:", error);
    await ctx.reply("Failed to process image. Please try again.");
  }
});

// Handle text messages that aren't commands
bot.on("text", async (ctx) => {
  if (ctx.message.text.startsWith("/")) return;

  await ctx.reply(
    "To generate a 3D model, use the /create command followed by your description.\n\n" +
      "Example: /create A futuristic robot head\n\n" +
      "Type /help for more info."
  );
});

// Error handling
bot.catch((err, ctx) => {
  console.error(`Bot error for ${ctx.updateType}:`, err);
});

// Start bot
async function startBot() {
  console.log("Starting Telegram bot...");

  if (process.env.TELEGRAM_WEBHOOK_URL) {
    // Webhook mode
    const webhookUrl = process.env.TELEGRAM_WEBHOOK_URL;
    await bot.telegram.setWebhook(webhookUrl);
    console.log(`Webhook set to: ${webhookUrl}`);
  } else {
    // Long polling mode
    await bot.launch();
    console.log("Bot started in polling mode");
  }
}

// Graceful shutdown
process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));

startBot().catch(console.error);

export { bot };
