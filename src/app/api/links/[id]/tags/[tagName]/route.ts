import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserIdFromRequest } from "@/lib/auth";

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string; tagName: string }> },
) {
  const userId = await getUserIdFromRequest();
  if (!userId) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id, tagName } = await params;

  try {
    // Verify link ownership
    const link = await prisma.links.findFirst({
      where: {
        id: parseInt(id),
        user_id: userId,
        deleted_at: null,
      },
      select: { id: true },
    });
    if (!link) {
      return NextResponse.json(
        { error: "Link not found or unauthorized" },
        { status: 404 },
      );
    }

    const tag = await prisma.tags.findUnique({
      where: { name: tagName },
      select: { id: true },
    });
    if (!tag) {
      return NextResponse.json({ error: "Tag not found" }, { status: 404 });
    }

    await prisma.link_tags.deleteMany({
      where: {
        link_id: parseInt(id),
        tag_id: tag.id,
      },
    });

    return NextResponse.json({ message: "Tag removed from link" });
  } catch (error) {
    console.error("Error removing tag: ", error);
    return NextResponse.json(
      { error: "Failed to remove tag" },
      { status: 500 },
    );
  }
}
