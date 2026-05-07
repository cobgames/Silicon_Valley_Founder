import React, { useRef, useState } from 'react';
import { Card, Choice } from '../types';
import { playSfx } from '@shared/services/audioManager';
import { getAssetMapImageSrc } from '@core/assetMap';

interface GameCardProps {
  card: Card;
  projectId?: string;
  onSwipe: (direction: 'left' | 'right') => void;
  onHover: (choice: Choice | null) => void;
  fitContainer?: boolean;
  compact?: boolean;
  ultraCompact?: boolean;
}

export const GameCard: React.FC<GameCardProps> = ({
  card,
  projectId,
  onSwipe,
  onHover,
  fitContainer,
  compact,
  ultraCompact,
}) => {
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
  const opacityLeft = Math.min(Math.max(dragX / -threshold, 0), 1);
  const opacityRight = Math.min(Math.max(dragX / threshold, 0), 1);

  const avatarSeed = card.image_prompt.replace(/\s/g, '');
  const mappedCardImage = projectId ? getAssetMapImageSrc(projectId, card.id, 'image') : null;
  const cardImageSrc =
    mappedCardImage ||
    `https://api.dicebear.com/7.x/avataaars/svg?seed=${avatarSeed}&backgroundColor=transparent`;

  // URGENT STYLING
  const isUrgent = card.is_urgent;
  const borderClass = isUrgent ? 'border-[#C53C2D]' : 'border-[rgba(255,255,255,0.82)]';
  const shadowClass = isUrgent
    ? 'shadow-[0_18px_40px_rgba(197,60,45,0.36)]'
    : 'shadow-[0_20px_46px_rgba(15,23,42,0.35)]';
  const categorySize = ultraCompact ? 10 : 11;
  const bodySize = ultraCompact ? 13 : compact ? 14 : 15;
  const choiceSize = ultraCompact ? 12 : 14;

  return (
    <div
      className={`relative aspect-[3/4] mx-auto mt-1 mb-1 touch-none select-none z-10 ${fitContainer ? 'w-full h-full max-w-none' : 'w-full max-w-[352px]'}`}
      style={{ perspective: 1000 }}
    >
      <div className="absolute inset-0 rounded-[32px] bg-black/30 translate-y-2 z-0" />
      <div
        className={`absolute inset-0 rounded-[32px] border-[4px] ${borderClass} ${shadowClass} z-10 overflow-hidden cursor-grab active:cursor-grabbing`}
        style={{
          transform: `translateX(${dragX}px) rotate(${rotation}deg)`,
          transition: isDragging ? 'none' : 'transform 0.4s cubic-bezier(0.2, 0.8, 0.2, 1)',
          backgroundColor: '#E8D9C7',
        }}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={handleEnd}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={handleEnd}
        onMouseLeave={handleEnd}
      >
        {isUrgent && (
          <div
            className="absolute top-3 right-3 z-30 rounded-full border border-[#FAD2CF] bg-[rgba(197,60,45,0.92)] px-3 py-1 font-black uppercase tracking-[0.12em] text-white shadow-[0_6px_18px_rgba(0,0,0,0.28)]"
            style={{ fontSize: categorySize }}
          >
            Crisis
          </div>
        )}

        <img
          src={cardImageSrc}
          alt={card.text}
          className="absolute inset-0 w-full h-full object-cover"
          draggable={false}
        />

        <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/45 to-transparent pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/62 via-black/24 to-transparent pointer-events-none" />

        <div className="absolute top-3 left-3 z-20">
          <span
            className="inline-flex rounded-full border border-white/80 bg-black/40 px-3 py-1 font-black tracking-[0.12em] uppercase text-white backdrop-blur-sm"
            style={{ fontSize: categorySize }}
          >
            {card.category.replace('STORY_', '').replace('GENERIC', 'EVENT')}
          </span>
        </div>

        <div className="absolute bottom-4 left-4 right-4 z-20">
          <p
            className="leading-snug font-bold text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.72)]"
            style={{
              fontSize: bodySize,
              maxHeight: ultraCompact ? '2.5em' : '2.7em',
              overflow: 'hidden',
            }}
          >
            {card.text}
          </p>
        </div>

        <div
          className="absolute inset-0 flex items-center justify-center pointer-events-none z-30"
          style={{ opacity: opacityRight }}
        >
          <div className="max-w-[84%] rounded-2xl border border-white/80 bg-[rgba(18,84,56,0.92)] px-4 py-3 text-white shadow-[0_14px_32px_rgba(0,0,0,0.28)]">
            <h3 className="font-black leading-snug text-center" style={{ fontSize: choiceSize }}>
              {card.right.text}
            </h3>
          </div>
        </div>

        <div
          className="absolute inset-0 flex items-center justify-center pointer-events-none z-30"
          style={{ opacity: opacityLeft }}
        >
          <div className="max-w-[84%] rounded-2xl border border-white/80 bg-[rgba(153,53,45,0.92)] px-4 py-3 text-white shadow-[0_14px_32px_rgba(0,0,0,0.28)]">
            <h3 className="font-black leading-snug text-center" style={{ fontSize: choiceSize }}>
              {card.left.text}
            </h3>
          </div>
        </div>
      </div>
    </div>
  );
};
