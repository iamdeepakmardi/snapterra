import { createUploadthing, type FileRouter } from "uploadthing/next";
import { getAuthenticatedUser } from "@/lib/auth";
import { getClient } from "@/lib/db";
import { z } from "zod";

const f = createUploadthing();

export const ourFileRouter = {
  screenshotUploader: f({
    image: {
      maxFileSize: "4MB",
      maxFileCount: 1,
    },
  })
    .input(
      z.object({
        title: z.string().optional(),
        tags: z.string().optional(),
      }),
    )
    .middleware(async ({ input }) => {
      const user = await getAuthenticatedUser();
      if (!user) throw new Error("Unauthorized");
      if (!user.is_pro) throw new Error("Subscription required");

      return {
        userId: Number(user.id),
        title: input.title,
        tags: input.tags,
      };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      const client = await getClient();
      try {
        await client.query("BEGIN");
        const finalTitle = metadata.title || file.name;

        const res = await client.query(
          "INSERT INTO screenshots (user_id, filename, title) VALUES ($1, $2, $3) RETURNING id",
          [metadata.userId, file.ufsUrl, finalTitle],
        );
        const screenshotId = res.rows[0].id;

        if (metadata.tags && typeof metadata.tags === "string") {
          const tagList = metadata.tags
            .split(",")
            .map((t: string) => t.trim().toLowerCase())
            .filter(Boolean);

          if (tagList.length > 0) {
            // Get all existing tags
            const existingTagsRes = await client.query(
              "SELECT id, name FROM tags WHERE name = ANY($1)",
              [tagList],
            );
            const existingTagsMap = new Map(
              existingTagsRes.rows.map((r) => [r.name, r.id]),
            );
            // console.log("existingTagsRes:", existingTagsRes);
            // console.log("existingTagsMap:", existingTagsMap);

            // Filter missing tags
            const missingTags = tagList.filter((t) => !existingTagsMap.has(t));

            // Insert missing tags and merge
            if (missingTags.length > 0) {
              const placeholders = missingTags
                .map((_, i) => `$${i + 1}`)
                .join("), (");
              const newTagsRes = await client.query(
                `INSERT INTO tags (name) VALUES (${placeholders}) RETURNING id, name`,
                missingTags,
              );
              newTagsRes.rows.forEach((r) => existingTagsMap.set(r.name, r.id));
            }

            // Map back to get all tag IDs
            const tagIds = tagList
              .map((t) => existingTagsMap.get(t))
              .filter(Boolean) as number[];

            // Post bulk relation mappings
            if (tagIds.length > 0) {
              const params: number[] = [screenshotId];
              const valuesSQL = tagIds
                .map((tagId, index) => {
                  params.push(tagId);
                  return `($1, $${index + 2})`;
                })
                .join(", ");

              await client.query(
                `INSERT INTO screenshot_tags (screenshot_id, tag_id) VALUES ${valuesSQL} ON CONFLICT DO NOTHING`,
                params,
              );
            }
          }

          /* OLD SEQUENTIAL INGESTION (N+1 Queries) - kept for reference
          for (const tagName of tagList) {
            const tagRes = await client.query(
              "SELECT id FROM tags WHERE name = $1",
              [tagName],
            );
            let tagId;

            if (tagRes.rowCount === 0) {
              const newTagRes = await client.query(
                "INSERT INTO tags (name) VALUES ($1) RETURNING id",
                [tagName],
              );
              tagId = newTagRes.rows[0].id;
            } else {
              tagId = tagRes.rows[0].id;
            }

            await client.query(
              "INSERT INTO screenshot_tags (screenshot_id, tag_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
              [screenshotId, tagId],
            );
          }
          */
        }

        await client.query("COMMIT");
        console.log("DATABASE SUCCESS: Saved row ID:", screenshotId);
      } catch (error) {
        await client.query("ROLLBACK");
        console.error("DATABASE ERROR in onUploadComplete:", error);
      } finally {
        client.release();
      }
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
