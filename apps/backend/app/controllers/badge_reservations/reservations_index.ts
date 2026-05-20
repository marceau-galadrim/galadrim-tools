import BadgeReservation from "#models/badge_reservation";
import type { HttpContext } from "@adonisjs/core/http";
import { reservationUserSelector } from "./reservation_relations.js";

/**
 * Lists badge reservations. Supports optional filters:
 *  - ?badgeId=<id>  restrict to a single badge (used for availability display)
 *  - ?mine=true     restrict to the authenticated user's own reservations
 *
 * The borrower's identity (user, userId) is only exposed to the borrower
 * themselves and to the badge's manager. Everyone else sees the reservation
 * dates and status, but not who reserved or holds the badge.
 */
export const reservationsIndex = async ({ request, auth }: HttpContext) => {
    const user = auth.user!;
    const badgeId = request.input("badgeId");
    const mine = request.input("mine") === "true";

    const query = BadgeReservation.query()
        .preload("badge")
        .preload("user", reservationUserSelector)
        .orderBy("startDate", "desc");

    if (badgeId) {
        query.where("badgeId", Number(badgeId));
    }
    if (mine) {
        query.where("userId", user.id);
    }

    const reservations = await query;
    const viewerEmail = user.email.toLowerCase();

    return reservations.map((reservation) => {
        const isMine = reservation.userId === user.id;
        const managesBadge = reservation.badge.managerEmail.toLowerCase() === viewerEmail;
        const json = reservation.serialize();
        json.isMine = isMine;

        if (!isMine && !managesBadge) {
            json.user = null;
            json.userId = null;
        }

        return json;
    });
};
