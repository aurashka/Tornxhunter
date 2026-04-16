import React, { useState, useEffect } from 'react';
import { LogOut, TrendingUp, AlertTriangle, AlertCircle, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { tornService } from '../services/tornService';
import { TornItem } from '../types';
import { ItemSearch } from './ItemSearch';
import { MarketCompare } from './MarketCompare';

interface DashboardProps {
  apiKey: string;
  onLogout: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ apiKey, onLogout }) => {
  const [items, setItems] = useState<Record<string, TornItem>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [briefExtended, setBriefExtended] = useState(false);
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>(() => {
    const saved = localStorage.getItem('torn_surveillance_ids');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('torn_surveillance_ids', JSON.stringify(selectedItemIds));
  }, [selectedItemIds]);

  useEffect(() => {
    const fetchItems = async () => {
      try {
        const data = await tornService.getItems(apiKey);
        if (data.items) {
          setItems(data.items);
        } else {
          setError("Invalid API Key or API Error");
        }
      } catch (err) {
        setError("Failed to connect to Torn API");
      } finally {
        setLoading(false);
      }
    };
    fetchItems();
  }, [apiKey]);

  const handleSelectItem = (id: string) => {
    setSelectedItemIds((prev: string[]) => 
      prev.includes(id) ? prev.filter((i: string) => i !== id) : [...prev, id]
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-primary font-medium">Loading Torn Items...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-surface/80 backdrop-blur-md border-b border-outline px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <TrendingUp className="text-white w-5 h-5" />
          </div>
          <h1 className="text-lg font-bold text-on-surface hidden sm:block">Torn Market Hub</h1>
        </div>

        <div className="flex items-center gap-4">
          <button 
            onClick={onLogout}
            className="flex items-center gap-2 text-on-surface-variant hover:text-error transition-colors text-sm font-medium"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden xs:block">Logout</span>
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 space-y-6">
        {error ? (
          <div className="m3-card bg-error/10 border-error/20 flex items-center gap-3 text-error">
            <AlertTriangle className="w-6 h-6" />
            <p>{error}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Search & Selection */}
            <div className="lg:col-span-4 space-y-6">
              <ItemSearch 
                items={items} 
                selectedIds={selectedItemIds} 
                onSelect={handleSelectItem} 
              />
              
              <div className="m3-card bg-secondary-container/20 border border-secondary/20 overflow-hidden">
                <div className="flex items-center justify-between mb-3 text-secondary">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-5 h-5" />
                    <h3 className="font-black uppercase italic tracking-tighter">Mission Briefing</h3>
                  </div>
                  <button 
                    onClick={() => setBriefExtended(!briefExtended)}
                    className="p-1 hover:bg-secondary/10 rounded-full transition-all"
                  >
                    <motion.div animate={{ rotate: briefExtended ? 180 : 0 }}>
                      <ChevronDown className="w-4 h-4" />
                    </motion.div>
                  </button>
                </div>
                
                <AnimatePresence>
                  {briefExtended && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                    >
                      <p className="text-xs font-medium text-on-secondary-container leading-relaxed mb-4">
                        Select key assets from the manifest to establish real-time price surveillance across all major Bazaars and the Item Market. Track price fluctuations and pinpoint optimal acquisition Windows.
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>

                {selectedItemIds.length > 0 && (
                  <button 
                    onClick={() => setSelectedItemIds([])}
                    className="w-full py-2 bg-secondary/10 border border-secondary/20 rounded text-[9px] font-black uppercase tracking-widest text-secondary hover:bg-secondary/20 transition-all"
                  >
                    Abort All Tracks ({selectedItemIds.length})
                  </button>
                )}
              </div>
            </div>

            {/* Right Column: Comparison Results */}
            <div className="lg:col-span-8">
              <MarketCompare 
                apiKey={apiKey} 
                selectedIds={selectedItemIds} 
                items={items}
                onRemoveItem={handleSelectItem}
                onAddItem={handleSelectItem}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
