import type { HttpContext } from "@adonisjs/core/http";
import { badgesIndex } from "./badges_index.js";
import { cancelReservation } from "./cancel_reservation.js";
import { pickupReservation } from "./pickup_reservation.js";
import { reservationsIndex } from "./reservations_index.js";
import { returnReservation } from "./return_reservation.js";
import { storeReservation } from "./store_reservation.js";

export default class BadgeReservationsController {
    async badges(ctx: HttpContext) {
        return badgesIndex(ctx);
    }

    async index(ctx: HttpContext) {
        return reservationsIndex(ctx);
    }

    async store(ctx: HttpContext) {
        return storeReservation(ctx);
    }

    async markPickedUp(ctx: HttpContext) {
        return pickupReservation(ctx);
    }

    async markReturned(ctx: HttpContext) {
        return returnReservation(ctx);
    }

    async cancel(ctx: HttpContext) {
        return cancelReservation(ctx);
    }
}
