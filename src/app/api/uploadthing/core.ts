import { createUploadthing, type FileRouter } from "uploadthing/next";
import { getAuthenticatedUser } from "@/lib/auth";
import { getClient } from "@/lib/db";
import { z } from "zod";
import { associateTagsWithEntity } from "@/lib/tags";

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

      const limit = user.is_pro ? 10 * 1024 * 1024 * 1024 : 100 * 1024 * 1024;
      const storageUsed = Number(user.storage_used || 0);
      if (storageUsed >= limit) {
        throw new Error(
          "Storage limit exceeded. Please delete old screenshots to free up space.",
        );
      }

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
          "INSERT INTO screenshots (user_id, filename, title, size, file_key) VALUES ($1, $2, $3, $4, $5) RETURNING id",
          [metadata.userId, file.ufsUrl, finalTitle, file.size, file.key],
        );
        const screenshotId = res.rows[0].id;

        await client.query(
          "UPDATE users SET storage_used = COALESCE(storage_used, 0) + $1 WHERE id = $2",
          [file.size, metadata.userId],
        );

        await associateTagsWithEntity(
          client,
          screenshotId,
          metadata.tags,
          "screenshot",
        );
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        console.error("DATABASE ERROR in onUploadComplete:", error);
      } finally {
        client.release();
      }
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
