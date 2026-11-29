import type {CodexBackupEnvelope, MysteryPhoto, SerializedMysteryPhoto} from '@/src/types';
import {codexDb, type CodexDatabase} from './codexDb';

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to encode blob as data URL'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('FileReader error'));
    reader.readAsDataURL(blob);
  });
}

function dataUrlToBlob(dataUrl: string, mimeType: string): Blob {
  const parts = dataUrl.split(',');
  if (parts.length < 2) {
    throw new Error('Invalid photo data URL in backup');
  }
  const binary = atob(parts[1]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], {type: mimeType || 'application/octet-stream'});
}

export async function exportCodexBackup(
  db: CodexDatabase = codexDb,
): Promise<CodexBackupEnvelope> {
  const [
    secretStates,
    counterStates,
    mysteryEntries,
    rawPhotos,
    trophyStates,
    quizProgress,
    preferences,
  ] = await Promise.all([
    db.secretStates.toArray(),
    db.counterStates.toArray(),
    db.mysteryEntries.toArray(),
    db.mysteryPhotos.toArray(),
    db.trophyStates.toArray(),
    db.quizProgress.toArray(),
    db.preferences.toArray(),
  ]);

  const mysteryPhotos: SerializedMysteryPhoto[] = await Promise.all(
    rawPhotos.map(async (photo) => ({
      id: photo.id,
      mysteryId: photo.mysteryId,
      dataUrl: await blobToDataUrl(photo.blob),
      mimeType: photo.mimeType,
      caption: photo.caption,
      createdAt: photo.createdAt,
    })),
  );

  return {
    schemaVersion: 1,
    app: 'gta-vi-codex',
    exportedAt: new Date().toISOString(),
    data: {
      secretStates,
      counterStates,
      mysteryEntries,
      mysteryPhotos,
      trophyStates,
      quizProgress,
      preferences,
    },
  };
}

export function validateBackupEnvelope(input: unknown): input is CodexBackupEnvelope {
  if (!input || typeof input !== 'object') return false;
  const candidate = input as Partial<CodexBackupEnvelope>;
  if (candidate.schemaVersion !== 1 || candidate.app !== 'gta-vi-codex') return false;
  if (!candidate.data || typeof candidate.data !== 'object') return false;
  const d = candidate.data;
  return (
    Array.isArray(d.secretStates) &&
    Array.isArray(d.counterStates) &&
    Array.isArray(d.mysteryEntries) &&
    Array.isArray(d.mysteryPhotos) &&
    Array.isArray(d.trophyStates) &&
    Array.isArray(d.quizProgress) &&
    Array.isArray(d.preferences)
  );
}

export async function importCodexBackup(
  rawInput: unknown,
  db: CodexDatabase = codexDb,
): Promise<{restoredCount: number}> {
  if (!validateBackupEnvelope(rawInput)) {
    throw new Error('INVALID_BACKUP_FORMAT');
  }
  const {data} = rawInput;
  const photos: MysteryPhoto[] = data.mysteryPhotos.map((p) => ({
    id: p.id,
    mysteryId: p.mysteryId,
    blob: dataUrlToBlob(p.dataUrl, p.mimeType),
    mimeType: p.mimeType,
    caption: p.caption,
    createdAt: p.createdAt,
  }));

  await db.transaction(
    'rw',
    [
      db.secretStates,
      db.counterStates,
      db.mysteryEntries,
      db.mysteryPhotos,
      db.trophyStates,
      db.quizProgress,
      db.preferences,
    ],
    async () => {
      await Promise.all([
        db.secretStates.clear(),
        db.counterStates.clear(),
        db.mysteryEntries.clear(),
        db.mysteryPhotos.clear(),
        db.trophyStates.clear(),
        db.quizProgress.clear(),
        db.preferences.clear(),
      ]);
      if (data.secretStates.length) await db.secretStates.bulkPut(data.secretStates);
      if (data.counterStates.length) await db.counterStates.bulkPut(data.counterStates);
      if (data.mysteryEntries.length) await db.mysteryEntries.bulkPut(data.mysteryEntries);
      if (photos.length) await db.mysteryPhotos.bulkPut(photos);
      if (data.trophyStates.length) await db.trophyStates.bulkPut(data.trophyStates);
      if (data.quizProgress.length) await db.quizProgress.bulkPut(data.quizProgress);
      if (data.preferences.length) await db.preferences.bulkPut(data.preferences);
    },
  );

  const restoredCount =
    data.secretStates.length +
    data.counterStates.length +
    data.mysteryEntries.length +
    photos.length +
    data.trophyStates.length +
    data.quizProgress.length;

  return {restoredCount};
}
