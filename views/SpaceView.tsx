
import React from 'react';
import { StoryProject } from '../types';

const MOCK_PROJECTS: StoryProject[] = [
  { id: 's1', title: 'The Silent Clock', status: 'published', lastEdited: '2h ago', reads: 1240, coverImage: 'https://images.unsplash.com/photo-1509130298739-651801c76e96?auto=format&fit=crop&w=300&q=80' },
  { id: 's2', title: 'Beyond the Veil', status: 'draft', lastEdited: 'Yesterday', reads: 0, coverImage: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=300&q=80' },
];

export const SpaceView: React.FC<{ sparks: number }> = ({ sparks }) => {
  return (
    <div className="h-full flex flex-col overflow-y-auto no-scrollbar pt-4 px-6 pb-24">
      {/* Cockpit Card */}
      <div className="bg-[#5D4037] p-6 rounded-[2rem] text-[#FDF6E3] shadow-xl mb-8">
        <div className="flex justify-between items-start mb-6">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest opacity-60">MY COCKPIT</span>
            <h2 className="text-3xl font-black italic">Creator Dashboard</h2>
          </div>
          <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center text-2xl">✨</div>
        </div>
        
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-white/10 p-4 rounded-2xl">
            <span className="text-[8px] font-black uppercase opacity-60">TOTAL READS</span>
            <div className="text-2xl font-black">2.4k</div>
          </div>
          <div className="bg-white/10 p-4 rounded-2xl">
            <span className="text-[8px] font-black uppercase opacity-60">FOLLOWERS</span>
            <div className="text-2xl font-black">412</div>
          </div>
        </div>

        {/* Mini Chart Visualization */}
        <div className="w-full h-20 flex items-end justify-between gap-1 opacity-50">
          {[40, 70, 45, 90, 65, 80, 50].map((h, i) => (
            <div key={i} className="flex-1 bg-white rounded-t-sm" style={{ height: `${h}%` }} />
          ))}
        </div>
        <div className="text-[8px] font-black text-center mt-2 opacity-40">READS OVER LAST 7 DAYS</div>
      </div>

      {/* Project Management */}
      <div className="mb-8">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-black text-[#5D4037]">Projects</h3>
          <div className="flex gap-2 text-[10px] font-black opacity-40">
            <button className="underline">DRAFTS</button>
            <button>PUBLISHED</button>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          {MOCK_PROJECTS.map(project => (
            <div key={project.id} className="bg-white p-3 rounded-2xl shadow-sm border border-[#5D4037]/5 flex items-center gap-4">
              <img src={project.coverImage} className="w-16 h-16 rounded-xl object-cover shadow-sm" alt="Cover" />
              <div className="flex-1">
                <h4 className="font-bold text-[#5D4037]">{project.title}</h4>
                <p className="text-[10px] opacity-40 uppercase font-black">{project.status} • {project.lastEdited}</p>
              </div>
              <div className="text-right">
                <div className="text-sm font-black text-[#5D4037]">{project.reads}</div>
                <div className="text-[8px] font-black opacity-30">READS</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Review Mode Button (Placeholder) */}
      <button className="w-full py-4 bg-white border-2 border-dashed border-[#5D4037]/20 rounded-2xl text-[#5D4037]/40 font-black text-xs uppercase tracking-widest hover:border-[#5D4037]/40 transition-all">
        + Start New Dream
      </button>
    </div>
  );
};
