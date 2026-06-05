import { NextResponse } from "next/server";
import { query } from "@/lib/db";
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
    const result = await Promise.all([
      query(
        "SELECT status, COUNT(*) as count FROM tasks WHERE user_id = $1 AND deleted_at IS NULL GROUP BY status",
        [userId],
      ),
      query(
        "SELECT COUNT(*) as count FROM links WHERE user_id = $1 AND deleted_at IS NULL",
        [userId],
      ),
      query(
        "SELECT COUNT(*) as count FROM screenshots WHERE user_id = $1 AND deleted_at IS NULL",
        [userId],
      ),
      query(
        "SELECT 'link' as type, title, created_at, url as description FROM links WHERE user_id = $1 AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 3",
        [userId],
      ),
      query(
        "SELECT 'screenshot' as type, title, created_at, filename as description FROM screenshots WHERE user_id = $1 AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 3",
        [userId],
      ),
    ]);

    const taskResult = result[0];
    const linkResult = result[1];
    const screenshotResult = result[2];
    const recentLinks = result[3];
    const recentScreenshots = result[4];

    const activity = [
      ...(recentLinks.rows as RecentActivity[]),
      ...(recentScreenshots.rows as RecentActivity[]),
    ]
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      )
      .slice(0, 5);

    return NextResponse.json({
      tasks: taskResult.rows.map((row) => ({
        status: row.status,
        count: parseInt(row.count || "0"),
      })),
      linksCount: parseInt(linkResult.rows[0]?.count || "0"),
      screenshotsCount: parseInt(screenshotResult.rows[0]?.count || "0"),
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
