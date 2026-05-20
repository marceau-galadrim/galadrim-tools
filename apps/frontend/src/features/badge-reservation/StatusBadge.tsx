import type { BadgeReservationStatus } from "@galadrim-tools/shared";

import { cn } from "@/lib/utils";

const STATUS_LABELS: Record<BadgeReservationStatus, string> = {
    reserved: "Réservé",
    ongoing: "En cours",
    returned: "Rendu",
    cancelled: "Annulée",
};

const STATUS_CLASSES: Record<BadgeReservationStatus, string> = {
    reserved: "bg-blue-200 text-blue-900",
    ongoing: "bg-amber-200 text-amber-900",
    returned: "bg-emerald-200 text-emerald-900",
    cancelled: "bg-slate-200 text-slate-900",
};

export default function StatusBadge({ status }: { status: BadgeReservationStatus }) {
    return (
        <span
            className={cn("rounded-full px-2 py-0.5 text-xs font-medium", STATUS_CLASSES[status])}
        >
            {STATUS_LABELS[status]}
        </span>
    );
}
