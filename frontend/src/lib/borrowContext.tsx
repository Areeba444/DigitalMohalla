import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { loadBorrowFilters } from './storage';

type BorrowFilterContextValue = {
  filterCount: number;
  setFilterCount: (count: number) => void;
};

const BorrowFilterContext = createContext<BorrowFilterContextValue | null>(null);

export function BorrowFilterProvider({ children }: { children: ReactNode }) {
  const [filterCount, setFilterCount] = useState(0);

  useEffect(() => {
    loadBorrowFilters().then((saved) => {
      if (saved) {
        const count = [saved.category, saved.condition, saved.maxDeposit, saved.dates?.[0]].filter((x) => x != null).length;
        setFilterCount(count);
      }
    });
  }, []);

  return (
    <BorrowFilterContext.Provider value={{ filterCount, setFilterCount }}>
      {children}
    </BorrowFilterContext.Provider>
  );
}

export function useBorrowFilterCount() {
  const ctx = useContext(BorrowFilterContext);
  if (!ctx) return { filterCount: 0, setFilterCount: () => {} };
  return ctx;
}