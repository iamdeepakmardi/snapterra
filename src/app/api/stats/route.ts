import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";

interface RecentActivity {
  type: "link" | "screenshot";
  title: string;
  created_at: string;
  description: string;
}

export async function GET() {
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

  const userId = user.id;

  try {
    const [
      taskCounts,
      linksCount,
      screenshotsCount,
      recentLinks,
      recentScreenshots,
    ] = await Promise.all([
      prisma.tasks.groupBy({
        by: ["status"],
        where: {
          user_id: userId,
          deleted_at: null,
        },
        _count: {
          _all: true,
        },
      }),
      prisma.links.count({
        where: {
          user_id: userId,
          deleted_at: null,
        },
      }),
      prisma.screenshots.count({
        where: {
          user_id: userId,
          deleted_at: null,
        },
      }),
      prisma.links.findMany({
        where: {
          user_id: userId,
          deleted_at: null,
        },
        select: {
          title: true,
          created_at: true,
          url: true,
        },
        orderBy: {
          created_at: "desc",
        },
        take: 3,
      }),
      prisma.screenshots.findMany({
        where: {
          user_id: userId,
          deleted_at: null,
        },
        select: {
          title: true,
          created_at: true,
          filename: true,
        },
        orderBy: {
          created_at: "desc",
        },
        take: 3,
      }),
    ]);

    const formattedTasks = taskCounts.map((row) => ({
      status: row.status || "todo",
      count: row._count._all,
    }));

    const activity: RecentActivity[] = [
      ...recentLinks.map((l) => ({
        type: "link" as const,
        title: l.title || "",
        created_at: l.created_at ? l.created_at.toISOString() : "",
        description: l.url,
      })),
      ...recentScreenshots.map((s) => ({
        type: "screenshot" as const,
        title: s.title || "",
        created_at: s.created_at ? s.created_at.toISOString() : "",
        description: s.filename || "",
      })),
    ]
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      )
      .slice(0, 5);

    return NextResponse.json({
      tasks: formattedTasks,
      linksCount,
      screenshotsCount,
      activity,
    });
  } catch (error) {
    console.error("Stats Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch dashboard stats" },
      { status: 500 },
    );
  }
}
