import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { getUserIdFromRequest } from "@/lib/auth";
import { parsePositiveInt } from "@/lib/validation";

const statusSchema = z.object({
  status: z.enum(["todo", "in-progress", "done"]),
});

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await getUserIdFromRequest();
  if (!userId) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const taskId = parsePositiveInt(id);
  if (!taskId) {
    return NextResponse.json({ error: "Invalid task ID" }, { status: 400 });
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = statusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid task status" }, { status: 400 });
    }
    const { status } = parsed.data;

    const task = await prisma.tasks.findFirst({
      where: {
        id: taskId,
        user_id: userId,
        deleted_at: null,
      },
    });

    if (!task) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    const updatedTask = await prisma.tasks.update({
      where: { id: task.id },
      data: {
        status,
        completed_at: status === "done" ? task.completed_at ?? new Date() : null,
      },
    });

    return NextResponse.json(updatedTask);
  } catch (error) {
    console.error("Error updating task status:", error);
    return NextResponse.json({ error: "Failed to update task status" }, { status: 500 });
  }
}
