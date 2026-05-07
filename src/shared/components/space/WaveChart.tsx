import React, { useRef, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface DataPoint {
  date: string;
  value: number;
  isPredictive?: boolean;
}

interface WaveChartProps {
  data: DataPoint[];
  color: string;
  height?: number;
  showPulse?: boolean;
  onHover?: (point: DataPoint | null) => void;
}

export const WaveChart: React.FC<WaveChartProps> = ({
  data,
  color,
  height = 100,
  showPulse = true,
  onHover,
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const getPath = (pointsData: DataPoint[], type: 'solid' | 'dashed' | 'fill') => {
    if (pointsData.length < 2) return '';
    const maxValue = Math.max(...pointsData.map((d) => d.value)) * 1.2 || 1;
    const width = 400;

    const points = pointsData.map((d, i) => ({
      x: (i / (pointsData.length - 1)) * width,
      y: height - (d.value / maxValue) * height,
    }));

    let path = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const cpX = p0.x + (p1.x - p0.x) / 2;

      if (type === 'solid' && pointsData[i + 1].isPredictive) break;
      path += ` C ${cpX} ${p0.y}, ${cpX} ${p1.y}, ${p1.x} ${p1.y}`;
    }

    if (type === 'fill') path += ` V ${height} H 0 Z`;
    return path;
  };

  const handleInteraction = (clientX: number) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const percentage = Math.max(0, Math.min(1, x / rect.width));
    const index = Math.round(percentage * (data.length - 1));

    if (index !== hoverIndex) {
      setHoverIndex(index);
      onHover?.(data[index]);
    }
  };

  const handleLeave = () => {
    setHoverIndex(null);
    onHover?.(null);
  };

  // 基础点位计算
  const maxValue = Math.max(...data.map((d) => d.value)) * 1.2 || 1;
  const currentIdx = data.findIndex((d) => d.isPredictive) - 1;
  const pulsePos = data[currentIdx]
    ? {
        x: (currentIdx / (data.length - 1)) * 400,
        y: height - (data[currentIdx].value / maxValue) * height,
      }
    : null;

  // 交互点位计算
  const scrubPoint =
    hoverIndex !== null
      ? {
          x: (hoverIndex / (data.length - 1)) * 400,
          y: height - (data[hoverIndex].value / maxValue) * height,
        }
      : null;

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 400 ${height}`}
      className="w-full h-full overflow-visible cursor-crosshair touch-none"
      onMouseMove={(e) => handleInteraction(e.clientX)}
      onTouchMove={(e) => handleInteraction(e.touches[0].clientX)}
      onMouseLeave={handleLeave}
      onTouchEnd={handleLeave}
    >
      <defs>
        <linearGradient id={`chartGrad-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>

      <motion.path
        initial={false}
        animate={{ d: getPath(data, 'fill') }}
        fill={`url(#chartGrad-${color.replace('#', '')})`}
        transition={{ duration: 0.5 }}
      />

      <motion.path
        initial={false}
        animate={{ d: getPath(data, 'solid') }}
        fill="none"
        stroke={color}
        strokeWidth="4"
        strokeLinecap="round"
        transition={{ duration: 0.5 }}
      />

      <motion.path
        initial={false}
        animate={{ d: getPath(data, 'dashed') }}
        fill="none"
        stroke={color}
        strokeWidth="3"
        strokeDasharray="6,4"
        opacity="0.4"
        transition={{ duration: 0.5 }}
      />

      {/* 活跃状态点（呼吸感） */}
      {showPulse && pulsePos && hoverIndex === null && (
        <motion.g animate={{ x: pulsePos.x, y: pulsePos.y }}>
          <circle r="8" fill={color} opacity="0.2">
            <animate attributeName="r" values="6;10;6" dur="2s" repeatCount="indefinite" />
          </circle>
          <circle r="4" fill="white" stroke={color} strokeWidth="3" />
        </motion.g>
      )}

      {/* Scrubbing 交互层 */}
      <AnimatePresence>
        {scrubPoint && (
          <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {/* 垂直辅助线 */}
            <line
              x1={scrubPoint.x}
              y1={0}
              x2={scrubPoint.x}
              y2={height}
              stroke={color}
              strokeWidth="1"
              strokeDasharray="4,4"
              opacity="0.5"
            />
            {/* Fixed: Removed non-standard 'shadow' prop from circle element */}
            <circle
              cx={scrubPoint.x}
              cy={scrubPoint.y}
              r="6"
              fill={color}
              stroke="white"
              strokeWidth="2"
            />
          </motion.g>
        )}
      </AnimatePresence>
    </svg>
  );
};
