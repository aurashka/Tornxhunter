import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShoppingCart, RefreshCw, ExternalLink, Clock, 
  AlertCircle, Volume2, VolumeX, 
  Layers, ListOrdered, Settings, X, BellRing,
  UserSearch, ShieldCheck, HeartPulse, MapPin, Users, Filter,
  Swords, Copy
} from 'lucide-react';
import { tornService } from '../services/tornService';
import { TornItem, ComparisonResult, MarketListing } from '../types';

interface MarketCompareProps {
  apiKey: string;
  selectedIds: string[];
  items: Record<string, TornItem>;
  onRemoveItem: (id: string) => void;
  onAddItem: (id: string) => void;
}

interface AlertSettings {
  [itemId: string]: {
    threshold: number;
    enabled: boolean;
  };
}

export const MarketCompare: React.FC<MarketCompareProps> = ({ apiKey, selectedIds, items, onRemoveItem, onAddItem }) => {
  const [comparisons, setComparisons] = useState<Record<string, ComparisonResult>>({});
  const [loadingIds, setLoadingIds] = useState<Set<string>>(new Set());
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [refreshInterval, setRefreshInterval] = useState(30); // Default 30s as requested
  const [timeLeft, setTimeLeft] = useState(30);
  const [viewMode, setViewMode] = useState<'individual' | 'mixed'>('individual');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [alerts, setAlerts] = useState<AlertSettings>({});
  const [showSettings, setShowSettings] = useState<string | null>(null);
  
  // Tactical Intelligence & Filtering
  const [playerIntel, setPlayerIntel] = useState<Record<number, any>>({});
  const [isScanning, setIsScanning] = useState<Set<string>>(new Set());
  const [filters, setFilters] = useState({
    minLevel: 0,
    maxLevel: 100,
    minAge: 0,
    maxAge: 10000,
    onlineOnly: false,
    status: 'All' as 'All' | 'Okay' | 'Hospital' | 'Travel' | 'Abroad'
  });
  const [showFilters, setShowFilters] = useState(false);
  
  // Focused View & Pagination
  const [focusedId, setFocusedId] = useState<string | null>(selectedIds[0] || null);
  const [displayCount, setDisplayCount] = useState<Record<string, number>>({});
  const [mixedDisplayCount, setMixedDisplayCount] = useState(10);

  const loadingIdsRef = useRef<Set<string>>(new Set());
  const refreshTimerRef = useRef<NodeJS.Timeout | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Sync focusedId if it becomes invalid or is null but items exist
  useEffect(() => {
    if (selectedIds.length > 0) {
      if (!focusedId || !selectedIds.includes(focusedId)) {
        setFocusedId(selectedIds[0]);
      }
    } else {
      setFocusedId(null);
    }
  }, [selectedIds, focusedId]);

  const sortedItemIds = useMemo(() => {
    // Priority 1: Focused ID
    // Priority 2: Items hitting alert threshold
    // Priority 3: Market value descending
    return [...selectedIds].sort((a, b) => {
      if (a === focusedId) return -1;
      if (b === focusedId) return 1;

      const compA = comparisons[a];
      const compB = comparisons[b];
      const alertA = alerts[a];
      const alertB = alerts[b];

      const isHotA = alertA?.enabled && compA?.bazaarList?.[0]?.cost <= (alertA.threshold + 10000);
      const isHotB = alertB?.enabled && compB?.bazaarList?.[0]?.cost <= (alertB.threshold + 10000);

      if (isHotA && !isHotB) return -1;
      if (!isHotA && isHotB) return 1;

      return (items[b]?.market_value || 0) - (items[a]?.market_value || 0);
    });
  }, [selectedIds, focusedId, comparisons, alerts, items]);

  useEffect(() => {
    audioRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/5144/5144-preview.mp3'); // Louder siren
    if (audioRef.current) audioRef.current.volume = 1.0;
  }, []);

  const playAlert = useCallback(() => {
    if (soundEnabled && audioRef.current) {
      // Loop 10 times as requested
      let count = 0;
      const playLoop = () => {
        if (count < 10 && audioRef.current) {
          audioRef.current.currentTime = 0;
          audioRef.current.play().catch(e => console.error("Audio play failed", e));
          count++;
          setTimeout(playLoop, 1500); // Wait 1.5s between repeats
        }
      };
      playLoop();
    }
  }, [soundEnabled]);

  const getStatusColor = (intel: any) => {
    if (!intel?.status) return 'text-on-surface/40';
    const state = intel.status.state;
    if (state === 'Okay') return 'text-success font-black';
    if (state === 'Abroad') return 'text-warning font-black';
    return 'text-error font-black';
  };

  const getAgeColor = (age: number) => {
    if (!age) return 'text-on-surface/40';
    if (age < 300) return 'text-success font-black';
    if (age < 500) return 'text-warning font-black';
    if (age < 1000) return 'text-error font-black';
    return 'text-on-surface/60 font-medium';
  };

  const copyUid = (uid: number) => {
    navigator.clipboard.writeText(uid.toString());
  };

  const getRelativeTime = (timestamp?: number) => {
    if (!timestamp) return 'N/A';
    const seconds = Math.floor(Date.now() / 1000 - timestamp);
    if (seconds < 60) return `${seconds}s`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
    return `${Math.floor(seconds / 86400)}d`;
  };

  const fetchMarketData = useCallback(async (id: string, force = false) => {
    if (!force && (loadingIdsRef.current.has(id))) return;

    loadingIdsRef.current.add(id);
    setLoadingIds(new Set(loadingIdsRef.current));

    try {
      const data = await tornService.getWeav3rMarketData(id);
      
      const itemInfo = items[id];
      if (!itemInfo) return;
      
      // Map Weav3r API listings to MarketListing format
      const combinedList: (MarketListing & { sellerName?: string })[] = (data.listings || []).map(l => ({
        ID: l.item_id + l.player_id, 
        cost: l.price,
        quantity: l.quantity,
        seller: l.player_id,
        sellerName: l.player_name,
        source: 'Bazaar' as const,
        updatedAt: l.content_updated
      }));

      const listingsSorted = combinedList.sort((a, b) => a.cost - b.cost);
      
      // Check for price alerts: Only trigger sound on STRICT threshold hit (cost <= alert.threshold)
      const itemAlert = alerts[id];
      if (itemAlert?.enabled && listingsSorted.length > 0) {
        if (listingsSorted[0].cost <= itemAlert.threshold && listingsSorted[0].cost > 1) {
          playAlert();
        }
      }

      setComparisons((prev: Record<string, ComparisonResult>) => ({
        ...prev,
        [id]: {
          itemId: id,
          itemName: itemInfo.name,
          marketValue: data.market_price || itemInfo.market_value || 0,
          lastUpdate: new Date().toLocaleTimeString(),
          bazaarList: listingsSorted // Show all as we'll paginate in UI
        }
      }));
    } catch (err) {
      console.error(`Failed to fetch weav3r market for ${id}`, err);
    } finally {
      loadingIdsRef.current.delete(id);
      setLoadingIds(new Set(loadingIdsRef.current));
    }
  }, [apiKey, items, alerts, playAlert]);

  const refreshAll = useCallback(async () => {
    const promises = selectedIds.map(id => fetchMarketData(id, true));
    await Promise.all(promises);
    setTimeLeft(refreshInterval);
  }, [selectedIds, fetchMarketData, refreshInterval]);

  // Handle auto-refresh timer
  useEffect(() => {
    if (!autoRefresh || selectedIds.length === 0) {
      if (refreshTimerRef.current) clearInterval(refreshTimerRef.current);
      return;
    }

    refreshTimerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          refreshAll();
          return refreshInterval;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (refreshTimerRef.current) clearInterval(refreshTimerRef.current);
    };
  }, [autoRefresh, selectedIds.length, refreshAll, refreshInterval]);

  // Initial fetch
  useEffect(() => {
    selectedIds.forEach(id => {
      if (!comparisons[id]) fetchMarketData(id);
      if (displayCount[id] === undefined) {
        setDisplayCount(prev => ({ ...prev, [id]: 5 }));
      }
    });

    // Cleanup stale comparisons
    setComparisons(prev => {
      const next = { ...prev };
      let changed = false;
      Object.keys(next).forEach(id => {
        if (!selectedIds.includes(id)) {
          delete next[id];
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [selectedIds]);

  const loadMore = (id: string) => {
    setDisplayCount(prev => ({
      ...prev,
      [id]: (prev[id] || 5) + 5
    }));
  };

  const scanIntel = useCallback(async (itemId: string) => {
    if (isScanning.has(itemId)) return;
    
    const comp = comparisons[itemId];
    if (!comp || !comp.bazaarList) return;

    setIsScanning(prev => new Set(prev).add(itemId));
    
    // We only scan players we don't have intel for yet, or top 10
    const playersToScan = comp.bazaarList
      .slice(0, 15)
      .filter(l => l.seller && !playerIntel[l.seller])
      .map(l => l.seller as number);

    if (playersToScan.length === 0) {
      setIsScanning(prev => {
        const next = new Set(prev);
        next.delete(itemId);
        return next;
      });
      return;
    }

    // Process in batches to stay under rate limit
    for (const pid of playersToScan) {
      try {
        const profile = await tornService.getPlayerProfile(pid, apiKey);
        setPlayerIntel(prev => ({ ...prev, [pid]: profile }));
        // Brief delay to be safe
        await new Promise(r => setTimeout(r, 600));
      } catch (e) {
        console.error(`Failed to scan player ${pid}`, e);
        if ((e as Error).message.includes('429')) break; // Stop loop if rate limited
      }
    }

    setIsScanning(prev => {
      const next = new Set(prev);
      next.delete(itemId);
      return next;
    });
  }, [apiKey, comparisons, playerIntel, isScanning]);

  const filteredListings = useCallback((listings: any[]) => {
    return listings;
  }, []);

  const mixedList = useMemo(() => {
    const all = Object.values(comparisons).flatMap(comp => 
      comp.bazaarList.map(listing => ({
        ...listing,
        itemName: comp.itemName,
        itemId: comp.itemId
      }))
    );
    
    // Custom sort: Hits Threshold first (Green/Red zone), then by cost
    const sorted = [...all].sort((a, b) => {
      const alertA = alerts[a.itemId];
      const alertB = alerts[b.itemId];
      
      const thresholdA = alertA?.threshold || 0;
      const thresholdB = alertB?.threshold || 0;

      const isGreenA = alertA?.enabled && a.cost <= thresholdA && a.cost > 0;
      const isYellowA = alertA?.enabled && thresholdA > 0 && a.cost > thresholdA && a.cost <= (thresholdA + 10000);

      const isGreenB = alertB?.enabled && b.cost <= thresholdB && b.cost > 0;
      const isYellowB = alertB?.enabled && thresholdB > 0 && b.cost > thresholdB && b.cost <= (thresholdB + 10000);

      if (isGreenA && !isGreenB) return -1;
      if (!isGreenA && isGreenB) return 1;
      if (isYellowA && !isYellowB) return -1;
      if (!isYellowA && isYellowB) return 1;

      return a.cost - b.cost;
    });

    return filteredListings(sorted);
  }, [comparisons, filteredListings, alerts]);

  const toggleAlert = (itemId: string) => {
    setAlerts(prev => ({
      ...prev,
      [itemId]: {
        ...prev[itemId],
        enabled: !prev[itemId]?.enabled,
        threshold: prev[itemId]?.threshold || 0
      }
    }));
  };

  const updateThreshold = (itemId: string, value: number) => {
    setAlerts(prev => ({
      ...prev,
      [itemId]: {
        threshold: value,
        enabled: true
      }
    }));
  };

  if (selectedIds.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center border-2 border-dashed border-outline/20 rounded-3xl bg-surface-variant/10">
        <ShoppingCart className="w-16 h-16 text-outline/20 mb-4" />
        <h3 className="text-xl font-black text-on-surface uppercase italic">No Targets Locked</h3>
        <p className="text-on-surface-variant max-w-xs mt-2 text-xs font-medium">
          Select high-volume items like Xanax or Caches to begin real-time surveillance.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-2">
           {[['Xanax', '206'], ['Donator Pack', '258'], ['Drug Pack', '618'], ['Feathery Hotel Coupon', '611']].map(([name, id]) => (
             <button 
                key={id}
                onClick={() => onAddItem(id)}
                className="px-4 py-2 bg-primary/10 border border-primary/20 rounded-lg text-[10px] font-black uppercase text-primary hover:bg-primary/20 transition-all"
             >
               + ADD {name}
             </button>
           ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Control Bar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6 p-6 m3-card bg-surface-variant/40 border border-outline relative">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setAutoRefresh(!autoRefresh)}
              className={`w-12 h-12 flex items-center justify-center rounded-xl transition-all ${autoRefresh ? 'bg-primary shadow-[0_0_15px_rgba(59,130,246,0.4)]' : 'bg-outline/20'}`}
            >
               <BellRing className={`${autoRefresh ? 'text-white animate-pulse' : 'text-outline'} w-6 h-6`} />
            </button>
            <div>
              <h2 className="text-2xl font-black text-on-surface uppercase tracking-tighter italic">Live Surveillance</h2>
              <div className="flex items-center gap-2 mt-1">
                <span className={`w-2 h-2 rounded-full ${autoRefresh ? 'bg-success animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.5)]' : 'bg-outline/30'}`} />
                <p className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant opacity-70">
                  System Status: {autoRefresh ? `Synchronizing in ${timeLeft}s` : 'Manual Override'}
                </p>
              </div>
            </div>
          </div>

        <div className="flex flex-wrap items-center gap-3">
            {viewMode === 'individual' && selectedIds.length > 0 && (
               <div className="relative group">
                 <select 
                   value={focusedId || 'all'}
                   onChange={(e) => setFocusedId(e.target.value === 'all' ? null : e.target.value)}
                   className="appearance-none bg-surface-variant/50 border border-outline px-4 py-1.5 pr-10 rounded-full text-[10px] font-black uppercase tracking-widest text-on-surface focus:ring-1 focus:ring-primary outline-none transition-all cursor-pointer"
                 >
                   <option value="all">View All Tracked Targets</option>
                   {selectedIds.map(id => (
                     <option key={id} value={id}>
                       Focus: {items[id]?.name || id}
                     </option>
                   ))}
                 </select>
                 <ListOrdered className="absolute right-3 top-1/2 -translate-y-1/2 w-3 h-3 text-outline pointer-events-none" />
               </div>
             )}

          {/* Freshness Interval */}
          <div className="flex items-center gap-2 bg-surface/50 border border-outline px-3 py-1.5 rounded-full">
            <Settings className="w-3 h-3 text-outline" />
            <span className="text-[9px] font-black text-outline uppercase tracking-wider">Interval:</span>
            <input 
              type="number"
              value={refreshInterval}
              onChange={(e) => {
                const val = Math.max(10, Math.min(600, parseInt(e.target.value) || 10));
                setRefreshInterval(val);
                setTimeLeft(val);
              }}
              className="bg-transparent border-none outline-none font-mono text-[10px] w-8 text-primary font-bold text-center"
            />
            <span className="text-[9px] font-black text-outline uppercase">sec</span>
          </div>

          <button 
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-2 rounded-full transition-all ${soundEnabled ? 'bg-secondary text-white' : 'bg-outline/20 text-outline'}`}
            title={soundEnabled ? "Mute Alerts" : "Unmute Alerts"}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>


          <div className="h-8 w-[1px] bg-outline/20 mx-1 hidden sm:block" />

          <div className="flex bg-surface border border-outline rounded-full p-1 overflow-hidden shadow-inner">
            <button 
              onClick={() => setViewMode('individual')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-black uppercase transition-all ${viewMode === 'individual' ? 'bg-primary text-white' : 'text-on-surface-variant hover:text-on-surface'}`}
            >
              <ListOrdered className="w-3 h-3" /> Grid
            </button>
            <button 
              onClick={() => setViewMode('mixed')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-black uppercase transition-all ${viewMode === 'mixed' ? 'bg-primary text-white' : 'text-on-surface-variant hover:text-on-surface'}`}
            >
              <Layers className="w-3 h-3" /> Combined
            </button>
          </div>

          <button 
            onClick={refreshAll}
            disabled={loadingIds.size > 0}
            className="flex items-center gap-2 px-5 py-2.5 bg-on-surface text-surface rounded-full text-[10px] font-black uppercase hover:shadow-lg active:scale-95 transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingIds.size > 0 ? 'animate-spin' : ''}`} />
            SYNCHRONIZE
          </button>
        </div>
      </div>



      {viewMode === 'individual' ? (
        <div className="grid grid-cols-1 gap-6">
          {sortedItemIds.filter(id => !focusedId || id === focusedId || alerts[id]?.enabled).map(id => {
            const comp = comparisons[id];
            const alert = alerts[id];
            const currentLimit = displayCount[id] || 5;
            const hasMore = comp?.bazaarList && comp.bazaarList.length > currentLimit;
            const proximityThreshold = alert?.threshold ? alert.threshold * 1.05 : 0;
            const isHotAtProximity = alert?.enabled && comp?.bazaarList?.[0]?.cost <= proximityThreshold;
            
            return (
              <motion.div 
                key={id}
                layout
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className={`m3-card bg-surface-variant/20 shadow-xl overflow-hidden p-0 border border-outline relative ${isHotAtProximity ? 'flash-alert ring-2 ring-error/50' : ''}`}
              >
                {/* Item Header */}
                <div className="bg-surface p-4 border-b border-outline flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-surface-variant rounded-xl flex items-center justify-center border border-outline p-2 relative group">
                      <img 
                        src={`https://www.torn.com/images/items/${id}/large.png`} 
                        alt={comp?.itemName}
                        className="w-12 h-12 object-contain"
                        referrerPolicy="no-referrer"
                      />
                      <button 
                        onClick={() => onRemoveItem(id)}
                        className="absolute -top-2 -right-2 w-5 h-5 bg-error text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                    <div>
                      <h3 className="font-black text-xl text-on-surface leading-none uppercase italic tracking-tighter">
                        {comp?.itemName || items[id]?.name}
                      </h3>
                      <div className="flex items-center gap-4 mt-2">
                        <div className="flex items-center gap-1.5 bg-surface-variant px-2 py-0.5 rounded border border-outline">
                          <Clock className="w-3 h-3 text-primary" />
                          <span className="text-[9px] font-mono text-primary font-bold">{comp?.lastUpdate || 'PENDING...'}</span>
                        </div>
                        <div className="flex items-center gap-2">
                           <button 
                              onClick={() => setShowSettings(showSettings === id ? null : id)}
                              className={`flex items-center gap-1 text-[9px] font-black uppercase px-2 py-0.5 rounded border transition-all ${alert?.enabled ? 'bg-error/10 border-error/30 text-error' : 'bg-surface-variant border-outline text-on-surface-variant'}`}
                           >
                              <BellRing className={`w-3 h-3 ${alert?.enabled ? 'animate-bounce' : ''}`} />
                              {alert?.enabled ? `Alert: $${(alert.threshold || 0).toLocaleString()}` : 'Set Alert'}
                           </button>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => scanIntel(id)}
                      disabled={isScanning.has(id)}
                      className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-[9px] font-black uppercase border transition-all ${isScanning.has(id) ? 'bg-primary/20 border-primary/40 text-primary cursor-wait shadow-inner' : 'bg-surface border-outline text-outline hover:bg-primary/5 hover:border-primary/50 hover:text-primary shadow-sm'}`}
                    >
                      {isScanning.has(id) ? (
                        <>
                          <RefreshCw className="w-3 h-3 animate-spin" />
                          Auditing Intelligence...
                        </>
                      ) : (
                        <>
                          <UserSearch className="w-3.5 h-3.5" />
                          Scan Players
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Alert Settings Panel */}
                <AnimatePresence>
                  {showSettings === id && (
                    <motion.div 
                      initial={{ height: 0 }}
                      animate={{ height: 'auto' }}
                      exit={{ height: 0 }}
                      className="overflow-hidden bg-surface border-b border-outline"
                    >
                      <div className="p-4 flex flex-col sm:flex-row items-center gap-4">
                        <div className="flex-1">
                          <label className="text-[10px] font-black uppercase text-outline mb-1 block">Notify when price drops below:</label>
                          <div className="flex items-center gap-2">
                            <input 
                              type="number" 
                              value={alert?.threshold || 0}
                              onChange={(e) => updateThreshold(id, parseInt(e.target.value) || 0)}
                              className="bg-surface-variant border border-outline rounded px-3 py-1.5 font-mono text-sm w-full outline-none focus:border-primary"
                              placeholder="Threshold price..."
                            />
                            <button 
                              onClick={() => toggleAlert(id)}
                              className={`px-4 py-2 rounded font-black text-[10px] uppercase transition-all ${alert?.enabled ? 'bg-error text-white' : 'bg-success text-white'}`}
                            >
                              {alert?.enabled ? 'Disable' : 'Enable'}
                            </button>
                          </div>
                        </div>
                        <p className="text-[9px] text-on-surface-variant max-w-[200px] leading-relaxed italic opacity-70">
                          Enabling alerts will trigger a high-priority sound pulse when a listing meets your target profit range.
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Bazaar List */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-surface/50 border-b border-outline uppercase text-[9px] font-black tracking-widest text-outline">
                        <th className="px-4 py-3 border-r border-outline/10 w-48">Lister / Operator</th>
                        <th className="px-4 py-3 border-r border-outline/10">Player Intel</th>
                        <th className="px-4 py-3 border-r border-outline/10 text-primary">Price</th>
                        <th className="px-4 py-3 border-r border-outline/10">Stock</th>
                        <th className="px-4 py-3 border-r border-outline/10">Listed</th>
                        <th className="px-4 py-3 text-right">Ops</th>
                      </tr>
                    </thead>
                    <tbody>
                      {comp?.bazaarList?.length ? (
                        comp.bazaarList.slice(0, currentLimit).map((listing: any, idx) => {
                          const intel = playerIntel[listing.seller as number];
                          const isAtTarget = alert?.enabled && listing.cost <= alert.threshold;
                          const isYellowZone = alert?.enabled && alert?.threshold && listing.cost > alert.threshold && listing.cost <= (alert.threshold + 10000);
                          
                          return (
                            <tr 
                              key={`${listing.ID}-${idx}`}
                              className={`group border-b border-outline/30 hover:bg-primary/5 transition-colors cursor-pointer 
                                ${isAtTarget ? 'bg-success/20 animate-pulse' : isYellowZone ? 'bg-warning/20' : 'bg-surface'}`}
                            >
                              <td className="px-4 py-3 border-r border-outline/10">
                                <div className="flex flex-col gap-1">
                                  <div className="flex items-center gap-2">
                                    {intel ? (
                                      <div className={`w-2 h-2 rounded-full ${intel.last_action?.status === 'Online' ? 'bg-success shadow-[0_0_8px_rgba(34,197,94,0.5)]' : intel.last_action?.status === 'Idle' ? 'bg-warning' : 'bg-outline'} transition-all`} />
                                    ) : (
                                      <div className={`w-1.5 h-1.5 rounded-full ${listing.source === 'Bazaar' ? 'bg-success/40' : 'bg-primary/40'}`} />
                                    )}
                                    <button 
                                      onClick={() => window.open(`https://www.torn.com/profiles.php?XID=${listing.seller}`, '_blank', 'noopener,noreferrer')}
                                      className="font-black text-xs text-on-surface hover:text-primary transition-colors underline decoration-outline/30"
                                    >
                                      {listing.sellerName || `UID #${listing.seller}`}
                                    </button>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <button 
                                      onClick={() => window.open(`https://www.torn.com/loader.php?sid=attack&user2ID=${listing.seller}`, '_blank', 'noopener,noreferrer')}
                                      className="p-1.5 bg-error/10 text-error hover:bg-error hover:text-white rounded transition-all transition-colors"
                                      title="Initiate Attack"
                                    >
                                      <Swords className="w-3 h-3" />
                                    </button>
                                    <button 
                                      onClick={() => copyUid(listing.seller)}
                                      className="p-1.5 bg-surface-variant text-on-surface-variant hover:bg-on-surface hover:text-white rounded transition-all"
                                      title="Copy Player ID"
                                    >
                                      <Copy className="w-3 h-3" />
                                    </button>
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-3 border-r border-outline/10">
                                {intel ? (
                                  <div className="flex flex-col text-[10px] gap-0.5">
                                    <span className="font-bold flex items-center justify-between">LVL: <span className="text-on-surface">{intel.level}</span></span>
                                    <span className="font-bold flex items-center justify-between">AGE: <span className={getAgeColor(intel.age)}>{intel.age}d</span></span>
                                    <span className="font-bold flex items-center justify-between">STA: <span className={getStatusColor(intel)}>{intel.status?.state}</span></span>
                                  </div>
                                ) : (
                                  <div className="text-[9px] text-outline italic opacity-50">Intel Pending</div>
                                )}
                              </td>
                              <td className="px-4 py-3 border-r border-outline/10">
                                <span className={`font-mono font-black text-sm ${isAtTarget ? 'text-success underline' : isYellowZone ? 'text-warning font-bold' : 'text-on-surface'}`}>
                                  ${(listing.cost || 0).toLocaleString()}
                                </span>
                              </td>
                              <td className="px-4 py-3 border-r border-outline/10 font-mono text-xs font-bold text-on-surface-variant opacity-70">
                                {(listing.quantity || 0).toLocaleString()}
                              </td>
                              <td className="px-4 py-3 border-r border-outline/10 font-mono text-[10px] text-outline text-center">
                                {getRelativeTime(listing.updatedAt)}
                              </td>
                              <td className="px-4 py-3 text-right">
                                <button 
                                  onClick={() => {
                                    const url = listing.source === 'Bazaar' 
                                      ? `https://www.torn.com/bazaar.php#/p=view&userID=${listing.seller}`
                                      : `https://www.torn.com/imarket.php#/p=shop&step=shop&type=${id}`;
                                    window.open(url, '_blank', 'noopener,noreferrer');
                                  }}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-[9px] font-black uppercase transition-all 
                                    ${isAtTarget ? 'bg-success text-white' : isYellowZone ? 'bg-warning text-black' : 'bg-surface border border-outline text-on-surface hover:bg-on-surface hover:text-surface'}`}
                                >
                                  {isAtTarget ? <AlertCircle className="w-3 h-3" /> : <ShoppingCart className="w-3 h-3" />}
                                  {isAtTarget ? 'Buy' : 'View'}
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={6} className="px-6 py-12 text-center text-outline text-[10px] font-black uppercase italic tracking-widest">
                            {loadingIds.has(id) ? 'Scanning Database...' : 'Target Cleared / No Bazaars Online'}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {hasMore && (
                  <div className="p-4 bg-surface border-t border-outline flex justify-center">
                    <button 
                      onClick={() => loadMore(id)}
                      className="px-6 py-2 bg-primary/5 hover:bg-primary/10 border border-primary/20 rounded-full text-[10px] font-black uppercase tracking-widest text-primary transition-all flex items-center gap-2"
                    >
                       Load More Intelligence (+5)
                    </button>
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      ) : (
        <motion.div 
           initial={{ opacity: 0 }}
           animate={{ opacity: 1 }}
           className="m3-card bg-surface overflow-hidden p-0 border border-outline shadow-2xl"
        >
           <div className="bg-primary/5 p-4 border-b border-outline flex items-center justify-between">
              <h3 className="font-black text-lg uppercase italic tracking-tighter">Combined Sector Overview</h3>
              <p className="text-[10px] font-mono text-outline uppercase tracking-widest">Global Order by Price (CHEAPEST FIRST)</p>
           </div>
           <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-variant/30 border-b border-outline uppercase text-[8px] font-black tracking-widest text-outline">
                    <th className="px-4 py-4 border-r border-outline/10">Alpha Assets</th>
                    <th className="px-4 py-4 border-r border-outline/10">Operator / Intel</th>
                    <th className="px-4 py-4 border-r border-outline/10 text-primary">Price</th>
                    <th className="px-4 py-4 border-r border-outline/10 text-center">Stock</th>
                    <th className="px-4 py-4 border-r border-outline/10 text-center">Aged</th>
                    <th className="px-4 py-4 text-right">Go</th>
                  </tr>
                </thead>
                <tbody>
                  {mixedList.length > 0 ? (
                    mixedList.slice(0, mixedDisplayCount).map((listing: any, idx) => {
                      const alert = alerts[listing.itemId];
                      const intel = playerIntel[listing.seller as number];
                      const isAtTarget = alert?.enabled && listing.cost <= alert.threshold;
                      const isYellowZone = alert?.enabled && alert?.threshold && listing.cost > alert.threshold && listing.cost <= (alert.threshold + 10000);
                      
                      return (
                        <tr 
                          key={`${listing.itemId}-${listing.ID}-${idx}`}
                          className={`group border-b border-outline/20 hover:bg-primary/5 transition-colors cursor-pointer 
                            ${isAtTarget ? 'bg-success/20 animate-pulse' : isYellowZone ? 'bg-warning/20' : 'bg-surface'}`}
                        >
                          <td className="px-4 py-3 border-r border-outline/10">
                            <div className="flex items-center gap-2">
                              <img 
                                src={`https://www.torn.com/images/items/${listing.itemId}/small.png`} 
                                alt=""
                                className="w-8 h-8 object-contain opacity-100 shadow-sm rounded bg-surface"
                                referrerPolicy="no-referrer"
                              />
                              <span className="font-bold text-[10px] uppercase text-on-surface group-hover:text-primary transition-colors">
                                {listing.itemName}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3 border-r border-outline/10">
                            <div className="flex items-center gap-3">
                              <div className="flex flex-col gap-1">
                                <div className="flex items-center gap-2">
                                  {intel ? (
                                    <div className={`w-1.5 h-1.5 rounded-full ${intel.last_action?.status === 'Online' ? 'bg-success shadow-sm' : intel.last_action?.status === 'Idle' ? 'bg-warning shadow-sm' : 'bg-outline'} transition-all`} />
                                  ) : (
                                    <div className={`w-1 h-1 rounded-full ${listing.source === 'Bazaar' ? 'bg-success/50' : 'bg-primary/50'}`} />
                                  )}
                                  <button 
                                     onClick={(e) => { e.stopPropagation(); window.open(`https://www.torn.com/profiles.php?XID=${listing.seller}`, '_blank', 'noopener,noreferrer'); }}
                                     className="font-bold text-[10px] text-on-surface hover:text-primary transition-colors underline decoration-outline/20"
                                  >
                                    {listing.sellerName || `#${listing.seller}`}
                                  </button>
                                </div>
                                <div className="flex items-center gap-1">
                                   <button 
                                     onClick={(e) => { e.stopPropagation(); window.open(`https://www.torn.com/loader.php?sid=attack&user2ID=${listing.seller}`, '_blank', 'noopener,noreferrer'); }} 
                                     className="p-1 bg-error/10 text-error rounded hover:bg-error hover:text-white transition-colors"
                                     title="Attack"
                                   >
                                     <Swords className="w-2.5 h-2.5" />
                                   </button>
                                   <button 
                                     onClick={(e) => { e.stopPropagation(); copyUid(listing.seller); }} 
                                     className="p-1 bg-surface-variant text-on-surface-variant rounded hover:bg-on-surface hover:text-white transition-colors"
                                     title="Copy ID"
                                   >
                                     <Copy className="w-2.5 h-2.5" />
                                   </button>
                                </div>
                              </div>
                              {intel && (
                                <div className="hidden sm:flex flex-col text-[7px] font-black uppercase tracking-widest opacity-80">
                                  <span className="text-on-surface">LVL: {intel.level}</span>
                                  <span className={getAgeColor(intel.age)}>AGE: {intel.age}d</span>
                                  <span className={getStatusColor(intel)}>{intel.status?.state}</span>
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3 border-r border-outline/10 font-mono font-black text-xs">
                            <span className={isAtTarget ? 'text-success underline' : isYellowZone ? 'text-warning font-bold' : 'text-on-surface'}>
                              ${(listing.cost || 0).toLocaleString()}
                            </span>
                          </td>
                          <td className="px-4 py-3 border-r border-outline/10 font-mono text-[9px] opacity-60 text-center">
                             {(listing.quantity || 0).toLocaleString()}
                          </td>
                          <td className="px-4 py-3 border-r border-outline/10 font-mono text-[9px] text-center opacity-50">
                            {getRelativeTime(listing.updatedAt)}
                          </td>
                          <td className="px-4 py-3 text-right">
                             <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const url = listing.source === 'Bazaar' 
                                    ? `https://www.torn.com/bazaar.php#/p=view&userID=${listing.seller}`
                                    : `https://www.torn.com/imarket.php#/p=shop&step=shop&type=${listing.itemId}`;
                                  window.open(url, '_blank', 'noopener,noreferrer');
                                }}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-[8px] font-black uppercase transition-all 
                                  ${isAtTarget ? 'bg-success text-white' : isYellowZone ? 'bg-warning text-black' : 'bg-surface border border-outline text-on-surface hover:bg-on-surface hover:text-surface'}`}
                             >
                                {isAtTarget ? <AlertCircle className="w-2.5 h-2.5" /> : <ExternalLink className="w-2.5 h-2.5" />}
                                {isAtTarget ? 'BUY' : 'GO'}
                             </button>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-outline text-[10px] font-black uppercase italic tracking-widest">
                        Initializing Global Sort...
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
           </div>
           
           {mixedList.length > mixedDisplayCount && (
              <div className="p-4 bg-surface border-t border-outline flex justify-center">
                <button 
                  onClick={() => setMixedDisplayCount(prev => prev + 10)}
                  className="px-8 py-2.5 bg-primary/10 hover:bg-primary/20 border border-primary/30 rounded-full text-[10px] font-black uppercase tracking-widest text-primary transition-all flex items-center gap-2"
                >
                  Expand Global Manifest (+10)
                </button>
              </div>
           )}
        </motion.div>
      )}
    </div>
  );
};

