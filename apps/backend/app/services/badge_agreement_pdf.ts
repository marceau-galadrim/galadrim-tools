import type Badge from "#models/badge";
import type BadgeReservation from "#models/badge_reservation";
import type User from "#models/user";
import PDFDocument from "pdfkit";

interface GenerateBadgeAgreementPdfParams {
    reservation: BadgeReservation;
    user: User;
    badge: Badge;
}

const AGREEMENT_TEXT =
    "En réservant ce badge, l'emprunteur reconnaît en être personnellement responsable pendant toute la durée de l'emprunt. Il s'engage à ne pas le prêter à un tiers, à le restituer au gestionnaire à la date de fin prévue, et à signaler immédiatement toute perte, vol ou détérioration. En cas de perte ou de vol, l'emprunteur s'engage à assumer les frais de remplacement du badge.";

/**
 * Generates the responsibility agreement PDF for a badge reservation.
 * `badge.office` must be preloaded before calling.
 */
export const generateBadgeAgreementPdf = ({
    reservation,
    user,
    badge,
}: GenerateBadgeAgreementPdfParams): Promise<Buffer> => {
    return new Promise((resolve, reject) => {
        const doc = new PDFDocument({ size: "A4", margin: 56 });
        const chunks: Buffer[] = [];

        doc.on("data", (chunk: Buffer) => chunks.push(chunk));
        doc.on("end", () => resolve(Buffer.concat(chunks)));
        doc.on("error", reject);

        doc.fontSize(18).text("Accord de responsabilité — Emprunt de badge", { align: "center" });
        doc.moveDown(1.5);

        doc.fontSize(12);
        doc.text(`Emprunteur : ${user.username} (${user.email})`);
        doc.text(`Badge : ${badge.name}`);
        if (badge.description) {
            doc.text(`Accès : ${badge.description}`);
        }
        doc.text(`Bureau de retrait : ${badge.office?.name ?? "—"}`);
        doc.text(`Gestionnaire du badge : ${badge.managerName}`);
        doc.text(
            `Période d'emprunt : du ${reservation.startDate.toFormat("dd/MM/yyyy")} ` +
                `au ${reservation.endDate.toFormat("dd/MM/yyyy")}`,
        );
        doc.moveDown(1);

        doc.text(AGREEMENT_TEXT, { align: "justify" });
        doc.moveDown(2);

        const acceptedAt = reservation.conditionsAcceptedAt;
        const acceptedAtText = acceptedAt ? acceptedAt.toFormat("dd/MM/yyyy 'à' HH:mm") : "—";
        doc.text(`Accord accepté électroniquement le ${acceptedAtText} par ${user.username}.`);

        doc.end();
    });
};
