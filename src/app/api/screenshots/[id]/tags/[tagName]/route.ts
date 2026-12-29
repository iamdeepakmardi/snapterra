import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import { parsePositiveInt, safeDecodeURIComponent } from "@/lib/validation";

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string; tagName: string }> }) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  if (!user.is_pro) {
    return NextResponse.json({ message: "Subscription required" }, { status: 403 });
  }

  const userId = user.id;

  const { id, tagName } = await params;
  const screenshotId = parsePositiveInt(id);
  if (!screenshotId) {
    return NextResponse.json({ error: "Invalid screenshot ID" }, { status: 400 });
  }
  const decodedTag = safeDecodeURIComponent(tagName);
  const normalizedTag = decodedTag?.trim().toLowerCase();
  if (!normalizedTag) {
    return NextResponse.json({ error: "Invalid tag name" }, { status: 400 });
  }

  try {
    // Verify screenshot ownership
    const screenshot = await prisma.screenshots.findFirst({
      where: {
        id: screenshotId,
        user_id: userId,
        deleted_at: null,
      },
      select: { id: true },
    });
    if (!screenshot) {
      return NextResponse.json({ error: "Screenshot not found or unauthorized" }, { status: 404 });
    }

    const tag = await prisma.tags.findUnique({
      where: { name: normalizedTag },
      select: { id: true },
    });
    if (!tag) {
      return NextResponse.json({ error: "Tag not found" }, { status: 404 });
    }

    await prisma.screenshot_tags.deleteMany({
      where: {
        screenshot_id: screenshotId,
        tag_id: tag.id,
      },
    });

    return NextResponse.json({ message: "Tag removed from screenshot" });
  } catch (error) {
    console.error("Error removing tag: ", error);
    return NextResponse.json({ error: "Failed to remove tag" }, { status: 500 });
  }
}
