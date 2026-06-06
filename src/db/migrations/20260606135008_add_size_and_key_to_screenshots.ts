import type { Knex } from "knex";


export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable("screenshots", (table) => {
    table.bigInteger("size").defaultTo(0).nullable();
    table.text("file_key").nullable();
  });
}


export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable("screenshots", (table) => {
    table.dropColumn("size");
    table.dropColumn("file_key");
  });
}


