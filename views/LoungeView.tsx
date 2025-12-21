
import React, { useState } from 'react';
import { LoungePost } from '../types';

const MOCK_POSTS: LoungePost[] = [
  {
    id: 'p1', userId: 'u1', userName: 'CozyCreator', type: 'inspiration',
    imageUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=600&q=80',
    contentText: 'A quiet morning in the hidden library, where the dust motes dance like fireflies.',
    promptMetadata: { seed: '42', style: 'Soft Watercolor', prompt: 'Hidden library, magical atmosphere, golden hour' },
    stickers: { '🔥': 12, '✨': 8, '🍵': 5 }
  },
  {
    id: 'p2', userId: 'u2', userName: 'PixelWizard', type: 'help',
    contentText: 'How do I generate a character holding a glowing sword without it looking like a lightsaber?',
    stickers: { '🙌': 3, '💡': 1 }
  }
];

export const LoungeView: React.FC = () => {
  const [subTab, setSubTab] = useState<'inspiration' | 'tavern'>('inspiration');

  return (
    <div className="h-full flex flex-col">
      <div className="flex p-4 gap-4 justify-center">
        <button 
          onClick={() => setSubTab('inspiration')}
          className={`px-4 py-2 rounded-full font-bold text-sm transition-all ${subTab === 'inspiration' ? 'bg-[#5D4037] text-white shadow-lg' : 'text-[#5D4037] opacity-50'}`}
        >
          Inspiration
        </button>
        <button 
          onClick={() => setSubTab('tavern')}
          className={`px-4 py-2 rounded-full font-bold text-sm transition-all ${subTab === 'tavern' ? 'bg-[#5D4037] text-white shadow-lg' : 'text-[#5D4037] opacity-50'}`}
        >
          Tavern
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-20">
        {subTab === 'inspiration' ? (
          <div className="flex flex-col gap-6">
            {MOCK_POSTS.filter(p => p.type === 'inspiration').map(post => (
              <div key={post.id} className="bg-white rounded-3xl overflow-hidden shadow-sm border border-[#5D4037]/5 group">
                <div className="relative aspect-[4/5] overflow-hidden">
                  <img src={post.imageUrl} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" alt="Moment" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex flex-col justify-end p-6">
                    <p className="text-white font-serif italic text-lg leading-tight mb-4">"{post.contentText}"</p>
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-peach-100 border-2 border-white shadow-sm" />
                        <span className="text-white text-xs font-bold uppercase tracking-widest">{post.userName}</span>
                      </div>
                      <button 
                        onClick={() => alert(`Prompt copied: ${post.promptMetadata?.prompt}`)}
                        className="bg-white/20 hover:bg-white/40 backdrop-blur-md text-white text-[10px] font-black px-3 py-1.5 rounded-full border border-white/20 transition-all"
                      >
                        TRY STYLE
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {MOCK_POSTS.filter(p => p.type !== 'inspiration').map(post => (
              <div key={post.id} className="bg-white p-4 rounded-2xl shadow-sm border border-dashed border-[#5D4037]/20 flex flex-col">
                <span className={`text-[8px] font-black px-2 py-0.5 rounded-full w-fit mb-2 ${post.type === 'help' ? 'bg-red-50 text-red-500' : 'bg-green-50 text-green-500'}`}>
                  {post.type.toUpperCase()}
                </span>
                <p className="text-xs text-[#5D4037] font-medium leading-relaxed flex-1">{post.contentText}</p>
                <div className="mt-4 flex flex-wrap gap-1">
                  {Object.entries(post.stickers).map(([emoji, count]) => (
                    <div key={emoji} className="bg-[#FDF6E3] px-1.5 py-0.5 rounded text-[10px] flex items-center gap-1 border border-[#5D4037]/5">
                      <span>{emoji}</span>
                      <span className="font-bold opacity-60">{count}</span>
                    </div>
                  ))}
                  <button className="bg-white px-2 py-0.5 rounded text-[10px] border border-[#5D4037]/10">+</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
