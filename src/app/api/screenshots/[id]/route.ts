import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import { parsePositiveInt } from "@/lib/validation";

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  if (!user.is_pro) {
    return NextResponse.json({ message: "Subscription required" }, { status: 403 });
  }

  const userId = user.id;
  const { id } = await params;
  const screenshotId = parsePositiveInt(id);
  if (!screenshotId) {
    return NextResponse.json({ error: "Invalid screenshot ID" }, { status: 400 });
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const screenshot = await tx.screenshots.findFirst({
        where: {
          id: screenshotId,
          user_id: userId,
          deleted_at: null,
        },
        select: {
          id: true,
          size: true,
          file_key: true,
        },
      });

      if (!screenshot) {
        return null;
      }

      const deleted = await tx.screenshots.updateMany({
        where: { id: screenshot.id, user_id: userId, deleted_at: null },
        data: { deleted_at: new Date() },
      });

      if (deleted.count === 0) {
        return null;
      }

      if (screenshot.size && screenshot.size > BigInt(0)) {
        await tx.$executeRaw`
          UPDATE users
          SET storage_used = GREATEST(0, COALESCE(storage_used, 0) - ${screenshot.size})
          WHERE id = ${userId}
        `;
      }

      return screenshot;
    });

    if (!result) {
      return NextResponse.json({ message: "Screenshot not found" }, { status: 404 });
    }

    if (result.file_key) {
      const { UTApi } = await import("uploadthing/server");
      const utapi = new UTApi();
      await utapi.deleteFiles(result.file_key).catch((err) => {
        console.error("Failed to delete file from Uploadthing:", err);
      });
    }

    return NextResponse.json({ message: "Screenshot moved to trash" });
  } catch (error) {
    console.error("Error deleting screenshot: ", error);
    return NextResponse.json({ error: "Failed to delete screenshot" }, { status: 500 });
  }
}
