import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { analyzeTaskWithAI } from "@/lib/groq";
import { z } from "zod";

const requestSchema = z.object({
  title: z.string().min(1, "Task title is required").max(200),
  description: z.string().max(2000).optional(),
});

export async function POST(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const validated = requestSchema.parse(body);
    const { title, description } = validated;

    const result = await analyzeTaskWithAI(title, description);

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.issues[0].message },
        { status: 400 },
      );
    }

    console.error("Error analyzing task: ", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to analyze task",
      },
      { status: 500 },
    );
  }
}
