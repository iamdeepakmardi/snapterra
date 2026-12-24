import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { isValidDateString, parsePositiveInt } from "@/lib/validation";

const TASK_STATUSES = ["todo", "in-progress", "done"] as const;

const taskUpdateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).optional(),
  status: z.enum(TASK_STATUSES).optional(),
  scheduled_date: z
    .string()
    .refine(isValidDateString, { message: "Invalid scheduled date" })
    .nullable()
    .optional(),
  completed_at: z
    .string()
    .refine(isValidDateString, { message: "Invalid completed_at date" })
    .nullable()
    .optional(),
  position: z.number().int().min(0).optional(),
});

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const taskId = parsePositiveInt(id);
  if (!taskId) {
    return NextResponse.json({ error: "Invalid task ID" }, { status: 400 });
  }

  try {
    const body = await request.json();
    const validatedData = taskUpdateSchema.parse(body);

    const currentTask = await prisma.tasks.findUnique({
      where: { id: taskId },
    });

    if (
      !currentTask ||
      currentTask.user_id !== user.id ||
      currentTask.deleted_at !== null
    ) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    const updateData: Prisma.tasksUpdateInput = {
      title: validatedData.title,
      description: validatedData.description,
      status: validatedData.status,
      position: validatedData.position,
    };

    if (validatedData.scheduled_date !== undefined) {
      updateData.scheduled_date = validatedData.scheduled_date
        ? new Date(validatedData.scheduled_date)
        : null;
    }

    if (validatedData.completed_at !== undefined) {
      updateData.completed_at = validatedData.completed_at
        ? new Date(validatedData.completed_at)
        : null;
    }

    // Auto-set/clear completed_at based on status
    if (
      validatedData.status === "done" &&
      !currentTask.completed_at &&
      !validatedData.completed_at
    ) {
      updateData.completed_at = new Date();
    } else if (validatedData.status && validatedData.status !== "done") {
      updateData.completed_at = null;
    }

    const updatedTask = await prisma.tasks.update({
      where: { id: taskId },
      data: updateData,
    });

    return NextResponse.json(updatedTask);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0].message }, { status: 400 });
    }
    console.error("Error updating task:", error);
    return NextResponse.json({ error: "Failed to update task" }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const taskId = parsePositiveInt(id);
  if (!taskId) {
    return NextResponse.json({ error: "Invalid task ID" }, { status: 400 });
  }

  try {
    const task = await prisma.tasks.findUnique({
      where: { id: taskId },
    });

    if (!task || task.user_id !== user.id || task.deleted_at !== null) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    await prisma.tasks.update({
      where: { id: taskId },
      data: { deleted_at: new Date() },
    });

    return NextResponse.json({ message: "Task moved to trash" });
  } catch (error) {
    console.error("Error deleting task:", error);
    return NextResponse.json({ error: "Failed to delete task" }, { status: 500 });
  }
}
