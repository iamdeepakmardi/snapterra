import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import { parsePositiveInt } from "@/lib/validation";

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const userId = user.id;
  const { id } = await params;
  const linkId = parsePositiveInt(id);
  if (!linkId) {
    return NextResponse.json({ error: "Invalid link ID" }, { status: 400 });
  }

  try {
    const result = await prisma.links.updateMany({
      where: {
        id: linkId,
        user_id: userId,
        deleted_at: null,
      },
      data: { deleted_at: new Date() },
    });

    if (result.count === 0) {
      return NextResponse.json({ message: "Link not found or unauthorized" }, { status: 404 });
    }

    return NextResponse.json({ message: "Link moved to trash" });
  } catch (error) {
    console.error("Error deleting link: ", error);
    return NextResponse.json({ error: "Failed to delete link" }, { status: 500 });
  }
}
