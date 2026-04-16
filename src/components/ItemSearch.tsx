import React, { useState, useMemo } from 'react';
import { Search, CheckCircle2, Circle } from 'lucide-react';
import { TornItem } from '../types';

interface ItemSearchProps {
  items: Record<string, TornItem>;
  selectedIds: string[];
  onSelect: (id: string) => void;
}

export const ItemSearch: React.FC<ItemSearchProps> = ({ items, selectedIds, onSelect }) => {
  const [query, setQuery] = useState('');

  const filteredItems = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    return (Object.entries(items) as [string, TornItem][])
      .filter(([_, item]) => item.name.toLowerCase().includes(q))
      .slice(0, 10);
  }, [items, query]);

  return (
    <div className="m3-card border border-outline">
      <div className="flex items-center gap-3 mb-4 bg-surface rounded-xl px-4 py-2 border border-outline/50">
        <Search className="text-outline w-5 h-5" />
        <input
          type="text"
          value={query}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setQuery(e.target.value)}
          placeholder="Search items to compare..."
          className="flex-1 bg-transparent border-none outline-none text-on-surface placeholder:text-outline"
        />
      </div>

      <div className="space-y-1 max-h-[400px] overflow-y-auto pr-2">
        {filteredItems.length > 0 ? (
          filteredItems.map(([id, item]) => (
            <button
              key={id}
              onClick={() => onSelect(id)}
              className={`w-full flex items-center justify-between p-3 rounded-xl transition-all ${
                selectedIds.includes(id) 
                  ? 'bg-primary-container text-on-primary-container' 
                  : 'hover:bg-surface-variant/50 text-on-surface'
              }`}
            >
              <div className="flex items-center gap-3">
                <img 
                  src={`https://www.torn.com/images/items/${id}/small.png`} 
                  alt={item.name}
                  className="w-8 h-8 object-contain"
                  referrerPolicy="no-referrer"
                />
                <div className="text-left">
                  <p className="font-medium text-sm leading-tight">{item.name}</p>
                  <p className="text-[10px] opacity-70 uppercase tracking-tighter">{item.type}</p>
                </div>
              </div>
              {selectedIds.includes(id) ? (
                <CheckCircle2 className="w-5 h-5 text-primary" />
              ) : (
                <Circle className="w-5 h-5 text-outline opacity-30" />
              )}
            </button>
          ))
        ) : query.trim() ? (
          <p className="text-center py-8 text-on-surface-variant text-sm italic">No items found</p>
        ) : (
          <div className="text-center py-8 text-on-surface-variant text-sm">
            <p className="mb-4 font-black uppercase text-[10px] tracking-widest opacity-60">Strategic Recommendations</p>
            <div className="relative">
              <div className="flex overflow-x-auto gap-2 pb-4 no-scrollbar px-2 -mx-2">
                {[
                  'Xanax', 'Donator Pack', 'Drug Pack', 
                  'Small Arms Cache', 'Melee Cache', 'Armor Cache', 
                  'Medium Arms Cache', 'High Quality Arms Cache',
                  'FHC', 'Points', 'Erotic DVD',
                  'Armalite M-15A4', 'Combat Vest',
                  'Teddy Bear', 'Sheep', 'Jaguar', 'Nessie'
                ].map(tag => (
                  <button 
                    key={tag}
                    onClick={() => setQuery(tag)}
                    className="flex-shrink-0 px-4 py-2 bg-surface-variant/30 border border-outline/30 rounded-full text-[9px] font-black uppercase tracking-widest text-on-surface hover:bg-primary hover:text-white hover:border-primary transition-all shadow-sm"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
