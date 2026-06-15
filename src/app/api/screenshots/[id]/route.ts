import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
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

  try {
    const result = await prisma.$transaction(async (tx) => {
      const screenshot = await tx.screenshots.findFirst({
        where: {
          id: parseInt(id),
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

      await tx.screenshots.update({
        where: { id: screenshot.id },
        data: { deleted_at: new Date() },
      });

      if (screenshot.size && screenshot.size > BigInt(0)) {
        const userRec = await tx.users.findUnique({
          where: { id: userId },
          select: { storage_used: true },
        });
        const currentStorage = userRec?.storage_used
          ? Number(userRec.storage_used)
          : 0;
        const newStorage = Math.max(
          0,
          currentStorage - Number(screenshot.size),
        );

        await tx.users.update({
          where: { id: userId },
          data: {
            storage_used: newStorage,
          },
        });
      }

      return screenshot;
    });

    if (!result) {
      return NextResponse.json(
        { message: "Screenshot not found" },
        { status: 404 },
      );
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
    return NextResponse.json(
      { error: "Failed to delete screenshot" },
      { status: 500 },
    );
  }
}
