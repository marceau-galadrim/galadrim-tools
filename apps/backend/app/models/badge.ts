import { BaseModel, belongsTo, column, hasMany } from "@adonisjs/lucid/orm";
import type { BelongsTo, HasMany } from "@adonisjs/lucid/types/relations";
import type { DateTime } from "luxon";
import BadgeReservation from "./badge_reservation.js";
import Office from "./office.js";

export default class Badge extends BaseModel {
    @column({ isPrimary: true })
    declare id: number;

    @column()
    declare name: string;

    @column()
    declare description: string | null;

    @column()
    declare managerName: string;

    @column()
    declare managerEmail: string;

    @column()
    declare officeId: number;

    @belongsTo(() => Office)
    declare office: BelongsTo<typeof Office>;

    @hasMany(() => BadgeReservation)
    declare reservations: HasMany<typeof BadgeReservation>;

    @column.dateTime({ autoCreate: true })
    declare createdAt: DateTime;

    @column.dateTime({ autoCreate: true, autoUpdate: true })
    declare updatedAt: DateTime;
}
