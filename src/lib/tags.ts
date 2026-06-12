import { Prisma } from "@prisma/client";

/**
 * Parses a comma-separated string of tags, upserts them into the database,
 * and associates them with a target entity (link or screenshot).
 *
 * @param tx The active Prisma transaction or client.
 * @param entityId The ID of the link or screenshot.
 * @param tagsString The raw input tags string (comma-separated).
 * @param type The type of entity ("link" or "screenshot").
 */
export async function associateTagsWithEntity(
  tx: Prisma.TransactionClient,
  entityId: number,
  tagsString: string | undefined | null,
  type: "link" | "screenshot",
): Promise<void> {
  if (!tagsString || typeof tagsString !== "string") {
    return;
  }

  const tagList = Array.from(
    new Set(
      tagsString
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean),
    ),
  );

  if (tagList.length === 0) {
    return;
  }

  // 1. Fetch tags that already exist
  const existingTags = await tx.tags.findMany({
    where: {
      name: { in: tagList },
    },
  });

  const existingNames = existingTags
    .map((t) => t.name)
    .filter((name): name is string => name !== null);

  const missingNames = tagList.filter((name) => !existingNames.includes(name));

  // 2. Insert missing tags in bulk
  if (missingNames.length > 0) {
    await tx.tags.createMany({
      data: missingNames.map((name) => ({ name })),
      skipDuplicates: true,
    });
  }

  // 3. Fetch all matching tags to retrieve their IDs
  const allTags = await tx.tags.findMany({
    where: {
      name: { in: tagList },
    },
  });

  // 4. Create relationships in relation table
  if (allTags.length > 0) {
    if (type === "link") {
      await tx.link_tags.createMany({
        data: allTags.map((tag) => ({
          link_id: entityId,
          tag_id: tag.id,
        })),
        skipDuplicates: true,
      });
    } else {
      await tx.screenshot_tags.createMany({
        data: allTags.map((tag) => ({
          screenshot_id: entityId,
          tag_id: tag.id,
        })),
        skipDuplicates: true,
      });
    }
  }
}
