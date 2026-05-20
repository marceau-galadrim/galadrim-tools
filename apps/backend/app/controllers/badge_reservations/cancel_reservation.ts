import { CONNECTED_SOCKETS } from "#controllers/socket/socket_constants";
import BadgeReservation from "#models/badge_reservation";
import { Ws } from "#services/ws";
import type { HttpContext } from "@adonisjs/core/http";
import { DateTime } from "luxon";
import { loadReservationRelations } from "./reservation_relations.js";

export const cancelReservation = async ({ params, auth, bouncer, response }: HttpContext) => {
    const user = auth.user!;
    const reservation = await BadgeReservation.findOrFail(+params.id);

    await bouncer
        .with("ResourcePolicy")
        .authorize("viewUpdateOrDelete", reservation, "EVENT_ADMIN");

    if (reservation.status !== "reserved") {
        return response.badRequest({
            error: "Seule une réservation active peut être annulée",
        });
    }

    const isAdmin = user.hasRights(["EVENT_ADMIN"]);
    const startsInFuture =
        reservation.startDate.startOf("day").toMillis() > DateTime.now().startOf("day").toMillis();

    if (!isAdmin && !startsInFuture) {
        return response.badRequest({
            error: "Une réservation déjà commencée ne peut plus être annulée",
        });
    }

    reservation.status = "cancelled";
    await reservation.save();

    await loadReservationRelations(reservation);

    Ws.io.to(CONNECTED_SOCKETS).emit("updateBadgeReservation", reservation);

    return { message: "Réservation annulée", reservation };
};
