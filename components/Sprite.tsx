
import React from 'react';
import { SpriteSheetData } from '../types';

interface SpriteProps {
  sheetSrc: string; // URL or import path of the image
  sheetData: SpriteSheetData; // The JSON object
  spriteId: string; // The specific frame name (e.g. "espresso")
  className?: string;
  size?: number; // Optional override size in px (Target UI size)
}

export const Sprite: React.FC<SpriteProps> = ({ 
  sheetSrc, 
  sheetData, 
  spriteId, 
  className = "",
  size
}) => {
  const frameData = sheetData.frames[spriteId];

  if (!frameData) {
    console.warn(`Sprite "${spriteId}" not found in sheet data.`);
    // Debug: Red box for missing key
    return <div className={`bg-red-500/50 ${className}`} style={{ width: size, height: size }} />;
  }

  const { x, y, w, h } = frameData.frame;
  const { w: sheetW, h: sheetH } = sheetData.meta.size;

  // Calculate scaling factor if a target size is provided
  // Example: Source is 512px, Target is 72px. Scale = 0.14
  const scale = size ? size / w : 1;
  
  // Apply scale to the background dimensions and position
  const bgWidth = sheetW * scale;
  const bgHeight = sheetH * scale;
  const bgX = -x * scale;
  const bgY = -y * scale;

  return (
    <div 
      className={`inline-block ${className}`}
      style={{
        width: size || w,
        height: size || h,
        // Fallback color to see the box if image fails
        backgroundColor: 'rgba(0,0,0,0.05)', 
        backgroundImage: `url(${sheetSrc})`,
        backgroundPosition: `${bgX}px ${bgY}px`,
        backgroundSize: `${bgWidth}px ${bgHeight}px`,
        backgroundRepeat: 'no-repeat',
        // High quality filtering since we are downscaling significantly (512 -> ~72)
        imageRendering: 'auto' 
      }}
      role="img"
      aria-label={spriteId}
    />
  );
};
