import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Eye, Plus, Star } from 'lucide-react';
import { CATEGORY_META, PRODUCTS, formatPrice } from '../data/products';
import { CollectionTag, Product, ProductCategory } from '../types/store';

interface FeaturedStoreProps {
  selectedCategory: ProductCategory | 'all';
  onCategoryChange: (cat: ProductCategory | 'all') => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

const COLLECTION_TABS: { id: CollectionTag | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'featured', label: 'Featured' },
  { id: 'best-seller', label: 'Best Sellers' },
  { id: 'new-arrival', label: 'New Arrivals' },
  { id: 'special-offer', label: 'Special Offers' },
  { id: 'recommended', label: 'Recommended' },
];

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'rating';

export const FeaturedStore: React.FC<FeaturedStoreProps> = ({
  selectedCategory,
  onCategoryChange,
  onSelectProduct,
  onQuickAdd,
}) => {
  const [collectionTab, setCollectionTab] = useState<CollectionTag | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  const filteredProducts = useMemo(() => {
    const list = PRODUCTS.filter((p) => {
      const catOk = selectedCategory === 'all' || p.category === selectedCategory;
      const colOk = collectionTab === 'all' || p.collections.includes(collectionTab);
      return catOk && colOk;
    });

    const sorted = [...list];
    if (sortBy === 'price-asc') {
      sorted.sort((a, b) => (a.discountPrice ?? a.price) - (b.discountPrice ?? b.price));
    } else if (sortBy === 'price-desc') {
      sorted.sort((a, b) => (b.discountPrice ?? b.price) - (a.discountPrice ?? a.price));
    } else if (sortBy === 'rating') {
      sorted.sort((a, b) => b.rating - a.rating);
    }
    return sorted;
  }, [selectedCategory, collectionTab, sortBy]);

  return (
    <section
      id="storefront"
      className="relative z-20 bg-[#08090C] border-t border-white/10 py-24 md:py-32 px-5 md:px-10"
    >
      <div className="max-w-[1440px] mx-auto">
        {/* Section header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 border-b border-white/10">
          <div>
            <h2 className="font-display text-3xl md:text-5xl font-medium tracking-[-0.025em] text-white">
              The Collection.
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="store-sort" className="text-xs text-[#8E96A4] whitespace-nowrap">
              Sort by
            </label>
            <select
              id="store-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="rounded-lg bg-[#0F1116] border border-white/15 px-3 py-2 text-xs text-white focus:outline-none focus:border-white/40 cursor-pointer"
            >
              <option value="featured">Curated Order</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
            </select>
          </div>
        </div>

        {/* Category & Collection Filter Controls */}
        <div className="py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/8">
          {/* Categories */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 lg:pb-0">
            {CATEGORY_META.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onCategoryChange(cat.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-[#07080A]'
                      : 'text-[#A6AEBB] hover:text-white hover:bg-white/6'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* Collection tabs */}
          <div className="flex items-center gap-4 overflow-x-auto pb-1 lg:pb-0 text-xs">
            {COLLECTION_TABS.map((tab) => {
              const active = collectionTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCollectionTab(tab.id)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active ? 'text-white font-medium' : 'text-[#7F8796] hover:text-[#D5D9E2]'
                  }`}
                >
                  {tab.label}
                  {active && <span className="absolute left-0 right-0 -bottom-0.5 h-px bg-[#60A5FA]" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Results count */}
        <div className="py-5 text-xs text-[#8A92A0] flex items-center justify-between">
          <span className="tabular-nums">
            Showing {filteredProducts.length} {filteredProducts.length === 1 ? 'device' : 'devices'}
          </span>
          {(selectedCategory !== 'all' || collectionTab !== 'all') && (
            <button
              type="button"
              onClick={() => {
                onCategoryChange('all');
                setCollectionTab('all');
              }}
              className="text-[#C7CCD4] hover:text-white underline underline-offset-4 cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="py-24 text-center rounded-2xl border border-white/10 bg-[#0D0F14]">
            <p className="text-lg font-display text-white">No devices match this filter.</p>
            <p className="text-sm text-[#8E96A4] mt-2">
              Adjust your category or collection selection to explore more hardware.
            </p>
            <button
              type="button"
              onClick={() => {
                onCategoryChange('all');
                setCollectionTab('all');
              }}
              className="mt-6 px-5 py-2.5 rounded-xl bg-white text-[#07080A] text-xs font-semibold hover:bg-[#E4E7EC] transition-colors cursor-pointer"
            >
              View All Devices
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
            {filteredProducts.map((product, idx) => (
              <motion.article
                key={product.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.12 }}
                transition={{
                  duration: 0.55,
                  delay: Math.min(idx % 3, 2) * 0.06,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="group rounded-2xl overflow-hidden bg-[#0F1116] border border-white/8 hover:border-white/22 transition-colors flex flex-col"
              >
                {/* Media Viewport */}
                <div
                  className="relative aspect-[4/3] w-full overflow-hidden bg-[#14171D] cursor-pointer"
                  onClick={() => onSelectProduct(product)}
                >
                  <img
                    src={product.image}
                    alt={`${product.brand} ${product.name}`}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 ${
                      product.imageFocus || 'object-center'
                    }`}
                  />
                  {/* Subtle hover ambient scrim */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0F1116] via-transparent to-transparent opacity-60 group-hover:opacity-40 transition-opacity duration-300" />

                  {/* Hover actions overlay */}
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 opacity-95 lg:opacity-0 lg:translate-y-2 lg:group-hover:opacity-100 lg:group-hover:translate-y-0 transition-all duration-300">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectProduct(product);
                      }}
                      className="flex-1 py-2.5 px-3 rounded-lg bg-[#090B0F]/92 border border-white/15 text-xs font-medium text-white hover:bg-[#141821] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Quick View
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onQuickAdd(product);
                      }}
                      className="flex-1 py-2.5 px-3 rounded-lg bg-white text-[#07080A] text-xs font-semibold hover:bg-[#E4E7EC] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add to Bag
                    </button>
                  </div>
                </div>

                {/* Clean Product Metadata (zero pill clutter) */}
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#8D95A2]">
                    <span>
                      {product.brand}
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span className="capitalize">{product.category}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums text-[#C7CCD4]">
                      <Star className="w-3 h-3 fill-[#C7CCD4] text-[#C7CCD4]" />
                      {product.rating.toFixed(1)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="mt-2 text-left font-display text-lg font-medium text-white group-hover:text-[#DCE6F5] transition-colors cursor-pointer"
                  >
                    {product.name}
                  </button>

                  <p className="mt-1.5 text-xs leading-relaxed text-[#929AA8] line-clamp-2">
                    {product.shortTagline}
                  </p>

                  {/* Color swatches preview */}
                  <div className="mt-4 flex items-center gap-1.5">
                    {product.colors.map((c) => (
                      <span
                        key={c.id}
                        title={c.name}
                        className="w-3 h-3 rounded-full border border-white/25"
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>

                  {/* Price & Stock baseline */}
                  <div className="mt-auto pt-4 border-t border-white/8 flex items-baseline justify-between gap-3">
                    <div className="flex items-baseline gap-2 tabular-nums">
                      <span className="font-mono text-[15px] font-medium text-white">
                        {formatPrice(product.discountPrice ?? product.price)}
                      </span>
                      {product.discountPrice && (
                        <span className="font-mono text-xs text-[#6E7685] line-through">
                          {formatPrice(product.price)}
                        </span>
                      )}
                    </div>
                    <span
                      className={`text-[11px] ${
                        product.availability === 'Low Stock'
                          ? 'text-[#F5B041]'
                          : 'text-[#8D95A2]'
                      }`}
                    >
                      {product.availability}
                    </span>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
