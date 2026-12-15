import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { addWatchlist, removeWatchlist } from '../services/api';
interface WLState { symbols: string[]; toggle: (symbol: string, stockId?: string) => Promise<void>; has: (s: string) => boolean; setAll: (s: string[]) => void }
export const useWatchlist = create<WLState>()(persist((set, get) => ({
  symbols: [],
  setAll: (symbols) => set({ symbols }),
  has: (s) => get().symbols.includes(s),
  toggle: async (symbol, stockId) => {
    const has = get().has(symbol);
    set({ symbols: has ? get().symbols.filter(x => x !== symbol) : [...get().symbols, symbol] });
    try { if (has) await removeWatchlist(stockId || symbol); else await addWatchlist(symbol); } catch { /* offline: localStorage copy retained */ }
  },
}), { name: 'stockai-watchlist' }));
