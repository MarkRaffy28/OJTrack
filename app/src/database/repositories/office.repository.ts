import { getDatabase } from "@/database";
import { LocalOffice } from "@/types/database.types";

export const officeRepository = {
  async get() {
    const db = await getDatabase();

    return db.getFirstAsync<LocalOffice>(
      "SELECT * FROM offices LIMIT 1"
    );
  },

  async save(office: LocalOffice) {
    const db = await getDatabase();

    await db.runAsync(
      `INSERT OR REPLACE INTO offices (
        id, name, address, contactEmail, contactPhone,
        morningIn, morningOut, afternoonIn, afternoonOut,
        allowSaturdayAttendance, allowSundayAttendance,
        syncedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      office.id,
      office.name,
      office.address,
      office.contactEmail,
      office.contactPhone,
      office.morningIn,
      office.morningOut,
      office.afternoonIn,
      office.afternoonOut,
      office.allowSaturdayAttendance,
      office.allowSundayAttendance,
      office.syncedAt
    );
  },

  async clear() {
    const db = await getDatabase();
    await db.runAsync("DELETE FROM offices");
  },
};
