import { BaseSchema } from "@adonisjs/lucid/schema";

export default class extends BaseSchema {
    protected tableName = "badge_reservations";

    async up() {
        this.schema.createTable(this.tableName, (table) => {
            table.increments("id");

            table
                .integer("badge_id")
                .unsigned()
                .notNullable()
                .references("badges.id")
                .onDelete("CASCADE");

            table
                .integer("user_id")
                .unsigned()
                .notNullable()
                .references("users.id")
                .onDelete("CASCADE");

            table.date("start_date").notNullable();
            table.date("end_date").notNullable();

            // reserved | returned | cancelled
            table.string("status").notNullable().defaultTo("reserved");

            table.boolean("responsibility_accepted").notNullable().defaultTo(false);
            table.timestamp("conditions_accepted_at").nullable();

            // path (relative to backend public/) of the generated agreement PDF
            table.string("agreement_pdf_path").nullable();

            // reminder de-duplication
            table.timestamp("pickup_notified_at").nullable();
            table.timestamp("return_notified_at").nullable();
            table.date("last_overdue_reminder_on").nullable();

            table.timestamp("returned_at").nullable();

            table.timestamp("created_at");
            table.timestamp("updated_at");
        });
    }

    async down() {
        this.schema.dropTable(this.tableName);
    }
}
