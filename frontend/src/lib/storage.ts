import AsyncStorage from '@react-native-async-storage/async-storage';

const BORROW_FILTERS_KEY = 'borrow:filters';
const RECENT_SEARCHES_KEY = 'borrow:recentSearches';
const MAX_RECENT_SEARCHES = 5;

export type BorrowFilters = {
  category: string | null;
  condition: string | null;
  maxDeposit: string | null;
  dates: [string | null, string | null];
  sort: 'relevance' | 'evidence' | 'newest';
};

export async function loadBorrowFilters(): Promise<Partial<BorrowFilters> | null> {
  try {
    const stored = await AsyncStorage.getItem(BORROW_FILTERS_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

export async function saveBorrowFilters(filters: Partial<BorrowFilters>): Promise<void> {
  try {
    await AsyncStorage.setItem(BORROW_FILTERS_KEY, JSON.stringify(filters));
  } catch {
    // ignore
  }
}

export async function clearBorrowFilters(): Promise<void> {
  try {
    await AsyncStorage.removeItem(BORROW_FILTERS_KEY);
  } catch {
    // ignore
  }
}

export async function loadRecentSearches(): Promise<string[]> {
  try {
    const stored = await AsyncStorage.getItem(RECENT_SEARCHES_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

export async function addRecentSearch(query: string): Promise<void> {
  try {
    const recent = await loadRecentSearches();
    const filtered = recent.filter((q) => q.toLowerCase() !== query.toLowerCase());
    const updated = [query, ...filtered].slice(0, MAX_RECENT_SEARCHES);
    await AsyncStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
}

export async function clearRecentSearches(): Promise<void> {
  try {
    await AsyncStorage.removeItem(RECENT_SEARCHES_KEY);
  } catch {
    // ignore
  }
}