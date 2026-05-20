import type { ReactNode } from "react";
import { format } from "date-fns";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type {
    ApiBadgeReservationWithRelations,
    ApiBadgeWithOffice,
} from "@/integrations/backend/badge-reservations";
import { cn } from "@/lib/utils";
import StatusBadge from "./StatusBadge";

const PAST_LIMIT = 5;

function ReservationRow({
    reservation,
    action,
}: {
    reservation: ApiBadgeReservationWithRelations;
    action?: ReactNode;
}) {
    return (
        <li className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            <span className="font-medium">{reservation.user?.username ?? "Emprunteur"}</span>
            <span className="text-muted-foreground">
                du {reservation.startDate} au {reservation.endDate}
            </span>
            <StatusBadge status={reservation.status} />
            {action}
        </li>
    );
}

function ReservationList({
    title,
    reservations,
    emptyLabel,
    renderAction,
}: {
    title: string;
    reservations: ApiBadgeReservationWithRelations[];
    emptyLabel: string;
    renderAction?: (reservation: ApiBadgeReservationWithRelations) => ReactNode;
}) {
    return (
        <div className="flex flex-col gap-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {title}
            </p>
            {reservations.length === 0 ? (
                <p className="text-sm text-muted-foreground">{emptyLabel}</p>
            ) : (
                <ul className="flex flex-col gap-1">
                    {reservations.map((reservation) => (
                        <ReservationRow
                            key={reservation.id}
                            reservation={reservation}
                            action={renderAction?.(reservation)}
                        />
                    ))}
                </ul>
            )}
        </div>
    );
}

export default function BadgeOwnerPanel({
    badges,
    reservations,
    onPickup,
    onMarkReturned,
    actionPending,
}: {
    badges: ApiBadgeWithOffice[];
    reservations: ApiBadgeReservationWithRelations[];
    onPickup: (reservation: ApiBadgeReservationWithRelations) => void;
    onMarkReturned: (reservation: ApiBadgeReservationWithRelations) => void;
    actionPending: boolean;
}) {
    const today = format(new Date(), "yyyy-MM-dd");

    return (
        <Card>
            <CardHeader>
                <CardTitle>Badges que je gère</CardTitle>
                <CardDescription>
                    Suivez où se trouvent vos badges et marquez les retraits et retours.
                </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-6">
                {badges.map((badge, index) => {
                    const badgeReservations = reservations.filter(
                        (reservation) => reservation.badgeId === badge.id,
                    );

                    const ongoing =
                        badgeReservations.find(
                            (reservation) => reservation.status === "ongoing",
                        ) ?? null;
                    const upcoming = badgeReservations
                        .filter(
                            (reservation) =>
                                reservation.status === "reserved" &&
                                reservation.endDate >= today,
                        )
                        .sort((a, b) => (a.startDate < b.startDate ? -1 : 1));
                    const past = badgeReservations
                        .filter(
                            (reservation) =>
                                reservation.status === "returned" ||
                                (reservation.status === "reserved" &&
                                    reservation.endDate < today),
                        )
                        .sort((a, b) => (a.startDate > b.startDate ? -1 : 1));

                    const activeToday =
                        upcoming.find((reservation) => reservation.startDate <= today) ?? null;

                    return (
                        <div
                            key={badge.id}
                            className={cn("flex flex-col gap-3", index > 0 && "border-t pt-6")}
                        >
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold">{badge.name}</span>
                                {ongoing ? (
                                    <span className="rounded-full bg-amber-200 px-2 py-0.5 text-xs font-medium text-amber-900">
                                        Avec {ongoing.user?.username ?? "?"}
                                    </span>
                                ) : activeToday ? (
                                    <span className="rounded-full bg-blue-200 px-2 py-0.5 text-xs font-medium text-blue-900">
                                        Réservé aujourd'hui
                                    </span>
                                ) : (
                                    <span className="rounded-full bg-emerald-200 px-2 py-0.5 text-xs font-medium text-emerald-900">
                                        Au bureau
                                    </span>
                                )}
                            </div>

                            {ongoing && (
                                <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-3">
                                    <span className="text-sm">
                                        Emprunté par{" "}
                                        <span className="font-medium">
                                            {ongoing.user?.username ?? "?"}
                                        </span>{" "}
                                        — du {ongoing.startDate} au {ongoing.endDate}.
                                    </span>
                                    <Button
                                        size="sm"
                                        disabled={actionPending}
                                        onClick={() => onMarkReturned(ongoing)}
                                    >
                                        Marquer comme rendu
                                    </Button>
                                </div>
                            )}

                            <ReservationList
                                title="À venir"
                                reservations={upcoming}
                                emptyLabel="Aucune réservation à venir."
                                renderAction={(reservation) =>
                                    ongoing ? null : (
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            disabled={actionPending}
                                            onClick={() => onPickup(reservation)}
                                        >
                                            Marquer comme récupéré
                                        </Button>
                                    )
                                }
                            />
                            <ReservationList
                                title="Passées"
                                reservations={past.slice(0, PAST_LIMIT)}
                                emptyLabel="Aucune réservation passée."
                            />
                            {past.length > PAST_LIMIT && (
                                <p className="text-xs text-muted-foreground">
                                    … et {past.length - PAST_LIMIT} autre
                                    {past.length - PAST_LIMIT > 1 ? "s" : ""}.
                                </p>
                            )}
                        </div>
                    );
                })}
            </CardContent>
        </Card>
    );
}
