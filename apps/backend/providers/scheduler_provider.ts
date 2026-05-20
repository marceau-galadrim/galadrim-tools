import { runBadgeReminders } from "#services/badge_reminders";
import logger from "@adonisjs/core/services/logger";
import type { ApplicationService } from "@adonisjs/core/types";
import cron, { type ScheduledTask } from "node-cron";

/**
 * Registers recurring jobs. Schedules only run in the long-lived `web`
 * process so ace commands / tests do not start cron timers.
 */
export default class SchedulerProvider {
    private badgeRemindersTask?: ScheduledTask;

    constructor(protected app: ApplicationService) {}

    async ready() {
        if (this.app.getEnvironment() !== "web") return;

        // every day at 08:00 Europe/Paris
        this.badgeRemindersTask = cron.schedule(
            "0 8 * * *",
            () => {
                runBadgeReminders().catch((error) => {
                    logger.error({ err: error }, "runBadgeReminders failed");
                });
            },
            { timezone: "Europe/Paris" },
        );

        logger.info("Badge reminders scheduler started (daily at 08:00 Europe/Paris)");
    }

    async shutdown() {
        this.badgeRemindersTask?.stop();
    }
}
