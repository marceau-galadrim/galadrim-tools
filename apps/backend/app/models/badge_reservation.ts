import type { BadgeReservationStatus } from "@galadrim-tools/shared";
import { BaseModel, belongsTo, column } from "@adonisjs/lucid/orm";
import type { BelongsTo } from "@adonisjs/lucid/types/relations";
import type { DateTime } from "luxon";
import Badge from "./badge.js";
import User from "./user.js";

export default class BadgeReservation extends BaseModel {
    @column({ isPrimary: true })
    declare id: number;

    @column()
    declare badgeId: number;

    @belongsTo(() => Badge)
    declare badge: BelongsTo<typeof Badge>;

    @column()
    declare userId: number;

    @belongsTo(() => User)
    declare user: BelongsTo<typeof User>;

    @column.date()
    declare startDate: DateTime;

    @column.date()
    declare endDate: DateTime;

    @column()
    declare status: BadgeReservationStatus;

    @column()
    declare responsibilityAccepted: boolean;

    @column.dateTime()
    declare conditionsAcceptedAt: DateTime | null;

    @column()
    declare agreementPdfPath: string | null;

    @column.dateTime()
    declare pickupNotifiedAt: DateTime | null;

    @column.dateTime()
    declare returnNotifiedAt: DateTime | null;

    @column.date()
    declare lastOverdueReminderOn: DateTime | null;

    @column.dateTime()
    declare returnedAt: DateTime | null;

    @column.dateTime({ autoCreate: true })
    declare createdAt: DateTime;

    @column.dateTime({ autoCreate: true, autoUpdate: true })
    declare updatedAt: DateTime;
}
