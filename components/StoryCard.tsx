
import React from 'react';
import { motion } from 'framer-motion';
import { StoryCardData } from '../types';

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
      className="relative w-full mb-4 break-inside-avoid rounded-[2rem] overflow-hidden bg-white shadow-[0_4px_20px_rgba(0,0,0,0.04)] group cursor-pointer active:scale-[0.98] transition-transform border border-black/5"
    >
      {/* Image Part */}
      <div className="relative aspect-[4/5] overflow-hidden">
        <img
          src={story.coverImage}
          alt={story.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
          loading="lazy"
        />
        {/* Subtle top-down overlay for depth */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/10 to-transparent pointer-events-none" />
      </div>
      
      {/* Info Part */}
      <div className="p-4 bg-white">
        <h3 className="text-[#4A453F] font-bold text-sm leading-tight line-clamp-2 mb-1">
          {story.title}
        </h3>
        
        <div className="flex justify-between items-center">
          <span className="text-[#636E72] text-[10px] font-medium opacity-60">
             {/* Instead of "21 minutes", we stick to Heat requirement but style it cleanly */}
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
