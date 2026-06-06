import { NextResponse } from "next/server";
import { query, getClient } from "@/lib/db";
import { getAuthenticatedUser } from "@/lib/auth";

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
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
  const { id } = await params;
  const client = await getClient();

  try {
    await client.query("BEGIN");

    const screenshotRes = await client.query(
      "SELECT size, file_key FROM screenshots WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL FOR UPDATE",
      [id, userId]
    );

    if (screenshotRes.rowCount === 0) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { message: "Screenshot not found" },
        { status: 404 },
      );
    }

    const { size, file_key } = screenshotRes.rows[0];

    await client.query(
      "UPDATE screenshots SET deleted_at = NOW() WHERE id = $1 AND user_id = $2",
      [id, userId]
    );

    if (size) {
      await client.query(
        "UPDATE users SET storage_used = GREATEST(0, COALESCE(storage_used, 0) - $1) WHERE id = $2",
        [size, userId]
      );
    }

    await client.query("COMMIT");

    if (file_key) {
      const { UTApi } = await import("uploadthing/server");
      const utapi = new UTApi();
      await utapi.deleteFiles(file_key).catch((err) => {
        console.error("Failed to delete file from Uploadthing:", err);
      });
    }

    return NextResponse.json({ message: "Screenshot moved to trash" });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Error deleting screenshot: ", error);
    return NextResponse.json(
      { error: "Failed to delete screenshot" },
      { status: 500 },
    );
  } finally {
    client.release();
  }
}
