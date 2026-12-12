import * as SQLite from "expo-sqlite";

import { DATABASE_NAME } from "@/constants/database.constants";
import { useAppStore } from "@/store/app.store";
import { useSnackbarStore } from "@/store/snackbar.store";
import { runMigrations } from "./migrations";

let db: SQLite.SQLiteDatabase | null = null;
let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export const getDatabase = async () => {
  if (db) return db;

  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync(DATABASE_NAME)
      .then(async (database) => {
        await database.execAsync(`
          PRAGMA journal_mode = WAL;
          PRAGMA foreign_keys = ON;
        `);

        await runMigrations(database);

        useAppStore.getState().setOfflineAttendanceAvailable(true);

        console.log("SQLite database initialized successfully");

        db = database;

        return database;
      })
      .catch((error) => {
        dbPromise = null;

        useSnackbarStore
          .getState()
          .showSnackbar("Failed to initialize local database.", "error", 10000);

        console.error("Database initialization failed:", error);

        throw error;
      });
  }

  return dbPromise;
};
