import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { isValidDateString, parseNonNegativeInt } from "@/lib/validation";

const taskCreateSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  scheduled_date: z
    .string()
    .refine(isValidDateString, { message: "Invalid scheduled date" })
    .nullable()
    .optional(),
});

export async function GET(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const column = searchParams.get("column");
  const cursor = searchParams.get("cursor");
  const dateStr = searchParams.get("date");

  const userId = user.id;
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  try {
    if (column === "backlog") {
      const take = 50;
      const skip = cursor ? parseNonNegativeInt(cursor) : 0;
      if (skip === null) {
        return NextResponse.json({ error: "Invalid cursor" }, { status: 400 });
      }

      const tasks = await prisma.tasks.findMany({
        where: {
          user_id: userId,
          deleted_at: null,
          status: { not: "done" },
          OR: [{ scheduled_date: null }, { scheduled_date: { gt: today } }],
        },
        orderBy: [
          { position: "asc" },
          {
            scheduled_date: {
              sort: "asc",
              nulls: "first",
            } as Prisma.SortOrderInput,
          },
        ],
        take,
        skip,
      });

      return NextResponse.json({
        tasks,
        nextCursor: tasks.length === take ? skip + take : null,
      });
    }

    if (column === "today") {
      const tasks = await prisma.tasks.findMany({
        where: {
          user_id: userId,
          deleted_at: null,
          status: { not: "done" },
          scheduled_date: { lte: today },
        },
        orderBy: [{ position: "asc" }, { scheduled_date: "asc" }],
      });

      return NextResponse.json(tasks);
    }

    if (column === "done") {
      if (dateStr && !isValidDateString(dateStr)) {
        return NextResponse.json({ error: "Invalid date format" }, { status: 400 });
      }
      const targetDate = dateStr ? new Date(dateStr) : new Date();
      targetDate.setUTCHours(0, 0, 0, 0);
      const nextDay = new Date(targetDate);
      nextDay.setUTCDate(targetDate.getUTCDate() + 1);

      const tasks = await prisma.tasks.findMany({
        where: {
          user_id: userId,
          deleted_at: null,
          status: "done",
          completed_at: {
            gte: targetDate,
            lt: nextDay,
          },
        },
        orderBy: { completed_at: "desc" },
      });

      return NextResponse.json(tasks);
    }

    return NextResponse.json({ error: "Invalid column" }, { status: 400 });
  } catch (error) {
    console.error("Error fetching tasks:", error);
    return NextResponse.json({ error: "Failed to fetch tasks" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const validatedData = taskCreateSchema.parse(body);

    const task = await prisma.tasks.create({
      data: {
        user_id: user.id,
        title: validatedData.title,
        description: validatedData.description || "",
        scheduled_date: validatedData.scheduled_date
          ? new Date(validatedData.scheduled_date)
          : null,
        status: "todo",
        position: 0,
      },
    });

    return NextResponse.json(task, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0].message }, { status: 400 });
    }
    console.error("Error creating task:", error);
    return NextResponse.json({ error: "Failed to create task" }, { status: 500 });
  }
}
