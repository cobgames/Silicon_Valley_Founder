import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Compass, Play, Loader2 } from 'lucide-react';
import { StoryCardData } from '../types';
import { StoryCard } from './StoryCard';
import { Logo } from './Logo';
import { SafeImage } from './SafeImage';
import { useI18n } from '@shared/i18n/useI18n';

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
  onEnterStream,
}) => {
  const { t } = useI18n();
  const [activeHeroIndex, setActiveHeroIndex] = useState(0);
  const filters = [
    { id: 'all', label: t('explore.filter.all'), icon: '' },
    { id: 'love', label: t('explore.filter.love'), icon: '❤️' },
    { id: 'daily', label: t('explore.filter.daily'), icon: '📚' },
    { id: 'fantasy', label: t('explore.filter.fantasy'), icon: '✨' },
  ];
  const hero = featuredStories[activeHeroIndex];
  const heroIsProject = hero?.id === 'sv-founder';

  useEffect(() => {
    if (featuredStories.length === 0) return undefined;
    const timer = setInterval(() => {
      setActiveHeroIndex((prev) => (prev + 1) % featuredStories.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [featuredStories]);

  return (
    <div className="platform-explore-root">
      <header className="platform-explore-header flex-none z-40">
        <div className="platform-explore-brand">
          <Logo size={36} />
          <h1 className="platform-explore-title font-display">{t('explore.title')}</h1>
        </div>
        <div className="platform-explore-actions">
          <button
            onClick={onEnterStream}
            className="platform-icon-btn"
            aria-label={t('explore.forYou')}
          >
            <Compass size={22} strokeWidth={2.5} />
          </button>
          <button className="platform-icon-btn" aria-label={t('common.search')}>
            <Search size={22} strokeWidth={2.5} />
          </button>
          <div className="platform-avatar-btn cursor-pointer hover:scale-[1.03] transition-transform">
            <SafeImage
              src="https://api.dicebear.com/7.x/avataaars/svg?seed=user"
              alt="Me"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto no-scrollbar pb-24">
        <div className="px-6 py-4 relative group">
          <div className="platform-hero-card">
            <AnimatePresence mode="wait">
              {featuredStories.length > 0 ? (
                <motion.div
                  key={hero.id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.6, ease: 'easeInOut' }}
                  className="absolute inset-0 cursor-pointer"
                  onClick={() => (heroIsProject ? onPlayProject(hero.id) : onEnterStream())}
                >
                  <SafeImage
                    src={hero.coverImage}
                    className="w-full h-full object-cover"
                    alt={hero.title}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                  <div className="absolute inset-0 p-6 flex items-end justify-between">
                    <div className="flex flex-col gap-1 max-w-[70%] text-left">
                      <h2 className="platform-hero-title drop-shadow-lg">{hero.title}</h2>
                      <div className="flex items-center gap-1.5 opacity-80">
                        <div className="w-5 h-5 rounded-full overflow-hidden border border-white/20">
                          <SafeImage
                            src={hero.author.avatar}
                            alt="Author"
                            className="w-full h-full"
                          />
                        </div>
                        <span className="text-white text-[10px] font-bold">
                          {t('explore.by')} {hero.author.name}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        heroIsProject ? onPlayProject(hero.id) : onEnterStream();
                      }}
                      className="w-12 h-12 bg-[#A8E6CF] text-black rounded-2xl flex items-center justify-center shadow-xl hover:scale-110 active:scale-95 transition-all border border-[#A8E6CF]/40"
                    >
                      <Play size={20} fill="black" />
                    </button>
                  </div>
                </motion.div>
              ) : (
                <div className="absolute inset-0 flex items-center justify-center">
                  <Loader2 className="animate-spin text-[#4A453F]/20" />
                </div>
              )}
            </AnimatePresence>
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 z-20">
              {featuredStories.map((_, idx) => (
                <button
                  key={idx}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveHeroIndex(idx);
                  }}
                  className={`h-1.5 rounded-full transition-all ${idx === activeHeroIndex ? 'w-4 bg-[#A8E6CF]' : 'w-1.5 bg-white/40'}`}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="platform-filter-rail no-scrollbar">
          {filters.map((filter) => (
            <button
              key={filter.id}
              onClick={() => setActiveFilter(filter.id)}
              className={`platform-filter-chip ${activeFilter === filter.id ? 'is-active' : ''}`}
            >
              {filter.icon && <span className="text-base">{filter.icon}</span>}
              <span>{filter.label}</span>
            </button>
          ))}
        </div>

        <div className="px-6 pt-2 pb-10 min-h-screen">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 opacity-30">
              <Loader2 className="animate-spin mb-4" size={48} />
              <p className="font-black uppercase tracking-widest text-xs">
                {t('explore.curating')}
              </p>
            </div>
          ) : (
            <div className="platform-grid-wrap">
              {stories.map((story, idx) => (
                <StoryCard key={story.id} story={story} index={idx} onPress={onPlayProject} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
