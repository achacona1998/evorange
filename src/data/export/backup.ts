import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { db } from '@/data/db/client';
import { charges, trips, settings, maintenance } from '@/data/db/schema';

// Nota: API de expo-file-system de SDK recientes (clases File/Paths). Verifica en tu versión.

export async function exportCsv() {
  const all = await db.select().from(trips);
  const rows = ['carga_id,viaje_id,inicio,fin,km,editado'];
  for (const t of all) rows.push([t.chargeId, t.id, new Date(t.startedAt).toISOString(),
    t.endedAt ? new Date(t.endedAt).toISOString() : '', t.distanceKm.toFixed(3), t.edited ? 1 : 0].join(','));
  const f = new File(Paths.cache, 'evorange.csv');
  f.create({ overwrite: true });
  f.write(rows.join('\n'));
  if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(f.uri, { mimeType: 'text/csv' });
}

export async function exportBackup() {
  const data = {
    version: 1,
    charges: await db.select().from(charges),
    trips: await db.select().from(trips),
    settings: await db.select().from(settings),
    maintenance: await db.select().from(maintenance),
  };
  const f = new File(Paths.cache, 'evorange-respaldo.json');
  f.create({ overwrite: true });
  f.write(JSON.stringify(data));
  if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(f.uri, { mimeType: 'application/json' });
}

/** Reemplaza TODOS los datos por los del respaldo. Devuelve false si se cancela o es inválido. */
export async function importBackup(): Promise<boolean> {
  const res = await DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true });
  if (res.canceled || !res.assets?.[0]) return false;
  const text = await new File(res.assets[0].uri).text();
  const d = JSON.parse(text);
  if (d.version !== 1 || !Array.isArray(d.charges) || !Array.isArray(d.trips)) return false;
  await db.delete(trips); await db.delete(charges); await db.delete(settings); await db.delete(maintenance);
  if (d.charges.length) await db.insert(charges).values(d.charges);
  if (d.trips.length) await db.insert(trips).values(d.trips);
  if (d.settings?.length) await db.insert(settings).values(d.settings);
  if (d.maintenance?.length) await db.insert(maintenance).values(d.maintenance);
  return true;
}
