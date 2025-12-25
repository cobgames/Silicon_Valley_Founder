
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Compass, Play, Loader2 } from 'lucide-react';
import { StoryCardData, MetaData } from '../types';
import { StoryCard } from './StoryCard';
import { Logo } from './Logo';
import { SafeImage } from './SafeImage';
import { storyService } from '../services/storyService';

const FILTERS = [
  { id: 'all', label: 'All', icon: '' },
  { id: 'love', label: 'Love', icon: '❤️' },
  { id: 'daily', label: 'Daily Life', icon: '📚' },
  { id: 'fantasy', label: 'Fantasy', icon: '✨' }
];

interface ExploreGridProps {
  stories: StoryCardData[];
  featuredStories: StoryCardData[];
  isLoading: boolean;
  activeFilter: string;
  setActiveFilter: (id: string) => void;
  onPlayProject: (id: string) => void;
  onEnterStream: () => void;
}

export const ExploreGrid: React.FC<ExploreGridProps> = ({
  stories,
  featuredStories,
  isLoading,
  activeFilter,
  setActiveFilter,
  onPlayProject,
  onEnterStream
}) => {
  const [activeHeroIndex, setActiveHeroIndex] = useState(0);

  useEffect(() => {
    if (featuredStories.length > 0) {
      const timer = setInterval(() => {
        setActiveHeroIndex(prev => (prev + 1) % featuredStories.length);
      }, 5000);
      return () => clearInterval(timer);
    }
  }, [featuredStories]);

  return (
    <div className="h-full flex flex-col bg-[#FDFCF8] overflow-hidden">
      <header className="flex-none h-20 px-6 flex items-center justify-between z-50">
        <div className="flex items-center gap-4">
          <Logo size={36} />
          <h1 className="text-4xl font-black text-[#4A453F] font-display tracking-tight">Explore</h1>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={onEnterStream} className="p-2.5 rounded-2xl bg-[#F1EDE4] text-[#4A453F] shadow-sm transition-colors">
            <Compass size={22} strokeWidth={2.5} />
          </button>
          <button className="p-2.5 text-[#4A453F] hover:bg-black/5 rounded-full transition-colors"><Search size={22} strokeWidth={2.5} /></button>
          <div className="w-10 h-10 rounded-full border-2 border-white shadow-lg overflow-hidden ring-4 ring-[#F1EDE4]/30 cursor-pointer hover:scale-105 transition-transform">
            <SafeImage src="https://api.dicebear.com/7.x/avataaars/svg?seed=user" alt="Me" className="w-full h-full object-cover" />
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto no-scrollbar pb-24">
        <div className="px-6 py-4 relative group">
          <div className="relative w-full aspect-[16/9] rounded-[1.25rem] overflow-hidden shadow-2xl border border-black/5 bg-[#F1EDE4]">
            <AnimatePresence mode="wait">
              {featuredStories.length > 0 ? (
                <motion.div
                  key={featuredStories[activeHeroIndex].id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.6, ease: "easeInOut" }}
                  className="absolute inset-0 cursor-pointer"
                  onClick={onEnterStream}
                >
                  <SafeImage 
                    src={featuredStories[activeHeroIndex].coverImage} 
                    className="w-full h-full object-cover" 
                    alt={featuredStories[activeHeroIndex].title} 
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                  <div className="absolute inset-0 p-6 flex items-end justify-between">
                    <div className="flex flex-col gap-1 max-w-[70%] text-left">
                       <h2 className="text-2xl font-black text-white leading-tight drop-shadow-lg">{featuredStories[activeHeroIndex].title}</h2>
                       <div className="flex items-center gap-1.5 opacity-80">
                         <div className="w-5 h-5 rounded-full overflow-hidden border border-white/20">
                            <SafeImage src={featuredStories[activeHeroIndex].author.avatar} alt="Author" className="w-full h-full" />
                         </div>
                         <span className="text-white text-[10px] font-bold">By {featuredStories[activeHeroIndex].author.name}</span>
                       </div>
                    </div>
                    <button 
                      onClick={(e) => { e.stopPropagation(); onPlayProject(featuredStories[activeHeroIndex].id); }}
                      className="w-12 h-12 bg-[#A8E6CF] text-black rounded-2xl flex items-center justify-center shadow-xl hover:scale-110 active:scale-95 transition-all border border-[#A8E6CF]/40"
                    >
                      <Play size={20} fill="black" />
                    </button>
                  </div>
                </motion.div>
              ) : (
                <div className="absolute inset-0 flex items-center justify-center"><Loader2 className="animate-spin text-[#4A453F]/20" /></div>
              )}
            </AnimatePresence>
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 z-20">
              {featuredStories.map((_, idx) => (
                <button 
                  key={idx}
                  onClick={(e) => { e.stopPropagation(); setActiveHeroIndex(idx); }}
                  className={`h-1.5 rounded-full transition-all ${idx === activeHeroIndex ? 'w-4 bg-[#A8E6CF]' : 'w-1.5 bg-white/40'}`}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="px-6 py-4 overflow-x-auto no-scrollbar flex gap-3 sticky top-0 bg-[#FDFCF8] z-40 py-4 shadow-sm">
          {FILTERS.map(filter => (
            <button key={filter.id} onClick={() => setActiveFilter(filter.id)} className={`flex-none px-6 py-3 rounded-xl text-sm font-black transition-all flex items-center gap-2 border-2 ${activeFilter === filter.id ? 'bg-[#A8E6CF] text-white border-[#A8E6CF] shadow-lg scale-105' : 'bg-[#F1EDE4]/50 text-[#4A453F] border-transparent opacity-70 hover:opacity-100'}`}>
              {filter.icon && <span className="text-base">{filter.icon}</span>}
              <span>{filter.label}</span>
            </button>
          ))}
        </div>

        <div className="px-6 pt-2 pb-10 min-h-screen">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 opacity-30">
              <Loader2 className="animate-spin mb-4" size={48} /><p className="font-black uppercase tracking-widest text-xs">Curating Sanctuary...</p>
            </div>
          ) : (
            <div className="columns-2 gap-4">
              {stories.map((story, idx) => (<StoryCard key={story.id} story={story} index={idx} onPress={onPlayProject} />))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
