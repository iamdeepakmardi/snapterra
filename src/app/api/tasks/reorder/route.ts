import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";

export async function PATCH(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const { ids } = await request.json();
    if (!Array.isArray(ids)) {
      return NextResponse.json({ error: "Invalid task IDs" }, { status: 400 });
    }

    // Convert IDs to validated positive integers and deduplicate
    const taskIds = Array.from(
      new Set(
        ids
          .map((id) => Number(id))
          .filter((id) => Number.isSafeInteger(id) && id > 0),
      ),
    );

    if (taskIds.length === 0) {
      return NextResponse.json({ message: "No tasks to reorder" });
    }

    // Verify ownership of all non-deleted tasks
    const count = await prisma.tasks.count({
      where: {
        id: { in: taskIds },
        user_id: user.id,
        deleted_at: null,
      },
    });

    if (count !== taskIds.length) {
      return NextResponse.json({ error: "Unauthorized or invalid task IDs" }, { status: 403 });
    }

    // Transactionally update positions
    await prisma.$transaction(
      taskIds.map((id, index) =>
        prisma.tasks.update({
          where: { id },
          data: { position: index },
        }),
      ),
    );

    return NextResponse.json({ message: "Tasks reordered successfully" });
  } catch (error) {
    console.error("Error reordering tasks:", error);
    return NextResponse.json({ error: "Failed to reorder tasks" }, { status: 500 });
  }
}
