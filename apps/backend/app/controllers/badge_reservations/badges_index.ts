import Badge from "#models/badge";
import type { HttpContext } from "@adonisjs/core/http";

export const badgesIndex = async (_ctx: HttpContext) => {
    const badges = await Badge.query().preload("office").orderBy("name", "asc");
    return badges;
};
