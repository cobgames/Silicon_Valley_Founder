import React, { useState } from 'react';
import { Ending, Role, GameState } from '../types';
import { playSfx } from '@shared/services/audioManager';
import { getAssetMapImageSrc } from '@core/assetMap';

interface ShareCardProps {
  gameState: GameState;
  role: Role;
  ending: Ending;
  seriesTitle?: string;
  projectId?: string;
}

export const ShareCard: React.FC<ShareCardProps> = ({
  gameState,
  role,
  ending,
  seriesTitle,
  projectId,
}) => {
  const [copied, setCopied] = useState(false);
  const mappedAvatar = projectId ? getAssetMapImageSrc(projectId, role.id, 'avatar') : null;
  const avatarSrc =
    mappedAvatar ||
    `https://api.dicebear.com/7.x/avataaars/svg?seed=${role.avatar_prompt}&backgroundColor=transparent`;

  // Style configs based on Ending Type
  const isBad = ending.type === 'BAD_END';
  const isLegendary =
    ending.type === 'LEGENDARY_END' || ending.type === 'GOOD_END' || ending.type === 'SCIFI_END';
  const isWeird = ending.type === 'WEIRD_END';

  let cardStyle = 'bg-[#f3f4f6] text-black border-4 border-black'; // Default Newspaper
  let headerTitle = 'BREAKING NEWS';
  let headerColor = 'bg-black text-white';
  let accentColor = 'border-black';

  if (isLegendary) {
    cardStyle = 'bg-[#FFFBEB] text-[#78350F] border-4 border-[#F59E0B]'; // Forbes Gold
    headerTitle = 'TIME MAGAZINE';
    headerColor = 'bg-[#B91C1C] text-white'; // Red like TIME
    accentColor = 'border-[#F59E0B]';
  } else if (isWeird) {
    cardStyle = 'bg-[#111827] text-[#10B981] border-4 border-[#10B981]'; // Matrix/SciFi
    headerTitle = 'SYSTEM LOG';
    headerColor = 'bg-[#10B981] text-black';
    accentColor = 'border-[#10B981]';
  } else if (isBad) {
    cardStyle = 'bg-[#e5e5e5] text-[#1f2937] border-4 border-[#374151] grayscale'; // Noir/Mugshot
    headerTitle = 'POLICE REPORT';
    headerColor = 'bg-[#374151] text-white';
    accentColor = 'border-[#374151]';
  }

  // Generate QR Code URL (pointing to current page)
  const currentUrl =
    typeof window !== 'undefined' ? window.location.href : 'https://projectsanctuary.local';
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(currentUrl)}&bgcolor=${isWeird ? '111827' : 'ffffff'}&color=${isWeird ? '10B981' : '000000'}`;

  const handleCopy = () => {
    const title = seriesTitle || 'Project Sanctuary';
    const hashtag = `#${title.replace(/[^a-zA-Z0-9]+/g, '') || 'ProjectSanctuary'}`;
    const shareText = `🎭 ${title}\n\n🏷️ Role: ${role.name}\n🏆 Ending: ${ending.title}\n🗓️ Survived: ${gameState.turnCount} turns\n🌱 Seed: ${gameState.seed}\n\nPlay here: ${currentUrl} ${hashtag}`;
    navigator.clipboard.writeText(shareText);
    playSfx('SUCCESS');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="w-full max-w-sm mx-auto mb-6 perspective-1000">
      {/* Visual Card */}
      <div
        className={`relative p-0 rounded-xl shadow-2xl overflow-hidden transform rotate-1 transition-transform hover:rotate-0 ${cardStyle}`}
      >
        {/* Header Bar */}
        <div
          className={`py-3 text-center font-black uppercase tracking-[0.2em] text-sm shadow-md z-10 relative ${headerColor}`}
        >
          {headerTitle}
        </div>

        <div className="p-5 flex flex-col items-center relative">
          {/* Date / Seed Stamp */}
          <div className="absolute top-2 right-4 text-[8px] font-mono opacity-50 text-right leading-tight">
            <div>{new Date().toLocaleDateString()}</div>
            <div>SEED: {gameState.seed}</div>
          </div>

          {/* Avatar Mugshot/Portrait */}
          <div
            className={`w-28 h-28 rounded-full border-[6px] overflow-hidden mb-4 bg-white relative shadow-lg mt-2 ${accentColor}`}
          >
            <img src={avatarSrc} className="w-full h-full scale-110" />
            {isBad && (
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center transform -rotate-12">
                <span className="border-4 border-red-500 text-red-500 font-black text-xl px-2 py-1 rounded bg-black/80">
                  BUSTED
                </span>
              </div>
            )}
            {isLegendary && (
              <div className="absolute inset-0 flex items-end justify-center">
                <span className="bg-[#F59E0B] text-white text-[10px] font-bold px-2 py-0.5 rounded-t-lg w-full text-center">
                  PERSON OF THE YEAR
                </span>
              </div>
            )}
          </div>

          <h2 className="text-3xl font-black uppercase text-center leading-none mb-2 tracking-tighter drop-shadow-sm">
            {ending.title}
          </h2>

          <div className="grid grid-cols-2 gap-3 w-full mb-5">
            <div className={`border-2 p-2 rounded-lg text-center ${accentColor} bg-white/10`}>
              <div className="text-[10px] font-black uppercase opacity-60">SURVIVED</div>
              <div className="text-2xl font-black font-mono">
                {gameState.turnCount} <span className="text-xs">DAYS</span>
              </div>
            </div>
            <div className={`border-2 p-2 rounded-lg text-center ${accentColor} bg-white/10`}>
              <div className="text-[10px] font-black uppercase opacity-60">FOUNDER</div>
              <div className="text-xs font-bold leading-tight mt-1 truncate px-1">{role.name}</div>
            </div>
          </div>

          <p className="font-serif italic text-sm text-center opacity-90 leading-relaxed mb-6 border-y-2 border-dashed border-current py-4 w-full">
            "{ending.text}"
          </p>

          {/* Footer with QR */}
          <div className="w-full flex items-center justify-between gap-4 mt-auto pt-2 opacity-80">
            <div className="flex flex-col text-left">
              <span className="text-[10px] font-black uppercase tracking-widest mb-1">
                CHALLENGE ME
              </span>
              <span className="text-[8px] font-mono leading-tight max-w-[120px]">
                Scan to play this seed and beat my score.
              </span>
              <span className="text-[12px] font-black mt-1">
                {seriesTitle || '#ProjectSanctuary'}
              </span>
            </div>
            <div className="bg-white p-1 rounded-sm border border-black/10">
              <img src={qrCodeUrl} alt="QR Code" className="w-16 h-16 mix-blend-multiply" />
            </div>
          </div>
        </div>
      </div>

      {/* Action Button */}
      <button
        onClick={handleCopy}
        className="w-full bg-[#2C241B] text-[#C8B88A] font-bold py-3 rounded-xl shadow-lg flex items-center justify-center gap-2 hover:bg-black transition-colors border-b-4 border-black active:border-b-0 active:translate-y-1"
      >
        <span>{copied ? 'COPIED TEXT!' : 'COPY REPORT'}</span>
        {!copied && <span className="text-xl">📋</span>}
      </button>

      <div className="text-center mt-3 text-[10px] opacity-40 uppercase font-black tracking-widest">
        Take a screenshot to share on social media
      </div>
    </div>
  );
};
