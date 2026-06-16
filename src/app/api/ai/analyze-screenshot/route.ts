import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { analyzeScreenshotWithAI } from "@/lib/groq";
import { z } from "zod";

const requestSchema = z.object({
  image: z.string().min(1, "Base64 image data is required"),
});

export async function POST(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  if (!user.is_pro) {
    return NextResponse.json(
      { message: "Subscription required" },
      { status: 403 },
    );
  }

  try {
    const body = await request.json();
    const validated = requestSchema.parse(body);
    const { image } = validated;

    // Check if the image string starts with correct base64 prefix
    if (!image.startsWith("data:image/")) {
      return NextResponse.json(
        { error: "Invalid image format. Must be a base64 Data URL." },
        { status: 400 },
      );
    }

    const result = await analyzeScreenshotWithAI(image);

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.issues[0].message },
        { status: 400 },
      );
    }

    console.error("Error analyzing screenshot: ", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to analyze screenshot",
      },
      { status: 500 },
    );
  }
}
