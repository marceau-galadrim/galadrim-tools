import { classifyReminders, rangesOverlap } from "#services/badge_helpers";
import { test } from "@japa/runner";
import { DateTime } from "luxon";

const d = (iso: string) => DateTime.fromISO(iso);

test.group("Badge helpers — rangesOverlap", () => {
    test("detects overlapping ranges", ({ assert }) => {
        assert.isTrue(
            rangesOverlap(d("2026-05-10"), d("2026-05-15"), d("2026-05-12"), d("2026-05-20")),
        );
    });

    test("treats touching ranges as overlapping (inclusive bounds)", ({ assert }) => {
        assert.isTrue(
            rangesOverlap(d("2026-05-10"), d("2026-05-15"), d("2026-05-15"), d("2026-05-20")),
        );
    });

    test("treats disjoint ranges as not overlapping", ({ assert }) => {
        assert.isFalse(
            rangesOverlap(d("2026-05-10"), d("2026-05-15"), d("2026-05-16"), d("2026-05-20")),
        );
    });
});

test.group("Badge helpers — classifyReminders", () => {
    const base = {
        pickupNotifiedAt: null,
        returnNotifiedAt: null,
        lastOverdueReminderOn: null,
    };

    test("reminds to pick up a reserved badge from its start date", ({ assert }) => {
        const kinds = classifyReminders(
            { ...base, status: "reserved", startDate: d("2026-05-20"), endDate: d("2026-05-25") },
            d("2026-05-20"),
        );
        assert.deepEqual(kinds, ["pickup"]);
    });

    test("does not repeat the pickup reminder once sent", ({ assert }) => {
        const kinds = classifyReminders(
            {
                ...base,
                status: "reserved",
                startDate: d("2026-05-20"),
                endDate: d("2026-05-25"),
                pickupNotifiedAt: d("2026-05-20"),
            },
            d("2026-05-21"),
        );
        assert.deepEqual(kinds, []);
    });

    test("catches up on a pickup day missed while the server was down", ({ assert }) => {
        const kinds = classifyReminders(
            { ...base, status: "reserved", startDate: d("2026-05-20"), endDate: d("2026-05-25") },
            d("2026-05-22"),
        );
        assert.deepEqual(kinds, ["pickup"]);
    });

    test("does not remind to return a badge that was never picked up", ({ assert }) => {
        const kinds = classifyReminders(
            {
                ...base,
                status: "reserved",
                startDate: d("2026-05-20"),
                endDate: d("2026-05-25"),
                pickupNotifiedAt: d("2026-05-20"),
            },
            d("2026-05-27"),
        );
        assert.deepEqual(kinds, []);
    });

    test("reminds to return an ongoing badge on its end date", ({ assert }) => {
        const kinds = classifyReminders(
            { ...base, status: "ongoing", startDate: d("2026-05-20"), endDate: d("2026-05-25") },
            d("2026-05-25"),
        );
        assert.deepEqual(kinds, ["return"]);
    });

    test("does not remind an ongoing badge before its end date", ({ assert }) => {
        const kinds = classifyReminders(
            { ...base, status: "ongoing", startDate: d("2026-05-20"), endDate: d("2026-05-25") },
            d("2026-05-22"),
        );
        assert.deepEqual(kinds, []);
    });

    test("reminds daily once an ongoing badge is overdue", ({ assert }) => {
        const kinds = classifyReminders(
            {
                ...base,
                status: "ongoing",
                startDate: d("2026-05-20"),
                endDate: d("2026-05-25"),
                returnNotifiedAt: d("2026-05-25"),
            },
            d("2026-05-27"),
        );
        assert.deepEqual(kinds, ["overdue"]);
    });

    test("does not send the overdue reminder twice on the same day", ({ assert }) => {
        const kinds = classifyReminders(
            {
                ...base,
                status: "ongoing",
                startDate: d("2026-05-20"),
                endDate: d("2026-05-25"),
                returnNotifiedAt: d("2026-05-25"),
                lastOverdueReminderOn: d("2026-05-27"),
            },
            d("2026-05-27"),
        );
        assert.deepEqual(kinds, []);
    });

    test("returns nothing for a returned reservation", ({ assert }) => {
        const kinds = classifyReminders(
            { ...base, status: "returned", startDate: d("2026-05-20"), endDate: d("2026-05-25") },
            d("2026-05-27"),
        );
        assert.deepEqual(kinds, []);
    });
});
