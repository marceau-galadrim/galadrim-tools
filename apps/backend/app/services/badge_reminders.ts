import BadgeReservation from "#models/badge_reservation";
import { classifyReminders, type ReminderKind } from "#services/badge_helpers";
import { createNotificationForUser } from "#services/notifications";
import env from "#start/env";
import logger from "@adonisjs/core/services/logger";
import mail from "@adonisjs/mail/services/main";
import { DateTime } from "luxon";

const reminderContent = (
    kind: ReminderKind,
    badgeName: string,
    endDate: string,
): { title: string; text: string } => {
    switch (kind) {
        case "pickup":
            return {
                title: "Badge à récupérer",
                text: `Vous pouvez récupérer le badge « ${badgeName} » auprès du gestionnaire.`,
            };
        case "return":
            return {
                title: "Badge à rendre",
                text: `La réservation du badge « ${badgeName} » se termine aujourd'hui. Merci de le rendre au gestionnaire et de le marquer comme rendu.`,
            };
        case "overdue":
            return {
                title: "Badge en retard",
                text: `Le badge « ${badgeName} » devait être rendu le ${endDate}. Merci de le restituer au plus vite et de le marquer comme rendu.`,
            };
    }
};

const sendReminder = async (reservation: BadgeReservation, kind: ReminderKind) => {
    const { badge, user } = reservation;
    const { title, text } = reminderContent(
        kind,
        badge.name,
        reservation.endDate.toFormat("dd/MM/yyyy"),
    );

    // in-app websocket notification
    await createNotificationForUser({ title, text, type: "BADGE_REMINDER", link: "/badges" }, user);

    // email
    await mail.use("mailgun").send((message) => {
        message
            .from(`<noreply@${env.get("MAILGUN_DOMAIN")}>`)
            .to(user.email)
            .subject(title)
            .htmlView("emails/badge_reminder", { username: user.username, text });
    });
};

/**
 * Daily job: notifies borrowers when they can pick up the badge (start date),
 * when they must return it (end date), and every day after the end date while
 * the badge has not been marked as returned. De-duplicated via the
 * pickup_notified_at / return_notified_at / last_overdue_reminder_on columns.
 */
export const runBadgeReminders = async (now: DateTime = DateTime.now()) => {
    const today = now.startOf("day");

    const reservations = await BadgeReservation.query()
        .whereIn("status", ["reserved", "ongoing"])
        .preload("badge")
        .preload("user");

    let sentCount = 0;

    for (const reservation of reservations) {
        const kinds = classifyReminders(reservation, today);
        if (kinds.length === 0) continue;

        let dedupChanged = false;
        for (const kind of kinds) {
            try {
                await sendReminder(reservation, kind);
                sentCount += 1;

                // mark de-dup field only on success so a failure retries next run
                if (kind === "pickup") reservation.pickupNotifiedAt = DateTime.now();
                if (kind === "return") reservation.returnNotifiedAt = DateTime.now();
                if (kind === "overdue") reservation.lastOverdueReminderOn = today;
                dedupChanged = true;
            } catch (error) {
                logger.error(
                    { err: error },
                    `Badge reminder "${kind}" failed for reservation ${reservation.id}`,
                );
            }
        }

        if (dedupChanged) {
            await reservation.save();
        }
    }

    return sentCount;
};
