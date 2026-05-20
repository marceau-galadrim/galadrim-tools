import type { DateTime } from "luxon";

/**
 * Two inclusive day ranges overlap iff aStart <= bEnd AND aEnd >= bStart.
 * Pure function — kept side-effect free so it can be unit tested.
 */
export const rangesOverlap = (
    aStart: DateTime,
    aEnd: DateTime,
    bStart: DateTime,
    bEnd: DateTime,
): boolean => {
    return aStart.toMillis() <= bEnd.toMillis() && aEnd.toMillis() >= bStart.toMillis();
};

export type ReminderKind = "pickup" | "return" | "overdue";

export interface ReminderState {
    status: string;
    startDate: DateTime;
    endDate: DateTime;
    pickupNotifiedAt: DateTime | null;
    returnNotifiedAt: DateTime | null;
    lastOverdueReminderOn: DateTime | null;
}

/**
 * Decides which reminders are due for a reservation on a given day.
 * Uses "<=" (catch-up) checks so a day missed because the server was down
 * still triggers the reminder on the next run.
 */
export const classifyReminders = (reservation: ReminderState, today: DateTime): ReminderKind[] => {
    const start = reservation.startDate.startOf("day");
    const end = reservation.endDate.startOf("day");
    const day = today.startOf("day");
    const kinds: ReminderKind[] = [];

    // Pickup reminders run while the badge has not been picked up yet.
    if (reservation.status === "reserved") {
        if (start.toMillis() <= day.toMillis() && reservation.pickupNotifiedAt === null) {
            kinds.push("pickup");
        }
    }

    // Return and overdue reminders run only once the badge is actually held.
    if (reservation.status === "ongoing") {
        if (end.toMillis() <= day.toMillis() && reservation.returnNotifiedAt === null) {
            kinds.push("return");
        }

        if (day.toMillis() > end.toMillis()) {
            const remindedToday = reservation.lastOverdueReminderOn?.hasSame(day, "day") ?? false;
            if (!remindedToday) {
                kinds.push("overdue");
            }
        }
    }

    return kinds;
};
