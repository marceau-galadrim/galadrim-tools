import type Badge from "#models/badge";
import type BadgeReservation from "#models/badge_reservation";
import type User from "#models/user";
import env from "#start/env";
import mail from "@adonisjs/mail/services/main";

interface SendBadgeReservationEmailParams {
    reservation: BadgeReservation;
    user: User;
    badge: Badge;
    pdfBuffer: Buffer;
}

/**
 * Sends the reservation notice to the badge manager, with the signed
 * responsibility agreement attached as a PDF.
 */
export const sendBadgeReservationEmail = async ({
    reservation,
    user,
    badge,
    pdfBuffer,
}: SendBadgeReservationEmailParams) => {
    await mail.use("mailgun").send((message) => {
        message
            .from(`<noreply@${env.get("MAILGUN_DOMAIN")}>`)
            .to(badge.managerEmail)
            .subject(`Nouvelle réservation du badge « ${badge.name} »`)
            .htmlView("emails/badge_reservation", {
                managerName: badge.managerName,
                badgeName: badge.name,
                borrower: user.username,
                borrowerEmail: user.email,
                startDate: reservation.startDate.toFormat("dd/MM/yyyy"),
                endDate: reservation.endDate.toFormat("dd/MM/yyyy"),
            })
            .attachData(pdfBuffer, {
                filename: `accord-responsabilite-${reservation.id}.pdf`,
                contentType: "application/pdf",
            });
    });
};
