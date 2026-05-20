import { createFileRoute, redirect } from "@tanstack/react-router";

import BadgeReservationPage from "@/features/badge-reservation/BadgeReservationPage";
import { meQueryOptions } from "@/integrations/backend/auth";

export const Route = createFileRoute("/badges")({
    beforeLoad: async ({ context, location }) => {
        try {
            await context.queryClient.ensureQueryData(meQueryOptions());
        } catch {
            throw redirect({
                to: "/login",
                search: { redirect: location.href },
            });
        }
    },
    component: BadgeReservationPage,
});
