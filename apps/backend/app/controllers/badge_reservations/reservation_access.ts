import type BadgeReservation from "#models/badge_reservation";
import type User from "#models/user";

/**
 * Whether a user may advance a reservation's lifecycle (mark it as picked up
 * or returned). Allowed for the borrower, the badge's manager, and event
 * admins. `reservation.badge` must be preloaded.
 */
export const canManageReservation = (user: User, reservation: BadgeReservation): boolean => {
    if (user.id === reservation.userId) return true;
    if (user.hasRights(["EVENT_ADMIN"])) return true;
    return reservation.badge.managerEmail.toLowerCase() === user.email.toLowerCase();
};
