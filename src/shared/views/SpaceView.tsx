import React, { useState, useMemo } from 'react';
import { Plus, Library, Pencil, BarChart3, Eye, CheckCircle2, Calendar } from 'lucide-react';
import { StoryProject } from '../types';
import { SafeImage } from '@shared/components/SafeImage';
import { playSfx } from '@shared/services/audioManager';
import { WaveChart } from '@shared/components/space/WaveChart';
import { InsightsOverlay } from '@shared/components/space/InsightsOverlay';
import { AnimatePresence } from 'framer-motion';
import { useI18n } from '@shared/i18n/useI18n';

type MetricType = 'reads' | 'likes' | 'subs';

const MOCK_PROJECTS: StoryProject[] = [
  {
    id: 'p1',
    title: '午夜咖啡馆',
    status: 'published',
    lastEdited: '2023-10-24',
    reads: 12500,
    likes: 4300,
    subscribers: 850,
    dailyNewReads: 102,
    coverImage:
      'https://images.unsplash.com/photo-1541562232579-512a21360020?auto=format&fit=crop&w=400&q=80',
  },
];

const METRIC_CONFIG = {
  reads: { label: '总阅读量', base: 12500, color: '#A8E6CF' },
  likes: { label: '获赞数', base: 4300, color: '#FFB7B2' },
  subs: { label: '订阅粉丝', base: 850, color: '#B2CEFE' },
};

const generateData = (days: number, base: number): any[] => {
  return Array.from({ length: days + 3 }).map((_, i) => ({
    date: `10-${i + 1}`,
    value: Math.floor(base * (1 + Math.random() * 0.3)),
    growth: Math.floor(Math.random() * 20),
    isPredictive: i >= days,
  }));
};

// Fixed: Added sparks prop to SpaceView component
export const SpaceView: React.FC<{ sparks: number }> = ({ sparks }) => {
  const { t } = useI18n();
  const [activeMetric, setActiveMetric] = useState<MetricType>('reads');
  const [showDetail, setShowDetail] = useState(false);

  const chartData = useMemo(
    () => generateData(7, METRIC_CONFIG[activeMetric].base),
    [activeMetric],
  );

  const handleExport = () => {
    playSfx('SUCCESS');
    // 导出逻辑...
  };

  return (
    <div className="h-full bg-[#FDFCF8] flex flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto no-scrollbar px-6 pt-12 pb-24">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-3xl font-black text-[#4A453F]">{t('space.greeting')}</h2>
          <div className="flex items-center gap-4">
            <div className="bg-white px-3 py-1 rounded-full shadow-sm border border-black/5 text-[#A8E6CF] font-bold text-sm">
              {sparks} ✨
            </div>
            <div className="bg-white p-3 rounded-2xl shadow-sm border border-black/5">
              <Calendar size={20} className="text-[#A8E6CF]" />
            </div>
          </div>
        </div>

        {/* 概览看板 */}
        <div className="bg-white rounded-[2.5rem] shadow-sm border border-black/5 overflow-hidden mb-8">
          <div className="p-8 flex justify-between">
            {Object.keys(METRIC_CONFIG).map((m) => (
              <button
                key={m}
                onClick={() => {
                  setActiveMetric(m as MetricType);
                  playSfx('POP');
                }}
                className={`flex flex-col items-center gap-1 transition-all ${activeMetric === m ? 'scale-110' : 'opacity-30 grayscale'}`}
              >
                <span className="text-2xl font-black text-[#4A453F]">
                  {m === 'reads' ? '12.5k' : m === 'likes' ? '4.3k' : '850'}
                </span>
                <span className="text-[10px] font-bold opacity-40 uppercase">
                  {METRIC_CONFIG[m as MetricType].label.slice(-2)}
                </span>
              </button>
            ))}
          </div>

          <div className="h-28 w-full px-4 cursor-pointer" onClick={() => setShowDetail(true)}>
            <WaveChart data={chartData} color={METRIC_CONFIG[activeMetric].color} />
          </div>
        </div>

        {/* 功能按钮 */}
        <div className="flex gap-4 mb-10">
          <button className="flex-1 bg-[#A8E6CF] py-4 rounded-3xl shadow-sm text-white font-black flex items-center justify-center gap-2">
            <Plus size={20} /> {t('space.newProject')}
          </button>
          <button className="flex-1 bg-[#F1EDE4] py-4 rounded-3xl shadow-sm text-[#4A453F]/60 font-black flex items-center justify-center gap-2">
            <Library size={20} /> {t('space.library')}
          </button>
        </div>

        {/* 项目列表 */}
        <section>
          <h3 className="text-lg font-black text-[#4A453F] mb-6 px-2">{t('space.myWorks')}</h3>
          <div className="space-y-6">
            {MOCK_PROJECTS.map((project) => (
              <div
                key={project.id}
                className="bg-white p-5 rounded-[2rem] shadow-sm border border-black/5 flex items-center gap-5"
              >
                <div className="w-24 h-24 rounded-2xl overflow-hidden shadow-md flex-none border-2 border-white">
                  <SafeImage src={project.coverImage} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-base font-bold text-[#4A453F] truncate">{project.title}</h4>
                  <div className="flex items-center gap-1.5 mt-1">
                    <div className="w-1.5 h-1.5 bg-[#A8E6CF] rounded-full" />
                    <span className="text-[9px] font-black text-[#A8E6CF] uppercase">
                      {t('space.published')}
                    </span>
                  </div>
                  <div className="flex gap-4 mt-4">
                    <ActionButton icon={<Pencil size={12} />} label={t('space.edit')} />
                    <ActionButton
                      icon={<BarChart3 size={12} />}
                      label={t('space.analytics')}
                      onClick={() => setShowDetail(true)}
                    />
                    <ActionButton icon={<Eye size={12} />} label={t('space.quality')} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <AnimatePresence>
        {showDetail && (
          <InsightsOverlay
            activeMetric={activeMetric}
            metricConfig={METRIC_CONFIG}
            // Fixed: Cast string m to MetricType to avoid assignment error
            onMetricChange={(m) => setActiveMetric(m as MetricType)}
            onClose={() => setShowDetail(false)}
            data={chartData}
            onExport={handleExport}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

const ActionButton: React.FC<{ icon: any; label: string; onClick?: () => void }> = ({
  icon,
  label,
  onClick,
}) => (
  <button onClick={onClick} className="flex flex-col items-center gap-1 group">
    <div className="w-9 h-9 rounded-full bg-[#FDFCF8] flex items-center justify-center border border-black/5 text-[#4A453F]/40 group-hover:bg-[#A8E6CF] group-hover:text-white transition-colors">
      {icon}
    </div>
    <span className="text-[8px] font-black text-[#4A453F]/40 uppercase">{label}</span>
  </button>
);
