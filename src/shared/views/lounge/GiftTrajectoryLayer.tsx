import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export interface GiftBurst {
  id: string;
  emoji: string;
  toX: number;
  toY: number;
}

interface GiftTrajectoryLayerProps {
  bursts: GiftBurst[];
}

export const GiftTrajectoryLayer: React.FC<GiftTrajectoryLayerProps> = ({ bursts }) => {
  return (
    <div className="pointer-events-none fixed inset-0 z-[250] overflow-hidden">
      <AnimatePresence>
        {bursts.map((burst) => (
          <motion.div
            key={burst.id}
            initial={{ x: 0, y: 0, scale: 0.8, opacity: 0 }}
            animate={{
              x: burst.toX,
              y: burst.toY,
              scale: [0.8, 1.15, 1.0],
              opacity: [0, 1, 1, 0],
            }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
            className="absolute left-1/2 top-[75%] text-4xl drop-shadow-lg"
            style={{ transform: 'translate(-50%, -50%)' }}
          >
            {burst.emoji}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
