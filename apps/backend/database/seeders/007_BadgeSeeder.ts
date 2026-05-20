import Badge from "#models/badge";
import Office from "#models/office";
import { BaseSeeder } from "@adonisjs/lucid/seeders";

export default class BadgeSeeder extends BaseSeeder {
    public static environment = ["development"];

    public async run() {
        // Ensure the Nantes office exists. It is also created by the room planner
        // seeder, but doing it here keeps this seeder order-independent.
        const nantes = await Office.updateOrCreate(
            { id: 2 },
            {
                id: 2,
                name: "Nantes",
                address: "10 Rue Voltaire, 44000 Nantes",
                lat: 47.21262729,
                lng: -1.56422644,
            },
        );

        await Badge.updateOrCreateMany("id", [
            {
                id: 1,
                name: "Badge d'accès Paris",
                description: "Accès au bureau de Paris",
                // TODO: replace with the real badge manager before production use
                managerName: "Marceau Lafargue",
                managerEmail: "marceau.galadrim+manager@gmail.com",
                officeId: nantes.id,
            },
        ]);
    }
}
