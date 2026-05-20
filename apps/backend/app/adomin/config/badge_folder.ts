import type { HttpContext } from "@adonisjs/core/http";
import { createFolderViewConfig } from "#adomin/create_folder_view_config";
import { createModelViewConfig } from "#adomin/create_model_view_config";
import type {
    AdominRightsCheckConfig,
    AdominRightsCheckFunction,
} from "#adomin/routes/adomin_routes_overrides_and_rights";
import Badge from "#models/badge";
import BadgeReservation from "#models/badge_reservation";

const checkIsBadgeAdmin: AdominRightsCheckFunction = async (ctx: HttpContext) => {
    const user = ctx.auth.user;
    if (!user || !user.hasRights(["EVENT_ADMIN"])) {
        return {
            hasAccess: false,
            errorMessage: "Vous n'avez pas les droits nécessaires pour accéder à cette ressource",
        };
    }

    return { hasAccess: true };
};

const RIGHT_CHECKS: AdominRightsCheckConfig = {
    create: checkIsBadgeAdmin,
    update: checkIsBadgeAdmin,
    delete: checkIsBadgeAdmin,
};

const BADGE_VIEW = createModelViewConfig(() => Badge, {
    label: "Badges",
    icon: "id-badge-2",
    columns: {
        name: {
            type: "string",
            label: "Nom",
        },
        description: {
            type: "string",
            label: "Description",
            multiline: true,
            nullable: true,
        },
        managerName: {
            type: "string",
            label: "Gestionnaire",
        },
        managerEmail: {
            type: "string",
            label: "Email du gestionnaire",
            isEmail: true,
        },
        office: {
            type: "belongsToRelation",
            label: "Bureau de retrait",
            labelFields: ["name"],
            modelName: "Office",
        },
        createdAt: {
            type: "date",
            label: "Créé le",
            subType: "datetime",
            creatable: false,
            editable: false,
        },
        updatedAt: {
            type: "date",
            label: "Mis à jour le",
            subType: "datetime",
            creatable: false,
            editable: false,
        },
    },
    crudlRights: RIGHT_CHECKS,
});

const BADGE_RESERVATION_VIEW = createModelViewConfig(() => BadgeReservation, {
    label: "Réservations de badge",
    icon: "calendar-event",
    // Reservations are created by employees from the app, not from the backoffice.
    staticRights: { create: false },
    columns: {
        badge: {
            type: "belongsToRelation",
            label: "Badge",
            labelFields: ["name"],
            modelName: "Badge",
        },
        startDate: {
            type: "date",
            label: "Date de début",
            subType: "date",
        },
        endDate: {
            type: "date",
            label: "Date de fin",
            subType: "date",
        },
        status: {
            type: "enum",
            label: "Statut",
            options: [
                { label: "Réservé", value: "reserved" },
                { label: "En cours", value: "ongoing" },
                { label: "Rendu", value: "returned" },
                { label: "Annulée", value: "cancelled" },
            ],
        },
        responsibilityAccepted: {
            type: "boolean",
            label: "Accord accepté",
        },
        conditionsAcceptedAt: {
            type: "date",
            label: "Accepté le",
            subType: "datetime",
            nullable: true,
            creatable: false,
            editable: false,
        },
        returnedAt: {
            type: "date",
            label: "Rendu le",
            subType: "datetime",
            nullable: true,
        },
        createdAt: {
            type: "date",
            label: "Créé le",
            subType: "datetime",
            creatable: false,
            editable: false,
        },
        updatedAt: {
            type: "date",
            label: "Mis à jour le",
            subType: "datetime",
            creatable: false,
            editable: false,
        },
    },
    virtualColumns: [
        {
            name: "borrower",
            adomin: {
                type: "string",
                label: "Emprunteur",
            },
            async getter(reservation) {
                return reservation.user?.username ?? `#${reservation.userId}`;
            },
            columnOrderIndex: 1,
        },
    ],
    queryBuilderCallback: (q) => {
        q.preload("user");
    },
    crudlRights: RIGHT_CHECKS,
});

export const BADGES_FOLDER = createFolderViewConfig({
    label: "Badges",
    icon: "key",
    name: "badges-folder",
    views: [BADGE_VIEW, BADGE_RESERVATION_VIEW],
});
