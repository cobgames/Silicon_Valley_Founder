
import React from 'react';
import { Product } from '../types';

interface SupplyViewProps {
  sparks: number;
  setSparks: (val: number) => void;
}

const PRODUCTS: Product[] = [
  { id: 'p1', name: 'Espresso Cup', description: 'Tiny but mighty. +50 Sparks', price: 0.99, icon: '☕', category: 'energy', sparkValue: 50 },
  { id: 'p2', name: 'French Press', description: 'Deep focus. +300 Sparks', price: 4.99, icon: '⚱️', category: 'energy', sparkValue: 300 },
  { id: 'p3', name: 'The Library Card', description: 'Cozy Club Membership', price: 9.99, icon: '🪪', category: 'club' },
  { id: 'p4', name: 'Neon Sticker Pack', description: '12 Cyberpunk Stickers', price: 50, icon: '🌈', category: 'gift' },
];

export const SupplyView: React.FC<SupplyViewProps> = ({ sparks, setSparks }) => {
  const renderShelf = (category: string, title: string) => (
    <div className="mb-8">
      <h3 className="px-6 text-[10px] font-black uppercase tracking-[0.3em] text-[#5D4037]/40 mb-3">{title}</h3>
      <div className="flex overflow-x-auto px-6 gap-4 pb-4 no-scrollbar">
        {PRODUCTS.filter(p => p.category === category).map(product => (
          <button
            key={product.id}
            onClick={() => {
              if (product.sparkValue) setSparks(sparks + product.sparkValue);
              else alert(`Purchased: ${product.name}`);
            }}
            className="flex-none w-40 bg-white p-4 rounded-3xl shadow-sm border border-[#5D4037]/5 flex flex-col items-center text-center hover:scale-105 transition-transform"
          >
            <div className="text-4xl mb-3 drop-shadow-md">{product.icon}</div>
            <div className="font-black text-sm text-[#5D4037] leading-tight mb-1">{product.name}</div>
            <div className="text-[10px] text-gray-400 italic mb-3 line-clamp-2">{product.description}</div>
            <div className="mt-auto bg-[#FDF6E3] px-3 py-1 rounded-full text-xs font-black text-[#5D4037]">
              {typeof product.price === 'number' && product.price < 10 ? `$${product.price}` : `✨ ${product.price}`}
            </div>
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="h-full flex flex-col pt-4">
      <div className="px-6 mb-6">
        <h2 className="text-3xl font-black text-[#5D4037] leading-none">The Supply</h2>
        <p className="text-sm italic opacity-60">Grab a cup of creativity.</p>
      </div>

      <div className="flex-1 overflow-y-auto pb-24">
        {renderShelf('energy', 'Creative Fuel')}
        {renderShelf('club', 'Cozy Club Membership')}
        {renderShelf('gift', 'Digital Gifts')}
      </div>
    </div>
  );
};
