import React, { useState } from 'react';
import { motion, AnimatePresence, MotionValue, useMotionValue, useTransform } from 'framer-motion';
import { Search, LayoutGrid, Heart, MessageCircle, Share2, Play } from 'lucide-react';
import { StoryCardData, MetaData } from '../types';
import { SafeImage } from './SafeImage';
import { playSfx } from '@shared/services/audioManager';
import { useI18n } from '@shared/i18n/useI18n';

interface ExploreStreamProps {
  stories: StoryCardData[];
  currentIndex: number;
  setCurrentIndex: (idx: number) => void;
  meta: MetaData;
  onUpdateMeta: (updates: Partial<MetaData>) => void;
  onExitStream: () => void;
  onPlayProject: (id: string) => void;
}

export const ExploreStream: React.FC<ExploreStreamProps> = ({
  stories,
  currentIndex,
  setCurrentIndex,
  meta,
  onUpdateMeta,
  onExitStream,
  onPlayProject,
}) => {
  const { t } = useI18n();
  const [isUiVisible, setIsUiVisible] = useState(true);
  const dragX = useMotionValue(0);

  const leftGlowOpacity = useTransform(dragX, [-80, -10, 0], [0.95, 0.4, 0]);
  const rightGlowOpacity = useTransform(dragX, [0, 10, 80], [0, 0.4, 0.95]);
  const leftLabelX = useTransform(dragX, [0, -80], [20, 0]);
  const rightLabelX = useTransform(dragX, [0, 80], [-20, 0]);

  const currentStory = stories[currentIndex];
  const isLiked = currentStory ? meta.likedStories.includes(currentStory.id) : false;

  const handleDragEnd = (_: any, info: any) => {
    if (stories.length === 0) return;
    const hThreshold = 80;
    const vThreshold = 100;

    if (info.offset.x > hThreshold) {
      if (!isLiked) onUpdateMeta({ likedStories: [...meta.likedStories, currentStory.id] });
      playSfx('SUCCESS');
      setCurrentIndex((currentIndex + 1) % stories.length);
    } else if (info.offset.x < -hThreshold) {
      playSfx('POP');
      setCurrentIndex((currentIndex + 1) % stories.length);
    } else if (info.offset.y < -vThreshold) {
      setCurrentIndex((currentIndex + 1) % stories.length);
    } else if (info.offset.y > vThreshold) {
      setCurrentIndex((currentIndex - 1 + stories.length) % stories.length);
    }
    dragX.set(0);
    setIsUiVisible(false);
  };

  if (!currentStory) return null;

  return (
    <div
      className="fixed inset-0 bg-black z-[100] overflow-hidden flex flex-col"
      onClick={() => setIsUiVisible(!isUiVisible)}
    >
      {/* Feed Glow Feedback */}
      <motion.div
        style={{ opacity: leftGlowOpacity }}
        className="absolute inset-y-0 left-0 w-64 bg-gradient-to-r from-slate-600/90 via-slate-600/40 to-transparent pointer-events-none z-[135] flex items-center justify-start pl-10"
      >
        <motion.div style={{ x: leftLabelX }} className="flex flex-col items-center gap-2">
          <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/30 shadow-lg">
            <span className="text-3xl">✖️</span>
          </div>
          <span className="text-white font-black tracking-widest text-sm drop-shadow-md">
            {t('explore.skip')}
          </span>
        </motion.div>
      </motion.div>
      <motion.div
        style={{ opacity: rightGlowOpacity }}
        className="absolute inset-y-0 right-0 w-64 bg-gradient-to-l from-[#A8E6CF]/90 via-[#A8E6CF]/40 to-transparent pointer-events-none z-[135] flex items-center justify-end pr-10"
      >
        <motion.div style={{ x: rightLabelX }} className="flex flex-col items-center gap-2">
          <div className="w-16 h-16 rounded-full bg-[#A8E6CF]/40 backdrop-blur-md flex items-center justify-center border border-[#A8E6CF]/60 shadow-lg">
            <Heart fill="white" color="white" size={32} />
          </div>
          <span className="text-[#A8E6CF] font-black tracking-widest text-sm drop-shadow-md">
            {t('explore.like')}
          </span>
        </motion.div>
      </motion.div>

      <AnimatePresence mode="wait">
        <motion.div
          key={currentStory.id}
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -50 }}
          transition={{ type: 'spring', damping: 25 }}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          onDragEnd={handleDragEnd}
          style={{ x: dragX }}
          className="absolute inset-0 cursor-grab active:cursor-grabbing"
        >
          <motion.div
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            onDragEnd={handleDragEnd}
            className="w-full h-full"
          >
            <SafeImage
              src={currentStory.coverImage}
              className="w-full h-full object-cover pointer-events-none"
              alt={currentStory.title}
            />
          </motion.div>
        </motion.div>
      </AnimatePresence>

      <AnimatePresence>
        {isUiVisible && (
          <motion.header
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute top-0 inset-x-0 h-24 px-6 flex items-center justify-between z-[120] bg-gradient-to-b from-black/60 to-transparent"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={onExitStream}
              className="p-3 bg-white/10 backdrop-blur-xl rounded-2xl text-white border border-white/20 active:scale-95 transition-all"
            >
              <LayoutGrid size={24} strokeWidth={2.5} />
            </button>
            <div className="flex gap-6 items-center">
              <button className="text-white/60 font-bold text-sm">{t('explore.following')}</button>
              <button className="text-white font-black text-sm relative">
                {t('explore.forYou')}
                <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-1 bg-[#A8E6CF] rounded-full" />
              </button>
            </div>
            <button className="p-3 text-white bg-white/10 backdrop-blur-xl rounded-full border border-white/20">
              <Search size={24} strokeWidth={2.5} />
            </button>
          </motion.header>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isUiVisible && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="absolute right-6 bottom-40 flex flex-col gap-8 items-center z-[120]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-col items-center gap-1.5">
              <button
                onClick={() => {
                  const newLikes = isLiked
                    ? meta.likedStories.filter((id) => id !== currentStory.id)
                    : [...meta.likedStories, currentStory.id];
                  onUpdateMeta({ likedStories: newLikes });
                  if (!isLiked) playSfx('SUCCESS');
                }}
                className={`w-14 h-14 backdrop-blur-xl rounded-full flex items-center justify-center border transition-all ${isLiked ? 'bg-[#FFB7B2] border-[#FFB7B2] shadow-lg' : 'bg-white/10 border-white/20 hover:bg-[#FFB7B2]/40'}`}
              >
                <Heart
                  size={30}
                  strokeWidth={2.5}
                  fill={isLiked ? 'white' : 'none'}
                  color="white"
                />
              </button>
              <span className="text-white text-[11px] font-black drop-shadow-lg">
                {currentStory.stats.likes + (isLiked ? 1 : 0)}
              </span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <button className="w-14 h-14 bg-white/10 backdrop-blur-xl rounded-full flex items-center justify-center border border-white/20">
                <MessageCircle size={30} strokeWidth={2.5} color="white" />
              </button>
              <span className="text-white text-[11px] font-black drop-shadow-lg">45</span>
            </div>
            <button className="w-14 h-14 bg-white/10 backdrop-blur-xl rounded-full flex items-center justify-center border border-white/20">
              <Share2 size={30} strokeWidth={2.5} color="white" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="absolute bottom-4 inset-x-0 px-8 py-10 bg-gradient-to-t from-black/90 to-transparent z-[115] pointer-events-none flex items-end justify-between">
        <div
          className="flex flex-col gap-4 max-w-[70%] pointer-events-auto"
          onClick={(e) => e.stopPropagation()}
        >
          <h2 className="text-3xl font-black text-white mb-2 drop-shadow-xl leading-tight">
            {currentStory.title}
          </h2>
          <div className="flex items-center gap-2 mb-3">
            <div className="w-7 h-7 rounded-full border border-white/40 overflow-hidden">
              <SafeImage
                src={currentStory.author.avatar}
                alt={currentStory.author.name}
                className="w-full h-full"
              />
            </div>
            <span className="text-white/80 font-bold text-xs">
              {t('explore.by')} {currentStory.author.name}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {currentStory.tags.map((tag) => (
              <span
                key={tag}
                className="bg-white/10 backdrop-blur-md text-white text-[9px] font-black px-3 py-1.5 rounded-lg border border-white/10 uppercase tracking-widest"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
        <div className="pointer-events-auto" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => onPlayProject(currentStory.id)}
            className="w-14 h-14 bg-[#A8E6CF] text-black rounded-2xl flex items-center justify-center shadow-lg hover:scale-110 active:scale-95 transition-all"
          >
            <Play size={22} fill="black" />
          </button>
        </div>
      </div>
    </div>
  );
};
