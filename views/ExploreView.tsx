
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, LayoutGrid } from 'lucide-react';
import { StoryCardData } from '../types';
import { StoryCard } from '../components/StoryCard';
import { Logo } from '../components/Logo';

const MOCK_STORIES: StoryCardData[] = [
  {
    id: 'sv-founder',
    title: 'A li on Love',
    coverImage: 'https://images.unsplash.com/photo-1529626458113-68d18f564b73?auto=format&fit=crop&w=600&q=80',
    author: { name: 'Lead', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=nexus' },
    stats: { heat: 42000, likes: 1200 },
    tags: ['Love', 'Anime']
  },
  {
    id: '2',
    title: 'The Lost, Standy and ...',
    coverImage: 'https://images.unsplash.com/photo-1544716124-338276f57038?auto=format&fit=crop&w=600&q=80',
    author: { name: 'Momo', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=momo' },
    stats: { heat: 12500, likes: 800 },
    tags: ['Daily Life', 'Chill']
  },
  {
    id: '3',
    title: 'Neon Rain in Tokyo',
    coverImage: 'https://images.unsplash.com/photo-1545127398-14699f92334b?auto=format&fit=crop&w=600&q=80',
    author: { name: 'Kai', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=kai' },
    stats: { heat: 8900, likes: 450 },
    tags: ['Cyberpunk', 'Vibe']
  },
  {
    id: '4',
    title: 'Summer Whisper',
    coverImage: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=600&q=80',
    author: { name: 'Aria', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=aria' },
    stats: { heat: 15600, likes: 980 },
    tags: ['Daily Life', 'Healing']
  }
];

const FILTERS = [
  { id: 'all', label: 'All', icon: '' },
  { id: 'love', label: 'Love', icon: '❤️' },
  { id: 'daily', label: 'Daily Life', icon: '📚' },
  { id: 'fantasy', label: 'Fantasy', icon: '✨' }
];

interface ExploreViewProps {
  onPlayProject: (id: string) => void;
}

export const ExploreView: React.FC<ExploreViewProps> = ({ onPlayProject }) => {
  const [activeFilter, setActiveFilter] = useState("all");

  return (
    <div className="h-full flex flex-col bg-[#FDFCF8] overflow-hidden">
      {/* Redesigned Header to match Blue Box in design */}
      <header className="flex-none h-20 px-6 flex items-center justify-between z-50">
        <div className="flex items-center gap-4">
          <Logo size={36} />
          <h1 className="text-4xl font-black text-[#4A453F] font-display tracking-tight">Explore</h1>
        </div>
        
        <div className="flex items-center gap-2">
          <button className="p-2.5 bg-[#F1EDE4] rounded-2xl text-[#4A453F] shadow-sm hover:bg-[#E8E2D8] transition-colors">
            <LayoutGrid size={22} strokeWidth={2.5} />
          </button>
          <button className="p-2.5 text-[#4A453F] hover:bg-black/5 rounded-full transition-colors">
            <Search size={22} strokeWidth={2.5} />
          </button>
          <div className="w-10 h-10 rounded-full border-2 border-white shadow-lg overflow-hidden ring-4 ring-[#F1EDE4]/30 cursor-pointer hover:scale-105 transition-transform">
            <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=user" alt="Me" className="w-full h-full object-cover" />
          </div>
        </div>
      </header>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto no-scrollbar pb-24">
        {/* Featured Hero Card */}
        <div className="px-6 py-4">
          <div className="relative w-full aspect-[16/9] rounded-[2.5rem] overflow-hidden shadow-2xl border border-black/5 group cursor-pointer">
            <img 
              src="https://images.unsplash.com/photo-1493723843671-1d655e7d98f0?auto=format&fit=crop&w=1000&q=80" 
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-1000" 
              alt="Lost in a Dream"
            />
            {/* Overlay Gradient */}
            <div className="absolute inset-0 bg-gradient-to-r from-black/50 via-black/10 to-transparent" />
            
            <div className="absolute inset-0 flex flex-col justify-center p-8">
              <h2 className="text-4xl font-black text-white mb-1 drop-shadow-lg">Lost in a Dream</h2>
              <p className="text-white/90 text-sm mb-6 font-bold tracking-wide">Cozy anime to place</p>
              <button 
                onClick={() => onPlayProject('sv-founder')}
                className="bg-white text-[#4A453F] px-8 py-3.5 rounded-2xl font-black text-sm w-fit shadow-xl hover:scale-105 active:scale-95 transition-all"
              >
                Begin Reading
              </button>
            </div>
          </div>
        </div>

        {/* Categories Bar */}
        <div className="px-6 py-4 overflow-x-auto no-scrollbar flex gap-3">
          {FILTERS.map(filter => (
            <button
              key={filter.id}
              onClick={() => setActiveFilter(filter.id)}
              className={`flex-none px-6 py-3 rounded-2xl text-sm font-black transition-all flex items-center gap-2 border-2 ${
                activeFilter === filter.id
                  ? 'bg-[#A8E6CF] text-white border-[#A8E6CF] shadow-lg scale-105'
                  : 'bg-[#F1EDE4]/50 text-[#4A453F] border-transparent opacity-70 hover:opacity-100'
              }`}
            >
              {filter.icon && <span className="text-base">{filter.icon}</span>}
              <span>{filter.label}</span>
            </button>
          ))}
        </div>

        {/* Masonry Grid */}
        <div className="px-6 pt-2 pb-10">
          <div className="columns-2 gap-4">
            {MOCK_STORIES.map((story, idx) => (
              <StoryCard 
                key={story.id} 
                story={story} 
                index={idx}
                onPress={onPlayProject} 
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
