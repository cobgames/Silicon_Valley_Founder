import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Download,
  ChevronDown,
  Calendar,
  TrendingUp,
  TrendingDown,
  ChevronLeft,
  ChevronRight,
  Activity,
} from 'lucide-react';
import { WaveChart } from './WaveChart';
import { playSfx } from '@shared/services/audioManager';

interface DailyRecord {
  date: string;
  value: number;
  growth: number;
  isPredictive?: boolean;
}

interface InsightsOverlayProps {
  activeMetric: string;
  metricConfig: any;
  onMetricChange: (m: string) => void;
  onClose: () => void;
  data: DailyRecord[];
  onExport: () => void;
}

export const InsightsOverlay: React.FC<InsightsOverlayProps> = ({
  activeMetric,
  metricConfig,
  onClose,
  data,
  onExport,
  onMetricChange,
}) => {
  const [showMetricDropdown, setShowMetricDropdown] = useState(false);
  const [range, setRange] = useState('7');
  const [currentPage, setCurrentPage] = useState(0);
  const [scrubbedPoint, setScrubbedPoint] = useState<DailyRecord | null>(null);

  const tableData = data.filter((d) => !d.isPredictive).reverse();
  const itemsPerPage = 6;
  const totalPages = Math.ceil(tableData.length / itemsPerPage);
  const paginatedData = tableData.slice(
    currentPage * itemsPerPage,
    (currentPage + 1) * itemsPerPage,
  );

  const currentMetric = metricConfig[activeMetric];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      className="fixed inset-0 bg-[#FDFCF8] z-[200] flex flex-col overflow-hidden"
    >
      {/* 精简 Header */}
      <header className="px-6 py-6 flex items-center justify-between bg-white/50 backdrop-blur-md">
        <button
          onClick={onClose}
          className="p-3 bg-white shadow-sm border border-black/5 rounded-2xl text-[#4A453F] active:scale-90 transition-transform"
        >
          <ArrowLeft size={20} />
        </button>
        <div className="text-center">
          <h3 className="text-sm font-black text-[#4A453F] uppercase tracking-widest">
            数据洞察中心
          </h3>
          <p className="text-[9px] font-bold text-[#4A453F]/40">INSIGHTS EXPLORER</p>
        </div>
        <button
          onClick={onExport}
          className="p-3 bg-white shadow-sm border border-black/5 rounded-2xl text-[#4A453F] active:scale-90 transition-transform"
        >
          <Download size={20} />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto no-scrollbar px-6 pb-24 pt-4">
        {/* 周期选择器 */}
        <div className="flex bg-[#F1EDE4]/50 p-1 rounded-2xl mb-6">
          {['7', '14', '30', 'custom'].map((r) => (
            <button
              key={r}
              onClick={() => {
                setRange(r);
                playSfx('POP');
              }}
              className={`flex-1 py-2.5 text-[10px] font-black rounded-xl transition-all ${range === r ? 'bg-white shadow-sm text-[#4A453F]' : 'text-[#4A453F]/40'}`}
            >
              {r === 'custom' ? '自定义' : `${r}天数据`}
            </button>
          ))}
        </div>

        {/* 核心图表卡片 */}
        <div className="bg-white rounded-[2.5rem] p-8 shadow-[0_10px_40px_rgba(0,0,0,0.02)] border border-black/5 mb-8 relative">
          {/* 指标选择菜单（移入卡片） */}
          <div className="flex justify-between items-start mb-8">
            <div className="relative">
              <button
                onClick={() => setShowMetricDropdown(!showMetricDropdown)}
                className="group flex items-center gap-2 text-left"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-2xl font-black text-[#4A453F] tracking-tight">
                      {currentMetric.label}趋势
                    </h4>
                    <ChevronDown
                      size={18}
                      className={`text-[#4A453F]/20 transition-transform ${showMetricDropdown ? 'rotate-180' : ''}`}
                    />
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <div
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: currentMetric.color }}
                    />
                    <span className="text-[10px] font-bold text-[#4A453F]/40 uppercase tracking-wider">
                      实时同步数据源
                    </span>
                  </div>
                </div>
              </button>

              <AnimatePresence>
                {showMetricDropdown && (
                  <>
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="fixed inset-0 z-40"
                      onClick={() => setShowMetricDropdown(false)}
                    />
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      className="absolute top-full left-0 mt-3 w-48 bg-white rounded-3xl shadow-2xl border border-black/5 p-2 z-50 origin-top-left"
                    >
                      {Object.keys(metricConfig).map((m) => (
                        <button
                          key={m}
                          onClick={() => {
                            onMetricChange(m);
                            setShowMetricDropdown(false);
                            playSfx('POP');
                          }}
                          className={`w-full text-left px-4 py-3 text-xs font-bold rounded-2xl transition-colors flex items-center justify-between ${activeMetric === m ? 'bg-[#F1EDE4] text-[#4A453F]' : 'text-[#4A453F]/60 hover:bg-[#F1EDE4]/50'}`}
                        >
                          {metricConfig[m].label}
                          {activeMetric === m && (
                            <div
                              className="w-1.5 h-1.5 rounded-full"
                              style={{ backgroundColor: metricConfig[m].color }}
                            />
                          )}
                        </button>
                      ))}
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            {/* 实时交互数值展示 */}
            <div className="text-right">
              <AnimatePresence mode="wait">
                <motion.div
                  key={scrubbedPoint ? scrubbedPoint.date : 'total'}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  className="flex flex-col items-end"
                >
                  <span className="text-2xl font-black text-[#4A453F] tabular-nums">
                    {(scrubbedPoint
                      ? scrubbedPoint.value
                      : data[data.length - 4].value
                    ).toLocaleString()}
                  </span>
                  <span className="text-[9px] font-black opacity-30 uppercase tracking-tighter">
                    {scrubbedPoint ? scrubbedPoint.date : '当前最新'}
                  </span>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          <div className="h-44 w-full relative">
            <WaveChart
              data={data}
              color={currentMetric.color}
              // Fixed: Cast DataPoint to DailyRecord because DailyRecord includes 'growth' which DataPoint doesn't
              onHover={(p) => setScrubbedPoint(p as DailyRecord | null)}
            />
          </div>

          {/* 交互提示 */}
          <div className="mt-6 flex items-center justify-center gap-2 opacity-20">
            <Activity size={12} />
            <span className="text-[8px] font-black uppercase tracking-[0.2em]">
              左右滑动查看每日详情
            </span>
          </div>
        </div>

        {/* 明细列表部分 */}
        <section className="px-2">
          <div className="flex justify-between items-center mb-6">
            <h5 className="text-[11px] font-black text-[#4A453F]/40 uppercase tracking-widest">
              每日明细历史
            </h5>
            <div className="flex items-center gap-3">
              <button
                disabled={currentPage === 0}
                onClick={() => setCurrentPage((p) => p - 1)}
                className="p-1 opacity-40 disabled:opacity-10"
              >
                <ChevronLeft size={18} />
              </button>
              <span className="text-[10px] font-bold opacity-30">
                {currentPage + 1}/{totalPages}
              </span>
              <button
                disabled={currentPage >= totalPages - 1}
                onClick={() => setCurrentPage((p) => p + 1)}
                className="p-1 opacity-40 disabled:opacity-10"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {paginatedData.map((row, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="bg-white p-5 rounded-[2rem] border border-black/5 flex items-center justify-between group hover:border-[#A8E6CF]/30 transition-colors"
              >
                <div className="flex flex-col">
                  <span className="text-xs font-black text-[#4A453F]">{row.date}</span>
                  <span className="text-[9px] font-bold opacity-30 uppercase">记录日期</span>
                </div>
                <div className="flex items-center gap-6">
                  <span className="text-sm font-black text-[#4A453F] tabular-nums">
                    {row.value.toLocaleString()}
                  </span>
                  <div
                    className={`w-16 flex items-center justify-end gap-1 text-[10px] font-black ${row.growth >= 0 ? 'text-[#A8E6CF]' : 'text-[#FFB7B2]'}`}
                  >
                    {row.growth >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                    {Math.abs(row.growth)}%
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </section>
      </div>
    </motion.div>
  );
};
