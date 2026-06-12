import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import { z } from "zod";
import { associateTagsWithEntity } from "@/lib/tags";
import { Prisma } from "@prisma/client";

const screenshotSchema = z.object({
  filename: z.string().min(1, "Filename is required"),
  title: z.string().max(200, "Title is too long").optional(),
  tags: z.string().max(500, "Tags string is too long").optional(),
});

export async function GET(request: Request) {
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

  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "20");
  const offset = (page - 1) * limit;
  const q = searchParams.get("q");

  try {
    const whereClause: Prisma.screenshotsWhereInput = {
      user_id: userId,
      deleted_at: null,
    };

    if (q) {
      whereClause.OR = [
        { title: { contains: q, mode: "insensitive" } },
        {
          screenshot_tags: {
            some: {
              tags: {
                name: { contains: q, mode: "insensitive" },
              },
            },
          },
        },
      ];
    }

    const screenshots = await prisma.screenshots.findMany({
      where: whereClause,
      include: {
        screenshot_tags: {
          include: {
            tags: true,
          },
        },
      },
      orderBy: {
        created_at: "desc",
      },
      take: limit,
      skip: offset,
    });

    const formattedScreenshots = screenshots.map((s) => {
      const tagsString = s.screenshot_tags
        .map((st) => st.tags?.name)
        .filter(Boolean)
        .join(",");

      return {
        id: s.id,
        user_id: s.user_id,
        filename: s.filename,
        title: s.title,
        size: s.size ? s.size.toString() : "0",
        file_key: s.file_key,
        created_at: s.created_at,
        deleted_at: s.deleted_at,
        tags: tagsString || null,
      };
    });

    return NextResponse.json(formattedScreenshots);
  } catch (error) {
    console.error("Error fetching screenshots: ", error);
    return NextResponse.json(
      { error: "Failed to fetch screenshots" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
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
    const body = await request.json();
    const validatedData = screenshotSchema.parse(body);
    const { title, filename, tags } = validatedData;

    const screenshotId = await prisma.$transaction(async (tx) => {
      const screenshot = await tx.screenshots.create({
        data: {
          user_id: userId,
          filename,
          title: title || "",
        },
        select: { id: true },
      });

      await associateTagsWithEntity(tx, screenshot.id, tags, "screenshot");

      return screenshot.id;
    });

    return NextResponse.json(
      { id: screenshotId, message: "Screenshot saved with tags" },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.issues[0].message },
        { status: 400 },
      );
    }
    console.error("Error creating screenshot: ", error);
    return NextResponse.json(
      { error: "Failed to create screenshot" },
      { status: 500 },
    );
  }
}
