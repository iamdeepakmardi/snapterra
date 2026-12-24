import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { analyzeLinkWithAI } from "@/lib/groq";
import { z } from "zod";

const requestSchema = z.object({
  url: z
    .string()
    .url({ message: "Invalid URL format" })
    .refine(
      (value) => {
        try {
          const parsed = new URL(value);
          return parsed.protocol === "http:" || parsed.protocol === "https:";
        } catch {
          return false;
        }
      },
      { message: "Only HTTP and HTTPS URLs are allowed" },
    ),
});

function isSafeExternalUrl(urlString: string): boolean {
  try {
    const parsed = new URL(urlString);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return false;
    }
    const hostname = parsed.hostname.toLowerCase();
    if (
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname === "::1" ||
      hostname === "0.0.0.0" ||
      hostname.endsWith(".local") ||
      hostname.endsWith(".internal") ||
      /^10\./.test(hostname) ||
      /^192\.168\./.test(hostname) ||
      /^169\.254\./.test(hostname) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(hostname)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function extractMetadata(html: string) {
  let title = "";
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (titleMatch && titleMatch[1]) {
    title = titleMatch[1].trim();
  }

  const getMetaTag = (nameOrProperty: string) => {
    const regex = new RegExp(
      `<meta[^>]+(?:name|property)=["']${nameOrProperty}["'][^>]+content=["']([^"']+)["']`,
      "i",
    );
    const match = html.match(regex);
    if (match && match[1]) return match[1];

    const reverseRegex = new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]+(?:name|property)=["']${nameOrProperty}["']`,
      "i",
    );
    const reverseMatch = html.match(reverseRegex);
    if (reverseMatch && reverseMatch[1]) return reverseMatch[1];
    return null;
  };

  const ogTitle = getMetaTag("og:title");
  const twitterTitle = getMetaTag("twitter:title");
  const description =
    getMetaTag("description") ||
    getMetaTag("og:description") ||
    getMetaTag("twitter:description") ||
    "";
  const keywords = getMetaTag("keywords") || "";

  const finalTitle = title || ogTitle || twitterTitle || "";

  const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  let bodyText = "";
  if (bodyMatch && bodyMatch[1]) {
    bodyText = bodyMatch[1]
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 1000);
  }

  return {
    title: finalTitle,
    description,
    keywords,
    bodyText,
  };
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const validated = requestSchema.parse(body);
    const { url } = validated;

    // Fetch url with a timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000); // 6 second timeout

    let html = "";
    if (isSafeExternalUrl(url)) {
      try {
        const response = await fetch(url, {
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          },
          signal: controller.signal,
        });

        if (response.ok) {
          html = await response.text();
        }
      } catch (fetchErr) {
        console.warn(`Failed to fetch URL ${url} directly:`, fetchErr);
      } finally {
        clearTimeout(timeoutId);
      }
    } else {
      clearTimeout(timeoutId);
    }

    const metadata = html
      ? extractMetadata(html)
      : { title: "", description: "", keywords: "", bodyText: "" };

    // Pass whatever metadata we found (even if empty) to Groq so it can suggest based on URL
    const result = await analyzeLinkWithAI({
      url,
      ...metadata,
    });

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0].message }, { status: 400 });
    }

    console.error("Error analyzing link: ", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to analyze link" }, { status: 500 });
  }
}
