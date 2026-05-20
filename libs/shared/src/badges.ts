import type { ModelBase } from "./api_types";

export type BadgeReservationStatus = "reserved" | "ongoing" | "returned" | "cancelled";

export interface ApiBadge extends ModelBase {
    name: string;
    description: string | null;
    managerName: string;
    managerEmail: string;
    officeId: number;
}

export interface ApiBadgeReservation extends ModelBase {
    badgeId: number;
    /** null when the viewer is not allowed to see the borrower's identity */
    userId: number | null;
    /** true when the reservation belongs to the current user */
    isMine?: boolean;
    /** yyyy-MM-dd */
    startDate: string;
    /** yyyy-MM-dd */
    endDate: string;
    status: BadgeReservationStatus;
    responsibilityAccepted: boolean;
    conditionsAcceptedAt: string | null;
    agreementPdfPath: string | null;
    returnedAt: string | null;
}
