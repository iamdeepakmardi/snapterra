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
    const result = await prisma.links.updateMany({
      where: {
        id: parseInt(id),
        user_id: userId,
        deleted_at: null,
      },
      data: {
        deleted_at: new Date(),
      },
    });

    if (result.count === 0) {
      return NextResponse.json(
        { message: "Link not found or unauthorized" },
        { status: 404 },
      );
    }

    return NextResponse.json({ message: "Link moved to trash" });
  } catch (error) {
    console.error("Error deleting link: ", error);
    return NextResponse.json(
      { error: "Failed to delete link" },
      { status: 500 },
    );
  }
}
