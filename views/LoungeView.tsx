
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Wand2, Briefcase, X, Sparkles, Loader2 } from 'lucide-react';
import { LoungePost, Sticker, PlacedSticker } from '../types';
import { loungeService } from '../services/loungeService';
import { playSfx } from '../services/audioManager';
import { SafeImage } from '../components/SafeImage';
import { ALL_STICKERS } from '../data/stickers';

export const LoungeView: React.FC = () => {
  const [posts, setPosts] = useState<LoungePost[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [stickerDrawerOpen, setStickerDrawerOpen] = useState(false);
  const [selectedPost, setSelectedPost] = useState<LoungePost | null>(null);

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      const data = await loungeService.getPosts();
      setPosts(data as any);
      setIsLoading(false);
    };
    loadData();
  }, []);

  const handleStyleSync = (post: LoungePost) => {
    const { prompt, seed, style } = post.generationData;
    navigator.clipboard.writeText(`Prompt: ${prompt}\nSeed: ${seed}\nStyle: ${style}`);
    setToast("Style acquired! ✨");
    playSfx('SUCCESS');
    setTimeout(() => setToast(null), 3000);
  };

  const handleGiftSticker = (sticker: Sticker) => {
    if (!selectedPost) return;
    
    const newSticker: PlacedSticker = {
      id: Math.random().toString(),
      emoji: sticker.emoji,
      x: 30 + Math.random() * 40,
      y: 30 + Math.random() * 40,
    };

    setPosts(prev => prev.map(p => 
      p.id === selectedPost.id ? { ...p, placedStickers: [...p.placedStickers, newSticker] } : p
    ));
    
    playSfx('POP');
    setStickerDrawerOpen(false);
    setSelectedPost(null);
  };

  return (
    <div className="h-full flex flex-col bg-[#FDFCF8] overflow-hidden">
      <header className="px-6 pt-8 pb-4">
        <h2 className="text-4xl font-black text-[#4A453F]">The Lounge</h2>
        <p className="text-sm font-bold opacity-40 italic">Style copying & Gifting sanctuary.</p>
      </header>

      <div className="flex-1 overflow-y-auto no-scrollbar px-4 pb-24">
        {isLoading ? (
          <div className="h-full flex flex-col items-center justify-center opacity-20"><Loader2 className="animate-spin mb-4" /></div>
        ) : (
          <div className="columns-2 gap-4">
            {posts.map((post) => (
              <motion.div key={post.id} className="relative mb-4 break-inside-avoid rounded-2xl overflow-hidden bg-white shadow-sm border border-black/5 group">
                <div className="relative">
                  <SafeImage src={post.imageUrl} className="w-full" />
                  
                  {/* Placed Stickers */}
                  {post.placedStickers?.map(ps => (
                    <motion.div 
                      key={ps.id} 
                      initial={{ scale: 0 }} animate={{ scale: 1 }}
                      className="absolute text-2xl drop-shadow-md pointer-events-none"
                      style={{ left: `${ps.x}%`, top: `${ps.y}%` }}
                    >
                      {ps.emoji}
                    </motion.div>
                  ))}

                  {/* Overlays */}
                  <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-3">
                    <button onClick={() => handleStyleSync(post)} className="self-start p-2 bg-white/20 backdrop-blur-md rounded-xl text-white border border-white/40 hover:bg-white/40"><Wand2 size={18} /></button>
                    <button 
                      onClick={() => { setSelectedPost(post); setStickerDrawerOpen(true); }} 
                      className="self-end p-2 bg-[#A8E6CF] text-black rounded-xl shadow-lg hover:scale-110 active:scale-95 transition-all"
                    >
                      <Briefcase size={20} />
                    </button>
                  </div>
                </div>
                <div className="p-3">
                  <h4 className="text-[11px] font-black truncate">{post.title}</h4>
                  <div className="flex items-center gap-2 mt-1 opacity-50">
                    <img src={post.userAvatar} className="w-4 h-4 rounded-full" />
                    <span className="text-[9px] font-bold">@{post.userName}</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Sticker Drawer */}
      <AnimatePresence>
        {stickerDrawerOpen && (
          <motion.div 
            initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
            className="fixed bottom-0 inset-x-0 bg-white rounded-t-[2rem] shadow-2xl z-[200] p-6 pb-12"
          >
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-black text-[#4A453F]">Select a Sticker to Gift</h3>
              <button onClick={() => setStickerDrawerOpen(false)} className="p-2"><X /></button>
            </div>
            <div className="grid grid-cols-4 gap-4">
              {ALL_STICKERS.map(s => (
                <button 
                  key={s.id} onClick={() => handleGiftSticker(s)}
                  className="aspect-square bg-[#FDFCF8] rounded-2xl flex items-center justify-center text-3xl border border-black/5 hover:border-[#A8E6CF]"
                >
                  {s.emoji}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div initial={{ y: 50 }} animate={{ y: 0 }} exit={{ y: 50 }} className="fixed bottom-24 left-1/2 -translate-x-1/2 bg-[#4A453F] text-white px-6 py-3 rounded-2xl shadow-xl flex items-center gap-2 z-[300]">
            <Sparkles size={16} className="text-[#A8E6CF]" /><span className="text-xs font-black uppercase tracking-widest">{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
