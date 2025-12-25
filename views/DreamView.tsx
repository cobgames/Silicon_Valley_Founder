
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Feather, Plus, History, Sparkles, ChevronRight, Save, Play } from 'lucide-react';
import { playSfx } from '../services/audioManager';

type DreamViewMode = 'menu' | 'studio';

export const DreamView: React.FC = () => {
  const [mode, setMode] = useState<DreamViewMode>('menu');
  const [draftTitle, setDraftTitle] = useState("Untilted Dream");
  const [cardText, setCardText] = useState("You wake up in a field of glass flowers...");

  if (mode === 'menu') {
    return (
      <div className="h-full bg-[#FDFCF8] flex flex-col px-6 pt-12">
        <div className="mb-10">
          <span className="text-[10px] font-black uppercase tracking-[0.4em] text-[#4A453F]/30 block mb-2">DREAM STUDIO</span>
          <h2 className="text-4xl font-black text-[#4A453F]">Forge a Reality.</h2>
        </div>

        {/* Daily Prompts */}
        <div className="mb-8">
          <h3 className="text-xs font-black uppercase tracking-widest text-[#4A453F]/40 mb-4">Daily Inspirations</h3>
          <div className="flex gap-4 overflow-x-auto no-scrollbar">
            {['Rainy Tokyo', 'Lost Library', 'Star Whale'].map(p => (
              <div key={p} className="flex-none w-40 aspect-[3/4] bg-[#A8E6CF]/20 rounded-3xl p-4 flex flex-col justify-between border border-[#A8E6CF]/30">
                <Sparkles size={20} className="text-[#A8E6CF]" />
                <span className="font-black text-sm text-[#4A453F] leading-tight">{p}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <button 
            onClick={() => { playSfx('START'); setMode('studio'); }}
            className="w-full py-6 bg-[#4A453F] text-white rounded-[2rem] flex items-center justify-between px-8 shadow-xl hover:scale-[1.02] transition-all"
          >
            <div className="flex items-center gap-4">
              <Plus size={24} />
              <span className="text-lg font-black tracking-tight">Start New Dream</span>
            </div>
            <ChevronRight opacity={0.4} />
          </button>

          <div className="bg-white border border-black/5 p-6 rounded-[2rem] shadow-sm">
            <div className="flex items-center gap-3 mb-4 opacity-40">
              <History size={16} />
              <span className="text-[10px] font-black uppercase tracking-widest">Recent Drafts</span>
            </div>
            <div className="space-y-4">
              {['Project Sanctuary v1', 'Cyber Noodle Shop'].map(d => (
                <div key={d} className="flex items-center justify-between group cursor-pointer" onClick={() => setMode('studio')}>
                  <span className="font-bold text-[#4A453F]">{d}</span>
                  <ChevronRight size={14} className="opacity-0 group-hover:opacity-40" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full bg-white flex flex-col overflow-hidden">
      <header className="px-6 h-20 flex items-center justify-between border-b border-black/5">
        <button onClick={() => setMode('menu')} className="text-xs font-black opacity-40">BACK</button>
        <div className="text-center">
          <input 
            value={draftTitle} onChange={e => setDraftTitle(e.target.value)}
            className="text-sm font-black text-[#4A453F] text-center focus:outline-none bg-transparent"
          />
        </div>
        <div className="flex gap-2">
           <button className="p-2 bg-black/5 rounded-xl"><Save size={18} /></button>
           <button className="p-2 bg-[#A8E6CF] rounded-xl"><Play size={18} /></button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto no-scrollbar p-6 flex flex-col items-center">
        {/* Card Simulator */}
        <div className="w-full max-w-[280px] aspect-[4/5] bg-[#F1EDE4] rounded-[2.5rem] shadow-2xl overflow-hidden relative border-8 border-white mb-8">
           <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
           <div className="absolute inset-x-0 bottom-0 p-6">
              <textarea 
                value={cardText} onChange={e => setCardText(e.target.value)}
                className="w-full bg-transparent text-white font-serif italic text-lg text-center focus:outline-none resize-none no-scrollbar"
                rows={4}
              />
           </div>
        </div>

        {/* Branching Tray */}
        <div className="w-full space-y-3">
          <h3 className="text-[10px] font-black uppercase tracking-[0.3em] opacity-30 text-center mb-4">Branching Logic</h3>
          <div className="flex gap-3">
             <div className="flex-1 bg-rose-50 p-4 rounded-3xl border border-rose-100">
               <span className="text-[8px] font-black text-rose-300 block mb-1">LEFT SWIPE</span>
               <input className="w-full bg-transparent text-xs font-bold focus:outline-none" placeholder="Target Card ID..." />
             </div>
             <div className="flex-1 bg-emerald-50 p-4 rounded-3xl border border-emerald-100">
               <span className="text-[8px] font-black text-emerald-300 block mb-1">RIGHT SWIPE</span>
               <input className="w-full bg-transparent text-xs font-bold focus:outline-none" placeholder="Target Card ID..." />
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};
