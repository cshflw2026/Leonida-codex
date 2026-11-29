import {useState} from 'react';
import {Flag, MapPin, Trash2} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import {BottomSheet} from '../../components/ui/BottomSheet';
import {useCodexStore} from '../../store/useCodexStore';
import type {CustomPin} from '../../types/codex';

const PIN_COLORS = ['#FF2E88', '#FF8A3D', '#FFD166', '#19D3C5', '#7B2FF7'];

interface CustomPinSheetProps {
  customPins: CustomPin[];
  onAddPin: (pin: Omit<CustomPin, 'id' | 'createdAt'>) => Promise<CustomPin>;
  onDeletePin: (id: string) => Promise<void>;
}

export function CustomPinSheet({
  customPins,
  onAddPin,
  onDeletePin,
}: CustomPinSheetProps) {
  const {t} = useTranslation();
  const newPinDraftCoords = useCodexStore((s) => s.newPinDraftCoords);
  const setNewPinDraftCoords = useCodexStore((s) => s.setNewPinDraftCoords);
  const selectedCustomPinId = useCodexStore((s) => s.selectedCustomPinId);
  const setSelectedCustomPinId = useCodexStore((s) => s.setSelectedCustomPinId);

  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [color, setColor] = useState(PIN_COLORS[0]);

  const activePin = customPins.find((p) => p.id === selectedCustomPinId);
  const isOpen = Boolean(newPinDraftCoords || activePin);

  const handleClose = () => {
    setNewPinDraftCoords(null);
    setSelectedCustomPinId(null);
    setTitle('');
    setNote('');
  };

  const handleSave = async () => {
    if (!newPinDraftCoords) return;
    await onAddPin({
      title: title.trim() || t('atlas.customPinNew'),
      note: note.trim(),
      color,
      x: newPinDraftCoords.x,
      y: newPinDraftCoords.y,
    });
    handleClose();
  };

  return (
    <BottomSheet
      open={isOpen}
      onClose={handleClose}
      title={activePin ? activePin.title : t('atlas.customPinNew')}
    >
      {activePin ? (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-xs font-mono-code text-[#B9AECB]">
            <MapPin className="h-4 w-4 text-[#19D3C5]" />
            <span>
              {activePin.x}, {activePin.y}
            </span>
          </div>
          {activePin.note && (
            <p className="rounded-xl border border-white/10 bg-white/5 p-3 text-sm text-[#F7F3FF]">
              {activePin.note}
            </p>
          )}
          <button
            type="button"
            onClick={() => {
              void onDeletePin(activePin.id);
              handleClose();
            }}
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-[#FF2E88]/40 bg-[#FF2E88]/15 text-xs font-semibold text-[#FF2E88] hover:bg-[#FF2E88]/25"
          >
            <Trash2 className="h-4 w-4" />
            {t('common.delete')}
          </button>
        </div>
      ) : newPinDraftCoords ? (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-xs font-mono-code text-[#B9AECB]">
            <Flag className="h-4 w-4 text-[#FF8A3D]" />
            <span>
              {newPinDraftCoords.x}, {newPinDraftCoords.y}
            </span>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#B9AECB]">
              {t('atlas.customPinTitle')}
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('atlas.customPinTitlePlaceholder')}
              className="min-h-[46px] w-full rounded-xl border border-white/10 bg-black/30 px-3 text-sm text-[#F7F3FF] placeholder:text-[#84779C] focus:border-[#FF2E88] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#B9AECB]">
              {t('atlas.customPinNote')}
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t('atlas.notePlaceholder')}
              className="w-full rounded-xl border border-white/10 bg-black/30 p-3 text-sm text-[#F7F3FF] placeholder:text-[#84779C] focus:border-[#FF2E88] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[#B9AECB]">
              {t('atlas.customPinColor')}
            </div>
            <div className="flex gap-2.5">
              {PIN_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  aria-label={c}
                  className={`h-10 w-10 rounded-xl border-2 transition ${
                    color === c ? 'border-white scale-110' : 'border-transparent opacity-70'
                  }`}
                  style={{backgroundColor: c}}
                />
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleSave()}
            className="min-h-[48px] w-full rounded-xl sunset-gradient text-sm font-bold text-white shadow-lg"
          >
            {t('common.save')}
          </button>
        </div>
      ) : null}
    </BottomSheet>
  );
}
