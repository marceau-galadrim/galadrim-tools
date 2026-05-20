import { addDays, differenceInCalendarDays, format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type {
    ApiBadgeReservationWithRelations,
    ApiBadgeWithOffice,
} from "@/integrations/backend/badge-reservations";
import { cn } from "@/lib/utils";

const WINDOW_DAYS = 30;
const TICKS = Array.from({ length: WINDOW_DAYS / 7 + 1 }, (_, index) => index * 7);

export default function BadgeTimeline({
    badges,
    reservations,
}: {
    badges: ApiBadgeWithOffice[];
    reservations: ApiBadgeReservationWithRelations[];
}) {
    const windowStart = new Date();
    windowStart.setHours(0, 0, 0, 0);

    const activeReservations = reservations.filter(
        (reservation) => reservation.status === "reserved" || reservation.status === "ongoing",
    );

    return (
        <Card>
            <CardHeader>
                <CardTitle>Disponibilité des badges</CardTitle>
                <CardDescription>
                    Réservations sur les {WINDOW_DAYS} prochains jours.
                </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
                <div className="relative ml-32 h-5 text-xs text-muted-foreground">
                    {TICKS.map((day, index) => (
                        <span
                            key={day}
                            className="absolute whitespace-nowrap"
                            style={{
                                left: `${(day / WINDOW_DAYS) * 100}%`,
                                transform:
                                    index === TICKS.length - 1 ? "translateX(-100%)" : undefined,
                            }}
                        >
                            {format(addDays(windowStart, day), "d MMM", { locale: fr })}
                        </span>
                    ))}
                </div>

                {badges.map((badge) => {
                    const badgeReservations = activeReservations.filter(
                        (reservation) => reservation.badgeId === badge.id,
                    );

                    return (
                        <div key={badge.id} className="flex items-center gap-2">
                            <div
                                className="w-32 shrink-0 truncate text-sm font-medium"
                                title={badge.name}
                            >
                                {badge.name}
                            </div>
                            <div className="relative h-7 flex-1 rounded bg-muted">
                                {badgeReservations.map((reservation) => {
                                    const startOffset = differenceInCalendarDays(
                                        parseISO(reservation.startDate),
                                        windowStart,
                                    );
                                    const endOffset =
                                        differenceInCalendarDays(
                                            parseISO(reservation.endDate),
                                            windowStart,
                                        ) + 1;

                                    const start = Math.max(startOffset, 0);
                                    const end = Math.min(endOffset, WINDOW_DAYS);
                                    if (end <= start) return null;

                                    const isMine = reservation.isMine ?? false;
                                    const label = reservation.user?.username ?? "Réservé";

                                    return (
                                        <div
                                            key={reservation.id}
                                            className={cn(
                                                "absolute inset-y-1 flex items-center overflow-hidden rounded px-1.5 text-xs font-medium text-white",
                                                isMine ? "bg-blue-500" : "bg-slate-500",
                                            )}
                                            style={{
                                                left: `${(start / WINDOW_DAYS) * 100}%`,
                                                width: `${((end - start) / WINDOW_DAYS) * 100}%`,
                                            }}
                                            title={`${label} · du ${reservation.startDate} au ${reservation.endDate}`}
                                        >
                                            <span className="truncate">{label}</span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}

                <div className="ml-32 flex gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm bg-blue-500" />
                        Vos réservations
                    </span>
                    <span className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm bg-slate-500" />
                        Autres employés
                    </span>
                </div>
            </CardContent>
        </Card>
    );
}
