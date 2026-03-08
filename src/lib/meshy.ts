const MESHY_API_BASE = "https://api.meshy.ai/v2";

interface MeshyTaskResponse {
  id: string;
  status: "PENDING" | "IN_PROGRESS" | "SUCCEEDED" | "FAILED" | "EXPIRED";
  progress: number;
  model_urls?: {
    glb?: string;
    fbx?: string;
    obj?: string;
    usdz?: string;
  };
  thumbnail_url?: string;
  error?: string;
  task_error?: {
    message?: string;
  };
}

interface CreateTextTo3DParams {
  prompt: string;
  artStyle?: string;
  negativePrompt?: string;
}

interface CreateImageTo3DParams {
  imageUrl: string;
}

function getMeshyApiKey(): string {
  const key = process.env.MESHY_API_KEY;
  if (!key) {
    throw new Error("MESHY_API_KEY environment variable is not set");
  }
  return key;
}

function mapStyleToMeshy(style: string): string {
  const styleMap: Record<string, string> = {
    abstract: "voxel",
    futuristic: "realistic",
    realistic: "realistic",
    "low poly": "low-poly",
    "product render": "realistic",
  };
  return styleMap[style] || "realistic";
}

export async function createTextTo3DTask(
  params: CreateTextTo3DParams
): Promise<string> {
  const apiKey = getMeshyApiKey();
  const meshyStyle = mapStyleToMeshy(params.artStyle || "realistic");

  const response = await fetch(`${MESHY_API_BASE}/text-to-3d`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      mode: "preview",
      prompt: params.prompt,
      art_style: meshyStyle,
      negative_prompt: params.negativePrompt || "",
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(
      `Meshy API error (${response.status}): ${errorBody}`
    );
  }

  const data = await response.json();
  return data.result;
}

export async function createImageTo3DTask(
  params: CreateImageTo3DParams
): Promise<string> {
  const apiKey = getMeshyApiKey();

  const response = await fetch(`${MESHY_API_BASE}/image-to-3d`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      image_url: params.imageUrl,
      mode: "preview",
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(
      `Meshy API error (${response.status}): ${errorBody}`
    );
  }

  const data = await response.json();
  return data.result;
}

export async function getTaskStatus(
  taskId: string
): Promise<MeshyTaskResponse> {
  const apiKey = getMeshyApiKey();

  const response = await fetch(`${MESHY_API_BASE}/text-to-3d/${taskId}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
  });

  if (!response.ok) {
    // Try image-to-3d endpoint if text-to-3d fails
    const imgResponse = await fetch(
      `${MESHY_API_BASE}/image-to-3d/${taskId}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
      }
    );

    if (!imgResponse.ok) {
      const errorBody = await imgResponse.text();
      throw new Error(
        `Meshy API error (${imgResponse.status}): ${errorBody}`
      );
    }

    return imgResponse.json();
  }

  return response.json();
}

export async function downloadFile(url: string): Promise<Buffer> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to download file from ${url}: ${response.status}`);
  }
  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

export type { MeshyTaskResponse, CreateTextTo3DParams, CreateImageTo3DParams };
