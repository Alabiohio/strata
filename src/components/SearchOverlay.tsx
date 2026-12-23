import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Search, X } from 'lucide-react';
import { CATEGORY_META, PRODUCTS, formatPrice } from '../data/products';
import { Product } from '../types/store';

interface SearchOverlayProps {
  open: boolean;
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
  onSelectCategory: (cat: string) => void;
}

export const SearchOverlay: React.FC<SearchOverlayProps> = ({
  open,
  onClose,
  onSelectProduct,
  onSelectCategory,
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setQuery('');
    }
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return PRODUCTS.slice(0, 5);
    return PRODUCTS.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.shortTagline.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 z-[80] bg-black/75"
          />
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-[90] w-[calc(100%-2rem)] max-w-[680px] rounded-2xl overflow-hidden bg-[#0B0D11] border border-white/15"
            role="dialog"
            aria-label="Search products"
          >
            <div className="flex items-center gap-3 px-5 py-4 border-b border-white/10">
              <Search className="w-4 h-4 text-[#9AA0AA] shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search laptops, smartphones, headphones, watches, accessories..."
                className="flex-1 bg-transparent text-sm text-white placeholder-[#6E7685] focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-[#9AA0AA] hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                aria-label="Close search"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-5 space-y-5">
              {/* Quick categories */}
              <div className="flex flex-wrap gap-2">
                {CATEGORY_META.filter((c) => c.id !== 'all').map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      onSelectCategory(cat.id);
                      onClose();
                    }}
                    className="px-3 py-1.5 rounded-lg text-xs bg-white/5 hover:bg-white/12 text-[#C7CCD4] hover:text-white transition-colors cursor-pointer"
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Live Results */}
              <div className="divide-y divide-white/8">
                {results.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[#8E96A4]">
                    No devices found matching "{query}".
                  </p>
                ) : (
                  results.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        onSelectProduct(p);
                        onClose();
                      }}
                      className="w-full py-3 px-2 -mx-2 rounded-xl hover:bg-white/5 transition-colors flex items-center gap-4 text-left group cursor-pointer"
                    >
                      <img
                        src={p.image}
                        alt={p.name}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-lg object-cover bg-[#15181F] shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white group-hover:text-[#60A5FA] transition-colors truncate">
                          {p.name}
                        </p>
                        <p className="text-xs text-[#8E96A4] truncate">
                          {p.brand} · <span className="capitalize">{p.category}</span>
                        </p>
                      </div>
                      <span className="font-mono text-xs text-[#C7CCD4] tabular-nums shrink-0">
                        {formatPrice(p.discountPrice ?? p.price)}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#6E7685] group-hover:text-white" />
                    </button>
                  ))
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
