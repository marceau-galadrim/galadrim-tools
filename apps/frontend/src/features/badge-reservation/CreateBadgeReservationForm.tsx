import type { FormEvent } from "react";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    type ApiBadgeWithOffice,
    badgeReservationsQueryOptions,
    useCreateBadgeReservationMutation,
} from "@/integrations/backend/badge-reservations";
import { errorMessage } from "@/lib/errors";

const AGREEMENT_TEXT =
    "En réservant ce badge, je reconnais en être personnellement responsable pendant toute la durée de l'emprunt. Je m'engage à ne pas le prêter à un tiers, à le restituer au gestionnaire à la date de fin prévue, et à signaler immédiatement toute perte, vol ou détérioration. En cas de perte ou de vol, je m'engage à assumer les frais de remplacement du badge.";

export default function CreateBadgeReservationForm({
    badges,
    meOfficeId,
}: {
    badges: ApiBadgeWithOffice[];
    meOfficeId: number | null;
}) {
    const today = useMemo(() => format(new Date(), "yyyy-MM-dd"), []);

    const [badgeId, setBadgeId] = useState<number | null>(badges[0]?.id ?? null);
    const [startDate, setStartDate] = useState(today);
    const [endDate, setEndDate] = useState(today);
    const [accepted, setAccepted] = useState(false);

    const createMutation = useCreateBadgeReservationMutation();

    const selectedBadge = badges.find((badge) => badge.id === badgeId) ?? null;
    const canReserveSelected =
        selectedBadge !== null && meOfficeId !== null && meOfficeId === selectedBadge.officeId;

    const datesValid = startDate >= today && endDate >= startDate;
    const canSubmit = canReserveSelected && accepted && datesValid && !createMutation.isPending;

    const badgeReservationsQuery = useQuery({
        ...badgeReservationsQueryOptions({ badgeId: badgeId ?? undefined }),
        enabled: badgeId !== null,
    });

    const upcomingReservations = (badgeReservationsQuery.data ?? [])
        .filter(
            (reservation) =>
                (reservation.status === "reserved" || reservation.status === "ongoing") &&
                reservation.endDate >= today,
        )
        .sort((a, b) => (a.startDate < b.startDate ? -1 : 1));

    const handleSubmit = (event: FormEvent) => {
        event.preventDefault();
        if (!canSubmit || badgeId === null) return;

        const promise = createMutation.mutateAsync({
            badgeId,
            startDate,
            endDate,
            responsibilityAccepted: accepted,
        });

        toast.promise(promise, {
            loading: "Réservation du badge…",
            success: (data) => data.message,
            error: (error) => errorMessage(error, "Impossible de réserver le badge"),
        });

        promise.then(() => setAccepted(false)).catch(() => {});
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Réserver un badge</CardTitle>
                <CardDescription>
                    Réservez le badge d'accès pour la période de votre déplacement.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="badge">Badge</Label>
                        <select
                            id="badge"
                            className="h-9 rounded-md border bg-background px-3 text-sm"
                            value={badgeId ?? ""}
                            onChange={(event) => setBadgeId(Number(event.target.value))}
                        >
                            {badges.map((badge) => {
                                const label = badge.office
                                    ? `${badge.office.name} — ${badge.name}`
                                    : badge.name;
                                return (
                                    <option key={badge.id} value={badge.id}>
                                        {label}
                                    </option>
                                );
                            })}
                        </select>
                    </div>

                    {selectedBadge && (
                        <p className="text-sm text-muted-foreground">
                            {selectedBadge.description ?? "—"} · Gestionnaire :{" "}
                            {selectedBadge.managerName}
                        </p>
                    )}

                    <div className="flex flex-wrap gap-4">
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="startDate">Date de début</Label>
                            <Input
                                id="startDate"
                                type="date"
                                min={today}
                                value={startDate}
                                onChange={(event) => setStartDate(event.target.value)}
                            />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="endDate">Date de fin</Label>
                            <Input
                                id="endDate"
                                type="date"
                                min={startDate}
                                value={endDate}
                                onChange={(event) => setEndDate(event.target.value)}
                            />
                        </div>
                    </div>

                    {!datesValid && (
                        <p className="text-sm text-destructive">
                            La date de fin doit être après ou égale à la date de début, et la
                            période ne peut pas être dans le passé.
                        </p>
                    )}

                    {upcomingReservations.length > 0 && (
                        <div className="rounded-md border p-3">
                            <p className="text-sm font-medium">Périodes déjà réservées</p>
                            <ul className="mt-1 flex flex-col gap-0.5 text-sm text-muted-foreground">
                                {upcomingReservations.map((reservation) => (
                                    <li key={reservation.id}>
                                        du {reservation.startDate} au {reservation.endDate}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    <label className="flex items-start gap-2 rounded-md border p-3 text-sm">
                        <input
                            type="checkbox"
                            className="mt-0.5"
                            checked={accepted}
                            onChange={(event) => setAccepted(event.target.checked)}
                        />
                        <span>{AGREEMENT_TEXT}</span>
                    </label>

                    {selectedBadge && !canReserveSelected && (
                        <p className="text-sm text-destructive">
                            Seuls les employés du bureau gérant ce badge peuvent le réserver.
                        </p>
                    )}

                    <div>
                        <Button type="submit" disabled={!canSubmit}>
                            Réserver le badge
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}
