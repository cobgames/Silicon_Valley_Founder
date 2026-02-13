
import React, { useState, useRef } from 'react';
import { Card, Choice } from '../types';
import { playSfx } from '../services/audioManager';
import { getAssetMapImageSrc } from '../core/assetMap';

interface GameCardProps {
  card: Card;
  projectId?: string;
  onSwipe: (direction: 'left' | 'right') => void;
  onHover: (choice: Choice | null) => void;
}

export const GameCard: React.FC<GameCardProps> = ({ card, projectId, onSwipe, onHover }) => {
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [exitDirection, setExitDirection] = useState<'left' | 'right' | null>(null);
  const startX = useRef(0);
  
  const screenWidth = typeof window !== 'undefined' ? window.innerWidth : 375;
  const threshold = Math.min(screenWidth * 0.25, 150);
  const hoverThreshold = 20;

  const handleStart = (clientX: number) => {
    if (exitDirection) return;
    setIsDragging(true);
    startX.current = clientX;
    
    // JUICE: Play paper rustle sound when touching the card
    playSfx('SWIPE_START');
  };

  const handleMove = (clientX: number) => {
    if (!isDragging || exitDirection) return;
    const diff = clientX - startX.current;
    setDragX(diff);
    
    if (diff > hoverThreshold) onHover(card.right);
    else if (diff < -hoverThreshold) onHover(card.left);
    else onHover(null);
  };

  const handleEnd = () => {
    setIsDragging(false);
    if (dragX > threshold) {
      setExitDirection('right');
      setDragX(1000);
      onHover(null);
      
      // JUICE: Crisp pop sound when decision is made
      playSfx('POP');
      
      setTimeout(() => onSwipe('right'), 200);
    } else if (dragX < -threshold) {
      setExitDirection('left');
      setDragX(-1000);
      onHover(null);

      // JUICE: Crisp pop sound when decision is made
      playSfx('POP');

      setTimeout(() => onSwipe('left'), 200);
    } else {
      setDragX(0);
      onHover(null);
    }
  };

  const onTouchStart = (e: React.TouchEvent) => handleStart(e.touches[0].clientX);
  const onTouchMove = (e: React.TouchEvent) => handleMove(e.touches[0].clientX);
  const onMouseDown = (e: React.MouseEvent) => handleStart(e.clientX);
  const onMouseMove = (e: React.MouseEvent) => handleMove(e.clientX);
  
  const rotation = (dragX / screenWidth) * 20;
  const opacityLeft = Math.min(Math.max(dragX / (-threshold), 0), 1);
  const opacityRight = Math.min(Math.max(dragX / threshold, 0), 1);

  // Use distinct colors for card categories to make them feel like "suits" or different character types
  const getCardColor = (category: string) => {
    if (category.includes("MUSK")) return "#EF4444"; // Red
    if (category.includes("AI")) return "#10B981"; // Green
    if (category.includes("FRAUD")) return "#8B5CF6"; // Purple
    // Generic hashing for others
    let hash = 0;
    for (let i = 0; i < category.length; i++) hash = category.charCodeAt(i) + ((hash << 5) - hash);
    const c = (hash & 0x00FFFFFF).toString(16).toUpperCase();
    return '#' + '00000'.substring(0, 6 - c.length) + c;
  };
  const bgColor = getCardColor(card.category);
  const avatarSeed = card.image_prompt.replace(/\s/g, '');
  const mappedCardImage = projectId ? getAssetMapImageSrc(projectId, card.id, 'image') : null;
  const cardImageSrc = mappedCardImage || `https://api.dicebear.com/7.x/avataaars/svg?seed=${avatarSeed}&backgroundColor=transparent`;

  // URGENT STYLING
  const isUrgent = card.is_urgent;
  const borderClass = isUrgent ? 'border-red-600' : 'border-[#2C241B]';
  const shadowClass = isUrgent ? 'shadow-[0_0_30px_rgba(239,68,68,0.6)]' : 'shadow-2xl';

  return (
    <div className="relative w-full max-w-[320px] aspect-[4/5] mx-auto mt-2 touch-none select-none z-10 perspective-1000">
      
      {/* Background Shadow Card (The 'Stack' effect) */}
      <div className="absolute inset-0 bg-[#2C241B] rounded-3xl transform translate-y-3 translate-x-2 z-0 opacity-20"></div>

      {/* Main Active Card */}
      <div 
        className={`absolute inset-0 bg-white rounded-3xl border-[6px] ${borderClass} ${shadowClass} z-10 overflow-hidden cursor-grab active:cursor-grabbing`}
        style={{ 
          transform: `translateX(${dragX}px) rotate(${rotation}deg)`,
          transition: isDragging ? 'none' : 'transform 0.4s cubic-bezier(0.2, 0.8, 0.2, 1)',
        }}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={handleEnd}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={handleEnd}
        onMouseLeave={handleEnd}
      >
        {/* Urgent Stripes Overlay */}
        {isUrgent && (
           <div className="absolute top-0 left-0 w-full h-4 urgent-stripes z-50 border-b-2 border-black opacity-80"></div>
        )}
        {isUrgent && (
           <div className="absolute bottom-0 left-0 w-full h-4 urgent-stripes z-50 border-t-2 border-black opacity-80"></div>
        )}

        {/* Flat Color Background Header (Like a sky or wall) */}
        <div 
            className="w-full h-full flex flex-col items-center relative"
            style={{ backgroundColor: bgColor }} 
        >
            {/* Urgent Stamp */}
            {isUrgent && (
                <div className="absolute top-8 right-4 transform rotate-12 z-20 border-4 border-red-700 text-red-700 px-2 py-1 font-black text-xl tracking-widest opacity-80 mix-blend-multiply rounded-lg pointer-events-none">
                    CRISIS
                </div>
            )}

            {/* Image Container - Center cropped */}
            <div className="flex-1 w-full flex items-center justify-center p-4">
                 <img 
                    src={cardImageSrc}
                    alt="Character"
                    className="w-full h-full object-contain drop-shadow-lg filter contrast-125"
                    draggable={false}
                />
            </div>

            {/* Bottom Name Tag Area (Optional, for card source/name look) */}
            <div className={`w-full h-16 ${isUrgent ? 'bg-red-800' : 'bg-[#2C241B]'} absolute bottom-0 flex items-center justify-center`}>
                 <span className="text-[#C8B88A] font-black uppercase tracking-widest text-lg">
                    {card.category.replace('GENERIC', 'EVENT').replace('STORY_', '')}
                 </span>
            </div>

            {/* OVERLAYS - Typography needs to be super bold and clear */}
            <div 
                className="absolute inset-0 flex items-center justify-center pointer-events-none z-30"
                style={{ opacity: opacityRight }}
            >
                 <div className="bg-[#2C241B] text-white px-6 py-4 rounded-xl transform -rotate-6 border-4 border-white shadow-xl">
                    <h3 className="text-2xl font-black uppercase tracking-wider text-center">
                        {card.right.text}
                    </h3>
                 </div>
            </div>

            <div 
                className="absolute inset-0 flex items-center justify-center pointer-events-none z-30"
                style={{ opacity: opacityLeft }}
            >
                <div className="bg-[#2C241B] text-white px-6 py-4 rounded-xl transform rotate-6 border-4 border-white shadow-xl">
                    <h3 className="text-2xl font-black uppercase tracking-wider text-center">
                        {card.left.text}
                    </h3>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};
