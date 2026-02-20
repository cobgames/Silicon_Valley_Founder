
import React from 'react';
import { motion } from 'framer-motion';
import { StoryCardData } from '../types';
import { SafeImage } from './SafeImage';

interface StoryCardProps {
  story: StoryCardData;
  onPress: (id: string) => void;
  index: number;
}

export const StoryCard: React.FC<StoryCardProps> = ({ story, onPress, index }) => {
  const formatHeat = (num: number) => {
    if (num >= 1000) return (num / 1000).toFixed(1) + 'k';
    return num.toString();
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, delay: index * 0.05 }}
      onClick={() => onPress(story.id)}
      className="relative w-full mb-4 break-inside-avoid rounded-[1.35rem] overflow-hidden bg-white/90 shadow-[0_12px_28px_rgba(39,31,23,0.08)] group cursor-pointer active:scale-[0.985] transition-transform border border-black/5 backdrop-blur-sm"
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-[#F1EDE4]">
        <SafeImage
          src={story.coverImage}
          alt={story.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/12 via-transparent to-transparent pointer-events-none" />
      </div>
      
      <div className="p-4 bg-white/95">
        <h3 className="text-[#4A453F] font-black text-[1rem] leading-tight line-clamp-2 mb-1 tracking-[-0.01em]">
          {story.title}
        </h3>
        
        <div className="flex justify-between items-center">
          <span className="text-[#636E72] text-[10px] font-semibold opacity-70 whitespace-nowrap">
             {story.tags[0]}
          </span>
          <div className="flex items-center gap-1 text-[#FFB7B2]">
            <span className="text-[10px] font-bold">🔥 {formatHeat(story.stats.heat)}</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
