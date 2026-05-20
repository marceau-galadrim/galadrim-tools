import { BaseSchema } from "@adonisjs/lucid/schema";

/**
 * Backfills the BADGE_REMINDER notification bit (0b100000 = 32) into every
 * existing user's notifications_settings so badge reminders are enabled by
 * default for users created before this feature.
 */
export default class extends BaseSchema {
    async up() {
        this.defer(async (db) => {
            await db.rawQuery(
                "UPDATE users SET notifications_settings = notifications_settings | 32",
            );
        });
    }

    async down() {
        this.defer(async (db) => {
            await db.rawQuery(
                "UPDATE users SET notifications_settings = notifications_settings & ~32",
            );
        });
    }
}
