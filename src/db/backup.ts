import type {BackupEnvelope, MysteryPhotoRecord, SerializedMysteryPhoto} from '../types/codex';
import {codexDb} from './codexDb';

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read blob'));
    reader.readAsDataURL(blob);
  });
}

async function dataUrlToBlob(dataUrl: string, fallbackMime: string): Promise<Blob> {
  const commaIndex = dataUrl.indexOf(',');
  if (commaIndex === -1) {
    return new Blob([], {type: fallbackMime});
  }
  const header = dataUrl.slice(0, commaIndex);
  const base64 = dataUrl.slice(commaIndex + 1);
  const mimeMatch = header.match(/data:([^;]+);base64/);
  const mimeType = mimeMatch?.[1] || fallbackMime;
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], {type: mimeType});
}

export async function exportBackupEnvelope(): Promise<BackupEnvelope> {
  const [
    secretStates,
    counterStates,
    mysteryEntries,
    mysteryPhotosRaw,
    trophyStates,
    quizProgress,
    preferences,
    customPins,
  ] = await Promise.all([
    codexDb.secretStates.toArray(),
    codexDb.counterStates.toArray(),
    codexDb.mysteryEntries.toArray(),
    codexDb.mysteryPhotos.toArray(),
    codexDb.trophyStates.toArray(),
    codexDb.quizProgress.toArray(),
    codexDb.preferences.toArray(),
    codexDb.customPins.toArray(),
  ]);

  const mysteryPhotos: SerializedMysteryPhoto[] = await Promise.all(
    mysteryPhotosRaw.map(async (photo) => ({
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
    exportedAt: new Date().toISOString(),
    app: 'gta-vi-codex',
    data: {
      secretStates,
      counterStates,
      mysteryEntries,
      mysteryPhotos,
      trophyStates,
      quizProgress,
      preferences,
      customPins,
    },
  };
}

export function validateBackupEnvelope(input: unknown): input is BackupEnvelope {
  if (!input || typeof input !== 'object') return false;
  const obj = input as Partial<BackupEnvelope>;
  if (obj.schemaVersion !== 1 || obj.app !== 'gta-vi-codex' || !obj.data) return false;
  const {data} = obj;
  return (
    Array.isArray(data.secretStates) &&
    Array.isArray(data.counterStates) &&
    Array.isArray(data.mysteryEntries) &&
    Array.isArray(data.mysteryPhotos) &&
    Array.isArray(data.trophyStates) &&
    Array.isArray(data.quizProgress) &&
    Array.isArray(data.preferences)
  );
}

export async function importBackupEnvelope(envelope: BackupEnvelope): Promise<void> {
  if (!validateBackupEnvelope(envelope)) {
    throw new Error('Invalid GTA VI Codex backup schema');
  }

  const photos: MysteryPhotoRecord[] = await Promise.all(
    envelope.data.mysteryPhotos.map(async (item) => ({
      id: item.id,
      mysteryId: item.mysteryId,
      blob: await dataUrlToBlob(item.dataUrl, item.mimeType || 'image/jpeg'),
      mimeType: item.mimeType || 'image/jpeg',
      caption: item.caption || '',
      createdAt: item.createdAt,
    })),
  );

  await codexDb.transaction(
    'rw',
    [
      codexDb.secretStates,
      codexDb.counterStates,
      codexDb.mysteryEntries,
      codexDb.mysteryPhotos,
      codexDb.trophyStates,
      codexDb.quizProgress,
      codexDb.preferences,
      codexDb.customPins,
    ],
    async () => {
      await Promise.all([
        codexDb.secretStates.clear(),
        codexDb.counterStates.clear(),
        codexDb.mysteryEntries.clear(),
        codexDb.mysteryPhotos.clear(),
        codexDb.trophyStates.clear(),
        codexDb.quizProgress.clear(),
        codexDb.preferences.clear(),
        codexDb.customPins.clear(),
      ]);

      await Promise.all([
        codexDb.secretStates.bulkPut(envelope.data.secretStates),
        codexDb.counterStates.bulkPut(envelope.data.counterStates),
        codexDb.mysteryEntries.bulkPut(envelope.data.mysteryEntries),
        codexDb.mysteryPhotos.bulkPut(photos),
        codexDb.trophyStates.bulkPut(envelope.data.trophyStates),
        codexDb.quizProgress.bulkPut(envelope.data.quizProgress),
        codexDb.preferences.bulkPut(envelope.data.preferences),
        codexDb.customPins.bulkPut(envelope.data.customPins ?? []),
      ]);
    },
  );
}
