import { PoolClient } from "pg";

/**
 * Parses a comma-separated string of tags, upserts them into the database,
 * and associates them with a target entity (link or screenshot).
 *
 * @param client The active PG pool client transaction.
 * @param entityId The ID of the link or screenshot.
 * @param tagsString The raw input tags string (comma-separated).
 * @param type The type of entity ("link" or "screenshot").
 */
export async function associateTagsWithEntity(
  client: PoolClient,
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

  // Bulk insert/get all tags using PG Upsert to guarantee concurrency safety and return all IDs
  const placeholders = tagList.map((_, i) => `$${i + 1}`).join("), (");

  const tagsRes = await client.query(
    `INSERT INTO tags (name) VALUES (${placeholders}) ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name RETURNING id, name`,
    tagList,
  );

  const tagsMap = new Map<string, number>(
    tagsRes.rows.map((r: { name: string; id: number }) => [r.name, r.id]),
  );

  // Map back to get all tag IDs
  const tagIds = tagList.map((t) => tagsMap.get(t)).filter(Boolean) as number[];

  // Post bulk relation mappings
  if (tagIds.length > 0) {
    const params: number[] = [entityId];
    const valuesSQL = tagIds
      .map((tagId, index) => {
        params.push(tagId);
        return `($1, $${index + 2})`;
      })
      .join(", ");

    const tableName = type === "link" ? "link_tags" : "screenshot_tags";
    const idColumnName = type === "link" ? "link_id" : "screenshot_id";

    await client.query(
      `INSERT INTO ${tableName} (${idColumnName}, tag_id) VALUES ${valuesSQL} ON CONFLICT DO NOTHING`,
      params,
    );
  }
}
