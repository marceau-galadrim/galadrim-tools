import { CONNECTED_SOCKETS } from "#controllers/socket/socket_constants";
import BadgeReservation from "#models/badge_reservation";
import { Ws } from "#services/ws";
import type { HttpContext } from "@adonisjs/core/http";
import { canManageReservation } from "./reservation_access.js";
import { loadReservationRelations } from "./reservation_relations.js";

export const pickupReservation = async ({ params, auth, response }: HttpContext) => {
    const user = auth.user!;
    const reservation = await BadgeReservation.query()
        .where("id", +params.id)
        .preload("badge")
        .firstOrFail();

    if (!canManageReservation(user, reservation)) {
        return response.forbidden({ error: "Vous n'avez pas les droits nécessaires" });
    }

    if (reservation.status !== "reserved") {
        return response.badRequest({
            error: "Seule une réservation en attente peut être marquée comme récupérée",
        });
    }

    // A badge can only be held by one reservation at a time.
    const alreadyOut = await BadgeReservation.query()
        .where("badgeId", reservation.badgeId)
        .where("status", "ongoing")
        .first();

    if (alreadyOut) {
        return response.badRequest({
            error: "Ce badge est déjà utilisé : une autre réservation est en cours",
        });
    }

    reservation.status = "ongoing";
    await reservation.save();

    await loadReservationRelations(reservation);

    Ws.io.to(CONNECTED_SOCKETS).emit("updateBadgeReservation", reservation);

    return { message: "Badge marqué comme récupéré", reservation };
};
