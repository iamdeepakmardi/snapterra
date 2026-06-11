import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getAuthenticatedUser } from "@/lib/auth";

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string; tagName: string }> },
) {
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

  const { id, tagName } = await params;

  try {
    // Verify screenshot ownership
    const screenshotRes = await query(
      "SELECT id FROM screenshots WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL",
      [id, userId],
    );
    if (screenshotRes.rowCount === 0) {
      return NextResponse.json(
        { error: "Screenshot not found or unauthorized" },
        { status: 404 },
      );
    }

    const tagRes = await query("SELECT id FROM tags WHERE name = $1", [
      tagName,
    ]);
    if (tagRes.rowCount === 0) {
      return NextResponse.json({ error: "Tag not found" }, { status: 404 });
    }
    const tagId = tagRes.rows[0].id;

    await query(
      "DELETE FROM screenshot_tags WHERE screenshot_id = $1 AND tag_id = $2",
      [id, tagId],
    );

    return NextResponse.json({ message: "Tag removed from screenshot" });
  } catch (error) {
    console.error("Error removing tag: ", error);
    return NextResponse.json(
      { error: "Failed to remove tag" },
      { status: 500 },
    );
  }
}
