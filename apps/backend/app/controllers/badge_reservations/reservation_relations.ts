import type BadgeReservation from "#models/badge_reservation";
import type User from "#models/user";
import type { RelationQueryBuilderContract } from "@adonisjs/lucid/types/relations";

export const reservationUserSelector = (q: RelationQueryBuilderContract<typeof User, unknown>) =>
    q.select("id", "username", "imageUrl");

export const loadReservationRelations = (reservation: BadgeReservation) =>
    Promise.all([reservation.load("badge"), reservation.load("user", reservationUserSelector)]);
