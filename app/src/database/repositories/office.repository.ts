import { getDatabase } from "@/database";
import { Office } from "@/schemas/office.schema";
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
        morningIn, morningOut, afternoonIn, afternoonOut, overtimeCutoff, overtimeMinutes,
        allowSaturdayAttendance, allowSundayAttendance,
        syncedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      office.id,
      office.name,
      office.address,
      office.contactEmail,
      office.contactPhone,
      office.morningIn,
      office.morningOut,
      office.afternoonIn,
      office.afternoonOut,
      office.overtimeCutoff,
      office.overtimeMinutes,
      office.allowSaturdayAttendance,
      office.allowSundayAttendance,
      office.syncedAt
    );
  },

  async saveFromServer(office: Office) {
    await this.save({
      id: 1,
      name: office.name,
      address: office.address,
      contactEmail: office.contactEmail,
      contactPhone: office.contactPhone,
      morningIn: office.morningIn,
      morningOut: office.morningOut,
      afternoonIn: office.afternoonIn,
      afternoonOut: office.afternoonOut,
      overtimeCutoff: office.overtimeCutoff,
      overtimeMinutes: office.overtimeMinutes ?? 15,
      allowSaturdayAttendance: Number(office.allowSaturdayAttendance),
      allowSundayAttendance: Number(office.allowSundayAttendance),
      syncedAt: new Date().toISOString(),
    });
  },

  async clear() {
    const db = await getDatabase();
    await db.runAsync("DELETE FROM offices");
  },
};
