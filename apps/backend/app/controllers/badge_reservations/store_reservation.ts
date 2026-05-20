import { DEFAULT_MESSAGE_PROVIDER_CONFIG } from "#adomin/validation/default_validator";
import { CONNECTED_SOCKETS } from "#controllers/socket/socket_constants";
import Badge from "#models/badge";
import BadgeReservation from "#models/badge_reservation";
import { generateBadgeAgreementPdf } from "#services/badge_agreement_pdf";
import { rangesOverlap } from "#services/badge_helpers";
import { sendBadgeReservationEmail } from "#services/badge_reservation_mail";
import { Ws } from "#services/ws";
import logger from "@adonisjs/core/services/logger";
import type { HttpContext } from "@adonisjs/core/http";
import vine, { SimpleMessagesProvider } from "@vinejs/vine";
import { DateTime } from "luxon";
import { reservationUserSelector } from "./reservation_relations.js";

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const validationSchema = vine.compile(
    vine.object({
        badgeId: vine
            .number()
            .exists(async (db, value) =>
                Boolean(await db.from("badges").where("id", value).first()),
            ),
        startDate: vine.string().trim().regex(DATE_REGEX),
        endDate: vine.string().trim().regex(DATE_REGEX),
        responsibilityAccepted: vine.boolean(),
    }),
);

const messagesProvider = new SimpleMessagesProvider(DEFAULT_MESSAGE_PROVIDER_CONFIG, {
    badgeId: "badge",
    startDate: "date de début",
    endDate: "date de fin",
    responsibilityAccepted: "accord de responsabilité",
});

export const storeReservation = async ({ request, auth, response }: HttpContext) => {
    const user = auth.user!;
    const { badgeId, startDate, endDate, responsibilityAccepted } = await request.validateUsing(
        validationSchema,
        { messagesProvider },
    );

    if (!responsibilityAccepted) {
        return response.badRequest({
            error: "Vous devez accepter l'accord de responsabilité",
        });
    }

    const start = DateTime.fromISO(startDate).startOf("day");
    const end = DateTime.fromISO(endDate).startOf("day");

    if (!start.isValid || !end.isValid) {
        return response.badRequest({ error: "Les dates fournies sont invalides" });
    }

    if (end.toMillis() < start.toMillis()) {
        return response.badRequest({
            error: "La date de fin doit être après ou égale à la date de début",
        });
    }

    if (start.toMillis() < DateTime.now().startOf("day").toMillis()) {
        return response.badRequest({
            error: "La date de début ne peut pas être dans le passé",
        });
    }

    const badge = await Badge.query().where("id", badgeId).preload("office").firstOrFail();

    // only employees of the office that keeps the badge may reserve it
    if (user.officeId !== badge.officeId) {
        return response.forbidden({
            error: "Seuls les employés du bureau gérant ce badge peuvent le réserver",
        });
    }

    // Only active reservations block a new one — returned ("closed") and
    // cancelled reservations free up the badge.
    const activeReservations = await BadgeReservation.query()
        .where("badgeId", badgeId)
        .whereIn("status", ["reserved", "ongoing"]);

    const hasOverlap = activeReservations.some((reservation) =>
        rangesOverlap(
            start,
            end,
            reservation.startDate.startOf("day"),
            reservation.endDate.startOf("day"),
        ),
    );

    if (hasOverlap) {
        return response.badRequest({
            error: "Le badge est déjà réservé sur cette période",
        });
    }

    const reservation = await BadgeReservation.create({
        badgeId,
        userId: user.id,
        startDate: start,
        endDate: end,
        status: "reserved",
        responsibilityAccepted: true,
        conditionsAcceptedAt: DateTime.now(),
    });

    reservation.$setRelated("badge", badge);
    await reservation.load("user", reservationUserSelector);

    // PDF + manager email — best effort: a mail failure must not roll back the reservation
    try {
        const pdfBuffer = await generateBadgeAgreementPdf({ reservation, user, badge });
        await sendBadgeReservationEmail({ reservation, user, badge, pdfBuffer });
    } catch (error) {
        logger.error(
            { err: error },
            `Failed to send badge reservation email for reservation ${reservation.id}`,
        );
    }

    Ws.io.to(CONNECTED_SOCKETS).emit("createBadgeReservation", reservation);

    return { message: "Badge réservé", reservation };
};
