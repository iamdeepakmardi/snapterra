import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import { z } from "zod";
import { associateTagsWithEntity } from "@/lib/tags";
import { Prisma } from "@prisma/client";

const linkSchema = z.object({
  url: z.preprocess(
    (val) => {
      if (typeof val !== "string") return val;
      const trimmed = val.trim();
      if (trimmed && !/^[a-zA-Z]+:\/\//.test(trimmed)) {
        return `https://${trimmed}`;
      }
      return trimmed;
    },
    z.string().url({ message: "Invalid URL format" }),
  ),
  title: z.string().max(200, "Title is too long").optional(),
  tags: z.string().max(500, "Tags string is too long").optional(),
});

export async function GET(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const userId = user.id;

  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "20");
  const offset = (page - 1) * limit;
  const q = searchParams.get("q");

  try {
    const whereClause: Prisma.linksWhereInput = {
      user_id: userId,
      deleted_at: null,
    };

    if (q) {
      whereClause.OR = [
        { title: { contains: q, mode: "insensitive" } },
        { url: { contains: q, mode: "insensitive" } },
        {
          link_tags: {
            some: {
              tags: {
                name: { contains: q, mode: "insensitive" },
              },
            },
          },
        },
      ];
    }

    const links = await prisma.links.findMany({
      where: whereClause,
      include: {
        link_tags: {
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

    const formattedLinks = links.map((link) => {
      const tagsString = link.link_tags
        .map((lt) => lt.tags?.name)
        .filter(Boolean)
        .join(",");

      return {
        id: link.id,
        user_id: link.user_id,
        url: link.url,
        title: link.title,
        created_at: link.created_at,
        deleted_at: link.deleted_at,
        tags: tagsString || null,
      };
    });

    return NextResponse.json(formattedLinks);
  } catch (error) {
    console.error("Error fetching links: ", error);
    return NextResponse.json(
      { error: "Failed to fetch links" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const userId = user.id;

  try {
    const body = await request.json();
    const validatedData = linkSchema.parse(body);
    const { title, url, tags } = validatedData;

    const linkId = await prisma.$transaction(async (tx) => {
      const link = await tx.links.create({
        data: {
          user_id: userId,
          url,
          title: title || "",
        },
        select: { id: true },
      });

      await associateTagsWithEntity(tx, link.id, tags, "link");

      return link.id;
    });

    return NextResponse.json(
      { id: linkId, message: "Link saved with tags" },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.issues[0].message },
        { status: 400 },
      );
    }
    console.error("Error creating link: ", error);
    return NextResponse.json(
      { error: "Failed to create link" },
      { status: 500 },
    );
  }
}
