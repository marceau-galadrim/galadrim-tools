import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { meQueryOptions } from "@/integrations/backend/auth";
import {
    type ApiBadgeReservationWithRelations,
    badgeReservationsQueryOptions,
    badgesQueryOptions,
    useCancelBadgeReservationMutation,
    useMarkBadgePickedUpMutation,
    useMarkBadgeReturnedMutation,
} from "@/integrations/backend/badge-reservations";
import { errorMessage } from "@/lib/errors";
import BadgeOwnerPanel from "./BadgeOwnerPanel";
import BadgeTimeline from "./BadgeTimeline";
import CreateBadgeReservationForm from "./CreateBadgeReservationForm";
import StatusBadge from "./StatusBadge";

export default function BadgeReservationPage() {
    const meQuery = useQuery(meQueryOptions());
    const badgesQuery = useQuery(badgesQueryOptions());
    const myReservationsQuery = useQuery(badgeReservationsQueryOptions({ mine: true }));
    const allReservationsQuery = useQuery(badgeReservationsQueryOptions());

    const pickupMutation = useMarkBadgePickedUpMutation();
    const markReturnedMutation = useMarkBadgeReturnedMutation();
    const cancelMutation = useCancelBadgeReservationMutation();

    const today = format(new Date(), "yyyy-MM-dd");
    const badges = badgesQuery.data ?? [];
    const myReservations = myReservationsQuery.data ?? [];
    const allReservations = allReservationsQuery.data ?? [];
    const meEmail = meQuery.data?.email ?? null;
    const ownedBadges = meEmail
        ? badges.filter((badge) => badge.managerEmail.toLowerCase() === meEmail.toLowerCase())
        : [];
    const mutationPending =
        pickupMutation.isPending || markReturnedMutation.isPending || cancelMutation.isPending;

    const handlePickup = (reservation: ApiBadgeReservationWithRelations) => {
        toast.promise(pickupMutation.mutateAsync(reservation.id), {
            loading: "Mise à jour…",
            success: (data) => data.message,
            error: (error) => errorMessage(error, "Une erreur est survenue"),
        });
    };

    const handleMarkReturned = (reservation: ApiBadgeReservationWithRelations) => {
        toast.promise(markReturnedMutation.mutateAsync(reservation.id), {
            loading: "Mise à jour…",
            success: (data) => data.message,
            error: (error) => errorMessage(error, "Une erreur est survenue"),
        });
    };

    const handleCancel = (reservation: ApiBadgeReservationWithRelations) => {
        toast.promise(cancelMutation.mutateAsync(reservation.id), {
            loading: "Annulation…",
            success: (data) => data.message,
            error: (error) => errorMessage(error, "Une erreur est survenue"),
        });
    };

    return (
        <div className="flex h-full w-full flex-col gap-6 overflow-auto p-6">
            <div>
                <h1 className="text-2xl font-semibold">Réservation de badge</h1>
                <p className="text-muted-foreground">
                    Empruntez le badge d'accès au bureau de Paris pour vos déplacements.
                </p>
            </div>

            {badgesQuery.isLoading || meQuery.isLoading ? (
                <p className="text-muted-foreground">Chargement…</p>
            ) : badges.length === 0 ? (
                <p className="text-muted-foreground">Aucun badge n'est disponible.</p>
            ) : (
                <CreateBadgeReservationForm
                    badges={badges}
                    meOfficeId={meQuery.data?.officeId ?? null}
                />
            )}

            {badges.length > 0 && (
                <BadgeTimeline badges={badges} reservations={allReservations} />
            )}

            <Card>
                <CardHeader>
                    <CardTitle>Mes réservations</CardTitle>
                    <CardDescription>
                        Pensez à marquer le badge comme rendu une fois restitué au gestionnaire.
                    </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                    {myReservationsQuery.isLoading ? (
                        <p className="text-muted-foreground">Chargement…</p>
                    ) : myReservations.length === 0 ? (
                        <p className="text-muted-foreground">Vous n'avez aucune réservation.</p>
                    ) : (
                        myReservations.map((reservation) => {
                            const startsInFuture = reservation.startDate > today;
                            const isOverdue =
                                reservation.status === "ongoing" && reservation.endDate < today;

                            return (
                                <div
                                    key={reservation.id}
                                    className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3"
                                >
                                    <div className="flex flex-col gap-1">
                                        <div className="flex items-center gap-2">
                                            <span className="font-medium">
                                                {reservation.badge?.name ?? "Badge"}
                                            </span>
                                            <StatusBadge status={reservation.status} />
                                            {isOverdue && (
                                                <span className="rounded-full bg-red-200 px-2 py-0.5 text-xs font-medium text-red-900">
                                                    En retard
                                                </span>
                                            )}
                                        </div>
                                        <span className="text-sm text-muted-foreground">
                                            du {reservation.startDate} au {reservation.endDate}
                                        </span>
                                    </div>

                                    {reservation.status === "reserved" && (
                                        <div className="flex gap-2">
                                            {startsInFuture && (
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    disabled={mutationPending}
                                                    onClick={() => handleCancel(reservation)}
                                                >
                                                    Annuler
                                                </Button>
                                            )}
                                            <Button
                                                size="sm"
                                                disabled={mutationPending}
                                                onClick={() => handlePickup(reservation)}
                                            >
                                                Marquer comme récupéré
                                            </Button>
                                        </div>
                                    )}

                                    {reservation.status === "ongoing" && (
                                        <Button
                                            size="sm"
                                            disabled={mutationPending}
                                            onClick={() => handleMarkReturned(reservation)}
                                        >
                                            Marquer comme rendu
                                        </Button>
                                    )}
                                </div>
                            );
                        })
                    )}
                </CardContent>
            </Card>

            {ownedBadges.length > 0 && (
                <BadgeOwnerPanel
                    badges={ownedBadges}
                    reservations={allReservations}
                    onPickup={handlePickup}
                    onMarkReturned={handleMarkReturned}
                    actionPending={mutationPending}
                />
            )}
        </div>
    );
}
