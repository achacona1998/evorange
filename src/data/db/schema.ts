import { sqliteTable, integer, real, text } from "drizzle-orm/sqlite-core";

export const charges = sqliteTable("charges", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  startedAt: integer("started_at").notNull(),
  closedAt: integer("closed_at"),
  levelStartBars: integer("level_start_bars"),
  levelEndBars: integer("level_end_bars"),
  kmTotal: real("km_total").notNull().default(0),
  firedThresholds: text("fired_thresholds").notNull().default("[]"),
});

export const trips = sqliteTable("trips", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  chargeId: integer("charge_id")
    .notNull()
    .references(() => charges.id),
  startedAt: integer("started_at").notNull(),
  endedAt: integer("ended_at"),
  distanceKm: real("distance_km").notNull().default(0),
  maxSpeedKmh: real("max_speed_kmh").notNull().default(0),
  edited: integer("edited", { mode: "boolean" }).notNull().default(false),
  weightKg: real("weight_kg"),
  gear: text("gear"),
  speedBands: text("speed_bands"),
});

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const maintenance = sqliteTable("maintenance", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  intervalKm: real("interval_km").notNull(),
  // Intervalo por tiempo (días). `null` = la tarea no se controla por fecha.
  intervalDays: real("interval_days"),
  lastDoneKm: real("last_done_km").notNull().default(0),
  // Marca de la última vez que se hizo (para el intervalo por tiempo).
  lastDoneAt: integer("last_done_at"),
});

export const calibrations = sqliteTable("calibrations", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  at: integer("at").notNull(),
  chargeId: integer("charge_id"),
  kmCycle: real("km_cycle").notNull(),
  fractionUsed: real("fraction_used").notNull(),
  rangeResult: real("range_result").notNull(),
  weightKg: real("weight_kg"),
  gear: text("gear"),
});
