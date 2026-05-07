import React, { useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import type { LoungePost } from '../../types';
import { useI18n } from '@shared/i18n/useI18n';
import { resolveGiftStickerPath } from '@core/platformAssets';

interface GiftStickerWallSheetProps {
  open: boolean;
  post: LoungePost | null;
  onClose: () => void;
}

export const GiftStickerWallSheet: React.FC<GiftStickerWallSheetProps> = ({
  open,
  post,
  onClose,
}) => {
  const { t } = useI18n();
  const grouped = useMemo(() => {
    const map = new Map<string, { id: string; emoji: string; count: number }>();
    const items = Array.isArray(post?.placedStickers) ? post?.placedStickers : [];
    items.forEach((sticker) => {
      const key = `${String(sticker.stickerId || '')}:${String(sticker.emoji || '')}`;
      if (!map.has(key)) {
        map.set(key, {
          id: String(sticker.stickerId || sticker.id || key),
          emoji: String(sticker.emoji || '✨'),
          count: 0,
        });
      }
      map.get(key)!.count += 1;
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [post]);

  const StickerVisual: React.FC<{ id: string; emoji: string }> = ({ id, emoji }) => {
    const [errored, setErrored] = React.useState(false);
    const src = resolveGiftStickerPath(id, '');
    if (!src || errored) {
      return <div className="text-2xl">{emoji}</div>;
    }
    return (
      <img
        src={src}
        alt={id}
        className="w-11 h-11 object-contain"
        onError={() => setErrored(true)}
      />
    );
  };

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[260] bg-black/40 backdrop-blur-sm flex items-end justify-center"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 26, stiffness: 260 }}
            className="w-full max-w-xl rounded-t-[1.75rem] bg-white p-5 pb-8 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="text-base font-black text-[#3f3a34]">
                  {t('lounge.giftWall.title')}
                </div>
                <div className="text-xs text-[#7a736c]">
                  {t('lounge.giftWall.total', { count: post?.giftCount || 0 })}
                </div>
              </div>
              <button className="p-2 rounded-lg hover:bg-[#f5f4f1]" onClick={onClose}>
                <X size={18} />
              </button>
            </div>

            {grouped.length === 0 ? (
              <div className="text-sm text-[#7a736c] py-6 text-center">
                {t('lounge.giftWall.empty')}
              </div>
            ) : (
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
                {grouped.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-black/5 bg-[#f7f3ec] min-h-[74px] flex flex-col items-center justify-center"
                    title={item.id}
                  >
                    <StickerVisual id={item.id} emoji={item.emoji} />
                    <div className="text-[11px] font-bold text-[#3f3a34] mt-1">x{item.count}</div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
};
