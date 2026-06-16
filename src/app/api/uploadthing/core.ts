import { createUploadthing, type FileRouter } from "uploadthing/next";
import { getAuthenticatedUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { z } from "zod";
import { associateTagsWithEntity } from "@/lib/tags";

const f = createUploadthing();

export const ourFileRouter = {
  screenshotUploader: f({
    image: {
      maxFileSize: "16MB",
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
      try {
        await prisma.$transaction(async (tx) => {
          const finalTitle = metadata.title || file.name;

          const screenshot = await tx.screenshots.create({
            data: {
              user_id: metadata.userId,
              filename: file.ufsUrl,
              title: finalTitle,
              size: file.size,
              file_key: file.key,
            },
            select: { id: true },
          });

          await tx.users.update({
            where: { id: metadata.userId },
            data: {
              storage_used: {
                increment: file.size,
              },
            },
          });

          await associateTagsWithEntity(
            tx,
            screenshot.id,
            metadata.tags,
            "screenshot",
          );
        });
      } catch (error) {
        console.error("DATABASE ERROR in onUploadComplete:", error);
      }
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
