
import React from 'react';

const PROJECTS = [
  { 
    id: 'sv-founder', 
    title: 'Silicon Valley Founder', 
    author: 'Nexus Lead', 
    tags: ['Satire', 'Strategy', 'Business'], 
    heat: 8900, 
    cover: 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=600&q=80',
    description: 'Balance money and sanity to survive the tech world.'
  },
  { 
    id: '2', 
    title: 'Clockwork Hearts', 
    author: 'Nia', 
    tags: ['Steampunk', 'Romance'], 
    heat: 1200, 
    cover: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=400&q=80',
    description: 'A tale of gears and forbidden love.'
  },
  { 
    id: '3', 
    title: 'Midnight Tea', 
    author: 'Ghosty', 
    tags: ['Cozy', 'Short'], 
    heat: 89, 
    cover: 'https://images.unsplash.com/photo-1544787210-2211dca21667?auto=format&fit=crop&w=400&q=80',
    description: 'Warm your soul with a cup of stories.'
  },
];

interface ExploreViewProps {
  onPlayProject: (id: string) => void;
}

export const ExploreView: React.FC<ExploreViewProps> = ({ onPlayProject }) => {
  return (
    <div className="h-full flex flex-col pt-4 overflow-y-auto no-scrollbar pb-20">
      <div className="px-6 mb-8">
        <h1 className="text-4xl font-black text-[#5D4037] leading-none mb-2">Good morning,</h1>
        <p className="text-lg font-serif italic opacity-60 text-[#5D4037]">Which path will you follow today?</p>
      </div>

      <div className="px-6 space-y-8">
        {PROJECTS.map(project => (
          <div 
            key={project.id} 
            className="relative group cursor-pointer"
            onClick={() => onPlayProject(project.id)}
          >
            <div className="aspect-[16/10] rounded-[2.5rem] overflow-hidden shadow-2xl relative">
              <img src={project.cover} className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110" alt="Cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent p-6 flex flex-col justify-end">
                <div className="flex gap-2 mb-2">
                  {project.tags.map(tag => (
                    <span key={tag} className="bg-white/20 backdrop-blur-md text-white text-[8px] font-black uppercase px-2 py-1 rounded-full border border-white/10">
                      {tag}
                    </span>
                  ))}
                </div>
                <h2 className="text-3xl font-black text-white leading-none mb-1">{project.title}</h2>
                <div className="flex justify-between items-center mt-2">
                  <span className="text-white/60 text-[10px] font-bold uppercase tracking-widest">By {project.author}</span>
                  <span className="text-[#FBBF24] font-black text-sm">🔥 {project.heat}</span>
                </div>
              </div>
            </div>
            {/* Soft shadow decoration */}
            <div className="absolute -bottom-4 inset-x-8 h-8 bg-[#5D4037]/10 blur-xl rounded-full -z-10" />
          </div>
        ))}
      </div>
    </div>
  );
};
