import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Box, Check, Heart, Image as ImageIcon, Minus, Plus, ShieldCheck, Star, Truck } from 'lucide-react';
import { Product } from '../types/store';
import { PRODUCTS, formatPrice } from '../data/products';
import { ProductViewer3D } from '../three/ProductViewer3D';

interface ProductDetailViewProps {
  product: Product;
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onBack: () => void;
  onAddToCart: (product: Product, colorId: string, storageId: string, qty: number) => void;
  onBuyNow: (product: Product, colorId: string, storageId: string, qty: number) => void;
  onSelectProduct: (product: Product) => void;
}

export const ProductDetailView: React.FC<ProductDetailViewProps> = ({
  product,
  isWishlisted,
  onToggleWishlist,
  onBack,
  onAddToCart,
  onBuyNow,
  onSelectProduct,
}) => {
  const [selectedColorId, setSelectedColorId] = useState(product.colors[0].id);
  const [selectedStorageId, setSelectedStorageId] = useState(product.storageOptions[0].id);
  const [qty, setQty] = useState(1);
  const [viewMode, setViewMode] = useState<'3d' | 'photo'>('3d');
  const [addedFlash, setAddedFlash] = useState(false);

  useEffect(() => {
    setSelectedColorId(product.colors[0].id);
    setSelectedStorageId(product.storageOptions[0].id);
    setQty(1);
    setViewMode('3d');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [product]);

  const activeColor = product.colors.find((c) => c.id === selectedColorId) || product.colors[0];
  const activeStorage =
    product.storageOptions.find((s) => s.id === selectedStorageId) || product.storageOptions[0];

  const basePrice = product.discountPrice ?? product.price;
  const unitPrice = basePrice + activeStorage.priceDelta;
  const compareAt = product.discountPrice ? product.price + activeStorage.priceDelta : undefined;

  const related = PRODUCTS.filter(
    (p) => p.id !== product.id && (p.category === product.category || p.collections.includes('recommended'))
  ).slice(0, 3);

  const handleAdd = () => {
    onAddToCart(product, activeColor.id, activeStorage.id, qty);
    setAddedFlash(true);
    window.setTimeout(() => setAddedFlash(false), 1600);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="relative z-20 min-h-screen bg-[#07080A] pt-24 pb-24 px-5 md:px-10"
    >
      <div className="max-w-[1440px] mx-auto">
        {/* Back breadcrumb */}
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs text-[#9AA0AA] hover:text-white transition-colors mb-8 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Showroom
        </button>

        {/* Main split: Gallery (Left) + Contiguous Purchase Module (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Interactive 3D / Photo Viewer */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div className="relative aspect-[4/3] w-full rounded-2xl border border-white/10 bg-[#0E1014] overflow-hidden">
              {viewMode === '3d' ? (
                <ProductViewer3D
                  modelType={product.modelType}
                  colorHex={activeColor.hex}
                  colorRoughness={activeColor.roughness}
                  colorMetalness={activeColor.metalness}
                  fallbackImage={product.image}
                  productName={product.name}
                />
              ) : (
                <img
                  src={product.image}
                  alt={`${product.brand} ${product.name}`}
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-cover ${product.imageFocus || 'object-center'}`}
                />
              )}
            </div>

            {/* Gallery View Switcher */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                className={`px-4 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                  viewMode === '3d'
                    ? 'bg-white text-[#07080A] border-white'
                    : 'bg-[#0F1116] border-white/12 text-[#C7CCD4] hover:border-white/35'
                }`}
              >
                <Box className="w-3.5 h-3.5" />
                Interactive 3D Model
              </button>
              <button
                type="button"
                onClick={() => setViewMode('photo')}
                className={`px-4 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                  viewMode === 'photo'
                    ? 'bg-white text-[#07080A] border-white'
                    : 'bg-[#0F1116] border-white/12 text-[#C7CCD4] hover:border-white/35'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                Studio Photography
              </button>
            </div>
          </div>

          {/* Right Contiguous Purchase Module */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 rounded-2xl bg-[#0C0E13] border border-white/10 p-6 md:p-8 flex flex-col gap-6">
            <div>
              <div className="flex items-center justify-between text-xs text-[#9AA0AA]">
                <span>
                  {product.brand}
                  <span className="mx-1.5">·</span>
                  <span className="capitalize">{product.category}</span>
                </span>
                <span className="inline-flex items-center gap-1 tabular-nums text-[#E5E7EB]">
                  <Star className="w-3.5 h-3.5 fill-[#E5E7EB] text-[#E5E7EB]" />
                  {product.rating.toFixed(1)} ({product.reviewCount})
                </span>
              </div>

              <h1 className="mt-2 font-display text-3xl md:text-4xl font-medium tracking-tight text-white">
                {product.name}
              </h1>

              <div className="mt-4 flex items-baseline gap-3 tabular-nums">
                <span className="font-mono text-2xl font-medium text-white">
                  {formatPrice(unitPrice)}
                </span>
                {compareAt && (
                  <span className="font-mono text-sm text-[#6E7685] line-through">
                    {formatPrice(compareAt)}
                  </span>
                )}
                <span
                  className={`ml-auto text-xs ${
                    product.availability === 'Low Stock' ? 'text-[#F5B041]' : 'text-[#8EC59B]'
                  }`}
                >
                  {product.availability} · {product.stock} left
                </span>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-[#AAB2C0] border-t border-white/10 pt-5">
              {product.description}
            </p>

            {/* Color Finish Selector */}
            <div>
              <div className="flex items-center justify-between text-xs mb-2.5">
                <span className="text-[#9AA0AA]">Finish</span>
                <span className="text-white font-medium">{activeColor.name}</span>
              </div>
              <div className="flex items-center gap-3">
                {product.colors.map((c) => {
                  const selected = c.id === selectedColorId;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedColorId(c.id)}
                      title={c.name}
                      aria-label={`Finish ${c.name}`}
                      className={`w-9 h-9 rounded-full border-2 transition-transform cursor-pointer ${
                        selected ? 'border-white scale-110' : 'border-white/20 hover:border-white/60'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  );
                })}
              </div>
            </div>

            {/* Configuration / Storage Options */}
            <div>
              <span className="block text-xs text-[#9AA0AA] mb-2.5">Configuration</span>
              <div className="grid grid-cols-1 gap-2">
                {product.storageOptions.map((opt) => {
                  const selected = opt.id === selectedStorageId;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedStorageId(opt.id)}
                      className={`px-4 py-3 rounded-xl text-left border flex items-center justify-between text-xs transition-colors cursor-pointer ${
                        selected
                          ? 'bg-white/10 border-white text-white font-medium'
                          : 'bg-[#090B0F] border-white/12 text-[#B8BFC9] hover:border-white/35'
                      }`}
                    >
                      <span>{opt.label}</span>
                      <span className="font-mono tabular-nums text-[#C7CCD4]">
                        {opt.priceDelta === 0 ? 'Included' : `+${formatPrice(opt.priceDelta)}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity + Primary CTAs */}
            <div className="pt-2 flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <div className="flex items-center rounded-xl overflow-hidden border border-white/15 bg-[#090B0F]">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="px-3 py-3 text-[#C7CCD4] hover:text-white cursor-pointer"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-10 text-center font-mono text-sm text-white tabular-nums">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
                    className="px-3 py-3 text-[#C7CCD4] hover:text-white cursor-pointer"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAdd}
                  className="flex-1 py-3 px-5 rounded-xl bg-white text-[#07080A] text-sm font-semibold hover:bg-[#E4E7EC] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {addedFlash ? (
                    <>
                      <Check className="w-4 h-4" />
                      Added to Bag
                    </>
                  ) : (
                    `Add to Bag · ${formatPrice(unitPrice * qty)}`
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onToggleWishlist(product.id)}
                  className={`p-3 rounded-xl border transition-colors cursor-pointer ${
                    isWishlisted
                      ? 'border-white bg-white/10 text-white'
                      : 'border-white/15 text-[#9AA0AA] hover:text-white'
                  }`}
                  aria-label="Toggle wishlist"
                >
                  <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-white' : ''}`} />
                </button>
              </div>

              <button
                type="button"
                onClick={() => onBuyNow(product, activeColor.id, activeStorage.id, qty)}
                className="w-full py-3 rounded-xl border border-white/25 text-white text-sm font-medium hover:bg-white/8 transition-colors cursor-pointer"
              >
                Buy Now
              </button>
            </div>

            {/* Quiet assurances */}
            <div className="pt-4 border-t border-white/10 grid grid-cols-2 gap-3 text-xs text-[#9AA0AA]">
              <div className="flex items-center gap-2">
                <Truck className="w-3.5 h-3.5 shrink-0" />
                <span>Free express shipping $500+</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>2-year factory warranty</span>
              </div>
            </div>
          </div>
        </div>

        {/* Highlights & Technical Specifications */}
        <div className="mt-20 grid grid-cols-1 lg:grid-cols-12 gap-12 pt-14 border-t border-white/10">
          <div className="lg:col-span-5">
            <h2 className="font-display text-2xl font-medium text-white mb-5">Key Highlights</h2>
            <ul className="space-y-3 text-sm text-[#B2B9C5]">
              {product.highlights.map((h) => (
                <li key={h} className="flex items-baseline gap-3">
                  <span className="h-px w-4 bg-[#60A5FA] shrink-0 translate-y-[-3px]" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-7">
            <h2 className="font-display text-2xl font-medium text-white mb-5">
              Technical Specifications
            </h2>
            <dl className="divide-y divide-white/10 border-t border-b border-white/10">
              {product.specs.map((spec) => (
                <div
                  key={spec.label}
                  className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm"
                >
                  <dt className="text-[#8E96A4]">{spec.label}</dt>
                  <dd className="sm:col-span-2 text-white font-mono text-xs sm:text-[13px] tabular-nums">
                    {spec.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {/* Related Products */}
        {related.length > 0 && (
          <div className="mt-20 pt-14 border-t border-white/10">
            <h2 className="font-display text-2xl font-medium text-white mb-8">Related Devices</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {related.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectProduct(item)}
                  className="group text-left rounded-2xl overflow-hidden bg-[#0F1116] border border-white/8 hover:border-white/25 transition-colors cursor-pointer"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-[#15181F]">
                    <img
                      src={item.image}
                      alt={item.name}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${
                        item.imageFocus || 'object-center'
                      }`}
                    />
                  </div>
                  <div className="p-4 flex items-baseline justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#8D95A2]">{item.brand}</p>
                      <p className="text-sm font-medium text-white mt-0.5">{item.name}</p>
                    </div>
                    <span className="font-mono text-sm text-[#C7CCD4] tabular-nums">
                      {formatPrice(item.discountPrice ?? item.price)}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
};
