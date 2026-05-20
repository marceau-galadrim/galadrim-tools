import { CONNECTED_SOCKETS } from "#controllers/socket/socket_constants";
import BadgeReservation from "#models/badge_reservation";
import { Ws } from "#services/ws";
import type { HttpContext } from "@adonisjs/core/http";
import { DateTime } from "luxon";
import { canManageReservation } from "./reservation_access.js";
import { loadReservationRelations } from "./reservation_relations.js";

export const returnReservation = async ({ params, auth, response }: HttpContext) => {
    const user = auth.user!;
    const reservation = await BadgeReservation.query()
        .where("id", +params.id)
        .preload("badge")
        .firstOrFail();

    if (!canManageReservation(user, reservation)) {
        return response.forbidden({ error: "Vous n'avez pas les droits nécessaires" });
    }

    if (reservation.status === "cancelled") {
        return response.badRequest({ error: "Cette réservation a été annulée" });
    }

    if (reservation.status === "returned") {
        return response.badRequest({ error: "Ce badge a déjà été marqué comme rendu" });
    }

    if (reservation.status !== "ongoing") {
        return response.badRequest({
            error: "Le badge doit d'abord être marqué comme récupéré",
        });
    }

    reservation.status = "returned";
    reservation.returnedAt = DateTime.now();
    await reservation.save();

    await loadReservationRelations(reservation);

    Ws.io.to(CONNECTED_SOCKETS).emit("updateBadgeReservation", reservation);

    return { message: "Badge marqué comme rendu", reservation };
};
