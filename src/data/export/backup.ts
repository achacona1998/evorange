import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import * as DocumentPicker from "expo-document-picker";
import { db } from "@/data/db/client";
import { charges, trips, settings, maintenance } from "@/data/db/schema";

export async function exportCsv() {
  const all = await db.select().from(trips);
  const rows = ["carga_id,viaje_id,inicio,fin,km,editado,peso_kg,marcha,bandas"];
  for (const t of all)
    rows.push(
      [
        t.chargeId,
        t.id,
        new Date(t.startedAt).toISOString(),
        t.endedAt ? new Date(t.endedAt).toISOString() : "",
        t.distanceKm.toFixed(3),
        t.edited ? 1 : 0,
        t.weightKg ?? "",
        t.gear ? `"${t.gear}"` : "",
        t.speedBands ? `"${t.speedBands.replace(/"/g, '""')}"` : "",
      ].join(","),
    );
  const f = new File(Paths.cache, "evorange.csv");
  f.create({ overwrite: true });
  f.write(rows.join("\n"));
  if (await Sharing.isAvailableAsync())
    await Sharing.shareAsync(f.uri, { mimeType: "text/csv" });
}

export async function exportChargesCsv() {
  const all = await db.select().from(charges);
  const rows = ["carga_id,inicio,fin,barras_inicio,barras_fin,km_total"];
  for (const c of all)
    rows.push(
      [
        c.id,
        new Date(c.startedAt).toISOString(),
        c.closedAt ? new Date(c.closedAt).toISOString() : "",
        c.levelStartBars ?? "",
        c.levelEndBars ?? "",
        c.kmTotal.toFixed(3),
      ].join(","),
    );
  const f = new File(Paths.cache, "evorange-cargas.csv");
  f.create({ overwrite: true });
  f.write(rows.join("\n"));
  if (await Sharing.isAvailableAsync())
    await Sharing.shareAsync(f.uri, { mimeType: "text/csv" });
}

export async function exportBackup() {
  const data = {
    version: 1,
    charges: await db.select().from(charges),
    trips: await db.select().from(trips),
    settings: await db.select().from(settings),
    maintenance: await db.select().from(maintenance),
  };
  const f = new File(Paths.cache, "evorange-respaldo.json");
  f.create({ overwrite: true });
  f.write(JSON.stringify(data));
  if (await Sharing.isAvailableAsync())
    await Sharing.shareAsync(f.uri, { mimeType: "application/json" });
}

type Backup = {
  version: number;
  charges: (typeof charges.$inferInsert)[];
  trips: (typeof trips.$inferInsert)[];
  settings: (typeof settings.$inferInsert)[];
  maintenance: (typeof maintenance.$inferInsert)[];
};

/** Valida la forma e integridad del respaldo antes de tocar la base de datos. */
function isValidBackup(d: unknown): d is Backup {
  if (typeof d !== "object" || d === null) return false;
  const o = d as Record<string, unknown>;
  if (o.version !== 1) return false;
  if (!Array.isArray(o.charges) || !Array.isArray(o.trips)) return false;
  const chargeList = o.charges as Record<string, unknown>[];
  const chargeIds = new Set(chargeList.map((c) => c.id));
  const chargesOk = chargeList.every(
    (c) => typeof c.startedAt === "number" && typeof c.kmTotal === "number",
  );
  const tripsOk = (o.trips as Record<string, unknown>[]).every(
    (t) => typeof t.chargeId === "number" && chargeIds.has(t.chargeId),
  );
  return chargesOk && tripsOk;
}

/** Reemplaza TODOS los datos por los del respaldo. Devuelve false si se cancela o es inválido. */
export async function importBackup(): Promise<boolean> {
  const res = await DocumentPicker.getDocumentAsync({
    type: "application/json",
    copyToCacheDirectory: true,
  });
  if (res.canceled || !res.assets?.[0]) return false;
  const text = await new File(res.assets[0].uri).text();
  let d: unknown;
  try {
    d = JSON.parse(text);
  } catch {
    return false;
  }
  if (!isValidBackup(d)) return false;
  await db.transaction(async (tx) => {
    await tx.delete(trips);
    await tx.delete(charges);
    await tx.delete(settings);
    await tx.delete(maintenance);
    if (d.charges.length) await tx.insert(charges).values(d.charges);
    if (d.trips.length) await tx.insert(trips).values(d.trips);
    if (d.settings.length) await tx.insert(settings).values(d.settings);
    if (d.maintenance.length)
      await tx.insert(maintenance).values(d.maintenance);
  });
  return true;
}
