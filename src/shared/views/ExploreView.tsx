import React, { useState, useEffect } from 'react';
import { StoryCardData, MetaData } from '../types';
import { storyService } from '@shared/services/storyService';
import { ExploreGrid } from '@shared/components/ExploreGrid';
import { ExploreStream } from '@shared/components/ExploreStream';
import { useI18n } from '@shared/i18n/useI18n';

interface ExploreViewProps {
  onPlayProject: (id: string) => void;
  meta: MetaData;
  onUpdateMeta: (updates: Partial<MetaData>) => void;
}

export const ExploreView: React.FC<ExploreViewProps> = ({ onPlayProject, meta, onUpdateMeta }) => {
  const { locale } = useI18n();
  const [activeFilter, setActiveFilter] = useState('all');
  const [stories, setStories] = useState<StoryCardData[]>([]);
  const [featuredStories, setFeaturedStories] = useState<StoryCardData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeStreamIndex, setActiveStreamIndex] = useState(0);

  const viewMode = meta.preferredViewMode || 'grid';

  useEffect(() => {
    const loadInitialData = async () => {
      setIsLoading(true);
      try {
        const [featured, list] = await Promise.all([
          storyService.getFeaturedStories(),
          storyService.getStories({ category: activeFilter }),
        ]);
        setFeaturedStories(featured);
        setStories(list);
      } catch (err) {
        console.error('Failed to load Explore data', err);
      } finally {
        setIsLoading(false);
      }
    };
    loadInitialData();
  }, [activeFilter, locale]);

  if (viewMode === 'stream') {
    return (
      <ExploreStream
        stories={stories}
        currentIndex={activeStreamIndex}
        setCurrentIndex={setActiveStreamIndex}
        meta={meta}
        onUpdateMeta={onUpdateMeta}
        onExitStream={() => onUpdateMeta({ preferredViewMode: 'grid' })}
        onPlayProject={onPlayProject}
      />
    );
  }

  return (
    <ExploreGrid
      stories={stories}
      featuredStories={featuredStories}
      isLoading={isLoading}
      activeFilter={activeFilter}
      setActiveFilter={setActiveFilter}
      onPlayProject={onPlayProject}
      onEnterStream={() => onUpdateMeta({ preferredViewMode: 'stream' })}
    />
  );
};
