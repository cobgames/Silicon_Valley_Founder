
import React, { useState } from 'react';

export const DreamView: React.FC = () => {
  const [text, setText] = useState("Your story begins here...");
  const [leftChoice, setLeftChoice] = useState("Run away");
  const [rightChoice, setRightChoice] = useState("Stay and fight");

  return (
    <div className="h-full flex flex-col p-6 items-center justify-center">
      <div className="w-full max-w-xs mb-8">
        <span className="text-[10px] font-black uppercase tracking-[0.4em] text-[#5D4037]/30 block text-center mb-10">DREAM STUDIO</span>
        
        {/* The Card Editor */}
        <div className="relative aspect-[4/5] bg-white rounded-[3rem] shadow-2xl border-8 border-white overflow-hidden group">
          <div className="absolute inset-0 bg-[#FDF6E3]/50" />
          <div className="absolute inset-0 flex flex-col items-center justify-center p-8">
            <button className="w-16 h-16 rounded-full bg-[#5D4037]/10 flex items-center justify-center text-3xl mb-4 hover:scale-110 transition-transform">
              ✨
            </button>
            <textarea 
              value={text} 
              onChange={(e) => setText(e.target.value)}
              className="w-full bg-transparent text-center font-serif italic text-xl text-[#5D4037] focus:outline-none resize-none no-scrollbar"
              rows={4}
            />
          </div>
          <div className="absolute bottom-0 inset-x-0 h-2 bg-[#5D4037]/5" />
        </div>
      </div>

      {/* Logic Tray */}
      <div className="w-full space-y-4">
        <div className="flex items-center gap-4 bg-white/50 p-4 rounded-2xl border border-[#5D4037]/5">
          <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center text-sm">⬅️</div>
          <input 
            value={leftChoice} 
            onChange={(e) => setLeftChoice(e.target.value)}
            className="flex-1 bg-transparent font-bold text-sm text-[#5D4037] focus:outline-none"
            placeholder="Left swipe outcome..."
          />
        </div>
        <div className="flex items-center gap-4 bg-white/50 p-4 rounded-2xl border border-[#5D4037]/5">
          <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center text-sm">➡️</div>
          <input 
            value={rightChoice} 
            onChange={(e) => setRightChoice(e.target.value)}
            className="flex-1 bg-transparent font-bold text-sm text-[#5D4037] focus:outline-none"
            placeholder="Right swipe outcome..."
          />
        </div>
      </div>

      <div className="mt-8 flex gap-4">
        <button className="px-6 py-2 bg-[#5D4037] text-white rounded-full font-black text-xs uppercase tracking-widest shadow-lg">Save Draft</button>
        <button className="px-6 py-2 border-2 border-[#5D4037] text-[#5D4037] rounded-full font-black text-xs uppercase tracking-widest">Preview</button>
      </div>
    </div>
  );
};
