import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable("tasks", (table) => {
    // Scheduled date for the task (date only, no time)
    table.date("scheduled_date").nullable().defaultTo(null);

    // Timestamp when the task was completed
    table
      .timestamp("completed_at", { useTz: true })
      .nullable()
      .defaultTo(null);

    // Sort order within a column
    table.integer("position").defaultTo(0);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable("tasks", (table) => {
    table.dropColumn("scheduled_date");
    table.dropColumn("completed_at");
    table.dropColumn("position");
  });
}
