const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";

interface GroqMessage {
  role: "system" | "user" | "assistant";
  content:
    | string
    | Array<{
        type: "text" | "image_url";
        text?: string;
        image_url?: {
          url: string;
        };
      }>;
}

async function callGroqAPI(
  messages: GroqMessage[],
  options: { model: string; responseFormat?: "json_object" },
) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error("GROQ_API_KEY is not defined in environment variables");
  }

  const payload: {
    model: string;
    messages: GroqMessage[];
    temperature: number;
    response_format?: { type: "json_object" };
  } = {
    model: options.model,
    messages,
    temperature: 0.2,
  };

  if (options.responseFormat === "json_object") {
    payload.response_format = { type: "json_object" };
  }

  const response = await fetch(GROQ_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(20000),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error("Groq API Error Response:", response.status, errorText);
    throw new Error(`AI service returned status ${response.status}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{
      message?: {
        content?: string;
      };
    }>;
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("Groq API returned an empty completion response");
  }

  return content;
}

/**
 * Analyzes link metadata and suggests a polished title and tags.
 */
export async function analyzeLinkWithAI(metadata: {
  url: string;
  title?: string;
  description?: string;
  keywords?: string;
  bodyText?: string;
}) {
  const systemPrompt = `You are a professional metadata analyzer for a bookmarking app.
Your task is to take metadata extracted from a URL and suggest:
1. A clean, optimized Title (remove annoying branding prefixes/suffixes like "Home - ", " | Welcome", etc. Keep it under 100 characters).
2. Relevant tags (2 to 5 tags, lowercase, comma-separated list).

You MUST respond ONLY with a JSON object in this format:
{
  "title": "Polished Page Title",
  "tags": "tag1, tag2, tag3"
}`;

  const userPrompt = `URL: ${metadata.url}
HTML Extracted Title: ${metadata.title || "N/A"}
HTML Extracted Description: ${metadata.description || "N/A"}
HTML Extracted Keywords: ${metadata.keywords || "N/A"}
Sample page text context: ${metadata.bodyText || "N/A"}`;

  const messages: GroqMessage[] = [
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ];

  const responseContent = await callGroqAPI(messages, {
    model: "llama-3.3-70b-versatile",
    responseFormat: "json_object",
  });

  try {
    return JSON.parse(responseContent) as { title: string; tags: string };
  } catch {
    console.error("Failed to parse Groq response as JSON:", responseContent);
    throw new Error("Invalid response format from AI service");
  }
}

/**
 * Refines task title, generates subtasks checklist in description, and parses target scheduled date.
 */
export async function analyzeTaskWithAI(title: string, description?: string) {
  const todayStr = new Date().toISOString().split("T")[0];
  const systemPrompt = `You are a productivity and task management assistant.
Analyze the provided task title and description.
Your tasks:
1. Refine the title to make it clear, concise, and action-oriented.
2. Enhance the description by adding a neat Markdown bulleted checklist of steps or subtasks to complete it.
3. Infer the scheduled_date (if the user mentioned a relative date like "tomorrow", "next Monday", "by Friday", "Aug 12" relative to today: ${todayStr}). Format the date strictly as "YYYY-MM-DD" or return null if no date is specified.

You MUST respond ONLY with a JSON object in this format:
{
  "title": "Refined Task Title",
  "description": "Original description if any followed by dynamic checklist of subtasks",
  "scheduled_date": "YYYY-MM-DD" (or null)
}`;

  const userPrompt = `Today's Date: ${todayStr}
Task Title: ${title}
Task Description: ${description || "N/A"}`;

  const messages: GroqMessage[] = [
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ];

  const responseContent = await callGroqAPI(messages, {
    model: "llama-3.3-70b-versatile",
    responseFormat: "json_object",
  });

  try {
    const parsed = JSON.parse(responseContent) as {
      title?: unknown;
      description?: unknown;
      scheduled_date?: unknown;
    };
    const rawDate =
      typeof parsed.scheduled_date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(parsed.scheduled_date)
        ? parsed.scheduled_date
        : null;
    return {
      title: typeof parsed.title === "string" ? parsed.title.trim() : title,
      description:
        typeof parsed.description === "string"
          ? parsed.description.trim()
          : description || "",
      scheduled_date: rawDate,
    };
  } catch {
    console.error("Failed to parse Groq response as JSON:", responseContent);
    throw new Error("Invalid response format from AI service");
  }
}

/**
 * Analyzes a screenshot's visual content and suggests a relevant title and tags.
 */
export async function analyzeScreenshotWithAI(base64Image: string) {
  const systemPrompt = `You are an expert image analyzer.
Inspect this screenshot and generate:
1. An accurate, descriptive title (maximum 60 characters).
2. Relevant tags (2 to 5 tags, lowercase, comma-separated list) based on what the image contains (e.g. "ui", "code", "dashboard", "design", "invoice", "receipt", "chart").

You MUST respond ONLY with a JSON object in this format:
{
  "title": "Descriptive Screenshot Title",
  "tags": "tag1, tag2, tag3"
}`;

  const messages: GroqMessage[] = [
    {
      role: "user",
      content: [
        {
          type: "text",
          text: systemPrompt,
        },
        {
          type: "image_url",
          image_url: {
            url: base64Image,
          },
        },
      ],
    },
  ];

  const responseContent = await callGroqAPI(messages, {
    model: "meta-llama/llama-4-scout-17b-16e-instruct",
    responseFormat: "json_object",
  });

  try {
    return JSON.parse(responseContent) as { title: string; tags: string };
  } catch {
    console.error("Failed to parse Groq response as JSON:", responseContent);
    throw new Error("Invalid response format from AI service");
  }
}
