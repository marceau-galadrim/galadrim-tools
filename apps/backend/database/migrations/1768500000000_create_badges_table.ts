import { BaseSchema } from "@adonisjs/lucid/schema";

export default class extends BaseSchema {
    protected tableName = "badges";

    async up() {
        this.schema.createTable(this.tableName, (table) => {
            table.increments("id");

            table.string("name").notNullable();
            table.string("description").nullable();
            table.string("manager_name").notNullable();
            table.string("manager_email").notNullable();

            // office where the badge is kept and picked up (ex: Nantes)
            table
                .integer("office_id")
                .unsigned()
                .notNullable()
                .references("offices.id")
                .onDelete("CASCADE");

            table.timestamp("created_at");
            table.timestamp("updated_at");
        });
    }

    async down() {
        this.schema.dropTable(this.tableName);
    }
}
