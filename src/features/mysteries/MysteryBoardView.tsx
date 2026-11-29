import {useCallback, useEffect, useState, type ChangeEvent} from 'react';
import {Camera, MapPin, Plus, Trash2} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import {GlassCard} from '../../components/ui/GlassCard';
import {codexDb} from '../../db/codexDb';
import {useCodexStore} from '../../store/useCodexStore';
import type {MysteryEntry, MysteryPhotoRecord, MysteryStatus} from '../../types/codex';

export function MysteryBoardView() {
  const {t} = useTranslation();
  const setActiveTab = useCodexStore((s) => s.setActiveTab);
  const setSelectedSecretId = useCodexStore((s) => s.setSelectedSecretId);

  const [entries, setEntries] = useState<MysteryEntry[]>([]);
  const [photosByMystery, setPhotosByMystery] = useState<Map<string, Array<{record: MysteryPhotoRecord; url: string}>>>(() => new Map());
  const [newTitle, setNewTitle] = useState('');
  const [evidenceDrafts, setEvidenceDrafts] = useState<Record<string, string>>({});

  const loadBoard = useCallback(async () => {
    const [allEntries, allPhotos] = await Promise.all([
      codexDb.mysteryEntries.orderBy('updatedAt').reverse().toArray(),
      codexDb.mysteryPhotos.toArray(),
    ]);
    setEntries(allEntries);

    const grouped = new Map<string, Array<{record: MysteryPhotoRecord; url: string}>>();
    for (const p of allPhotos) {
      const list = grouped.get(p.mysteryId) ?? [];
      list.push({record: p, url: URL.createObjectURL(p.blob)});
      grouped.set(p.mysteryId, list);
    }
    setPhotosByMystery(grouped);
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.all([
      codexDb.mysteryEntries.orderBy('updatedAt').reverse().toArray(),
      codexDb.mysteryPhotos.toArray(),
    ]).then(([allEntries, allPhotos]) => {
      if (!active) return;
      setEntries(allEntries);
      const grouped = new Map<string, Array<{record: MysteryPhotoRecord; url: string}>>();
      for (const p of allPhotos) {
        const list = grouped.get(p.mysteryId) ?? [];
        list.push({record: p, url: URL.createObjectURL(p.blob)});
        grouped.set(p.mysteryId, list);
      }
      setPhotosByMystery(grouped);
    });
    return () => {
      active = false;
    };
  }, []);

  const createCase = async () => {
    const title = newTitle.trim();
    if (!title) return;
    const entry: MysteryEntry = {
      id: `mystery-${Date.now()}`,
      title,
      status: 'investigating',
      theoryNotes: '',
      evidence: [],
      photoIds: [],
      updatedAt: new Date().toISOString(),
    };
    await codexDb.mysteryEntries.put(entry);
    setNewTitle('');
    await loadBoard();
  };

  const updateEntry = async (updated: MysteryEntry) => {
    const next = {...updated, updatedAt: new Date().toISOString()};
    await codexDb.mysteryEntries.put(next);
    setEntries((prev) => prev.map((e) => (e.id === next.id ? next : e)));
  };

  const addEvidence = async (entry: MysteryEntry) => {
    const text = (evidenceDrafts[entry.id] ?? '').trim();
    if (!text) return;
    await updateEntry({
      ...entry,
      evidence: [
        ...entry.evidence,
        {id: `ev-${Date.now()}`, text, createdAt: new Date().toISOString()},
      ],
    });
    setEvidenceDrafts((prev) => ({...prev, [entry.id]: ''}));
  };

  const handlePhotoUpload = async (
    entry: MysteryEntry,
    e: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const photoId = `photo-${Date.now()}`;
    const record: MysteryPhotoRecord = {
      id: photoId,
      mysteryId: entry.id,
      blob: file,
      mimeType: file.type || 'image/jpeg',
      caption: file.name,
      createdAt: new Date().toISOString(),
    };
    await codexDb.mysteryPhotos.put(record);
    await updateEntry({
      ...entry,
      photoIds: [...entry.photoIds, photoId],
    });
    await loadBoard();
  };

  const deletePhoto = async (entry: MysteryEntry, photoId: string) => {
    await codexDb.mysteryPhotos.delete(photoId);
    await updateEntry({
      ...entry,
      photoIds: entry.photoIds.filter((id) => id !== photoId),
    });
    await loadBoard();
  };

  return (
    <div className="h-full overflow-y-auto px-3.5 py-4 space-y-4">
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-wide text-[#F7F3FF]">
          {t('mysteries.title')}
        </h1>
        <p className="text-xs text-[#B9AECB]">{t('mysteries.subtitle')}</p>
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder={t('mysteries.caseTitlePlaceholder')}
          className="flex-1 min-h-[46px] rounded-xl border border-white/10 bg-[#140B24] px-3.5 text-sm text-[#F7F3FF] placeholder:text-[#84779C] focus:border-[#7B2FF7] focus:outline-none"
        />
        <button
          type="button"
          onClick={() => void createCase()}
          className="inline-flex min-h-[46px] items-center gap-1.5 rounded-xl bg-[#7B2FF7] px-4 text-xs font-semibold text-white hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          {t('mysteries.newCase')}
        </button>
      </div>

      <div className="space-y-4">
        {entries.map((entry) => {
          const photos = photosByMystery.get(entry.id) ?? [];
          return (
            <GlassCard key={entry.id} className="p-4 space-y-3.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-[#F7F3FF]">
                  {entry.title}
                </h2>
                <select
                  value={entry.status}
                  onChange={(e) =>
                    void updateEntry({
                      ...entry,
                      status: e.target.value as MysteryStatus,
                    })
                  }
                  className="min-h-[36px] rounded-lg border border-white/15 bg-black/30 px-2.5 text-xs font-semibold text-[#FFD166]"
                >
                  <option value="investigating">
                    {t('mysteries.status.investigating')}
                  </option>
                  <option value="solved_by_me">
                    {t('mysteries.status.solved_by_me')}
                  </option>
                  <option value="debunked">{t('mysteries.status.debunked')}</option>
                </select>
              </div>

              {entry.secretId && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSecretId(entry.secretId!);
                    setActiveTab('atlas');
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#19D3C5]/40 bg-[#19D3C5]/10 px-3 text-xs font-semibold text-[#19D3C5]"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  {t('planner.openOnMap')}
                </button>
              )}

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#B9AECB]">
                  {t('mysteries.theoryNotes')}
                </label>
                <textarea
                  rows={3}
                  value={entry.theoryNotes}
                  onChange={(e) =>
                    void updateEntry({...entry, theoryNotes: e.target.value})
                  }
                  placeholder={t('mysteries.theoryPlaceholder')}
                  className="w-full rounded-xl border border-white/10 bg-black/30 p-3 text-xs leading-relaxed text-[#F7F3FF] placeholder:text-[#84779C] focus:border-[#7B2FF7] focus:outline-none"
                />
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#B9AECB]">
                  {t('mysteries.evidence')} ({entry.evidence.length})
                </div>
                {entry.evidence.map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-[#F7F3FF]"
                  >
                    {ev.text}
                  </div>
                ))}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={evidenceDrafts[entry.id] ?? ''}
                    onChange={(e) =>
                      setEvidenceDrafts((prev) => ({
                        ...prev,
                        [entry.id]: e.target.value,
                      }))
                    }
                    placeholder={t('mysteries.addEvidencePlaceholder')}
                    className="flex-1 min-h-[40px] rounded-xl border border-white/10 bg-black/30 px-3 text-xs text-[#F7F3FF] placeholder:text-[#84779C]"
                  />
                  <button
                    type="button"
                    onClick={() => void addEvidence(entry)}
                    className="min-h-[40px] rounded-xl border border-white/15 bg-white/10 px-3 text-xs font-semibold text-white"
                  >
                    {t('common.add')}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#B9AECB]">
                    {t('mysteries.photos')} ({photos.length})
                  </span>
                  <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#FF2E88]/40 bg-[#FF2E88]/15 px-3 text-xs font-semibold text-[#F7F3FF]">
                    <Camera className="h-3.5 w-3.5 text-[#FF2E88]" />
                    {t('mysteries.attachPhoto')}
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => void handlePhotoUpload(entry, e)}
                    />
                  </label>
                </div>

                {photos.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {photos.map(({record, url}) => (
                      <div
                        key={record.id}
                        className="relative overflow-hidden rounded-xl border border-white/10 bg-black/40"
                      >
                        <img
                          src={url}
                          alt={record.caption}
                          className="h-28 w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => void deletePhoto(entry, record.id)}
                          aria-label={t('common.delete')}
                          className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white hover:bg-[#FF2E88]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </GlassCard>
          );
        })}
      </div>
    </div>
  );
}
