import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { CartItem } from '../types/store';
import { formatPrice, getProductById } from '../data/products';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onCheckout: () => void;
}

const FREE_SHIPPING_THRESHOLD = 500;

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onCheckout,
}) => {
  const enriched = items
    .map((item) => {
      const product = getProductById(item.productId);
      if (!product) return null;
      const color = product.colors.find((c) => c.id === item.colorId) || product.colors[0];
      const storage =
        product.storageOptions.find((s) => s.id === item.storageId) || product.storageOptions[0];
      const unitPrice = (product.discountPrice ?? product.price) + storage.priceDelta;
      return { item, product, color, storage, unitPrice };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotal = enriched.reduce((sum, row) => sum + row.unitPrice * row.item.quantity, 0);
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : 25;
  const total = subtotal + shipping;
  const progress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
            className="fixed inset-0 z-[80] bg-black/70"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
            className="fixed top-0 right-0 bottom-0 z-[90] w-full max-w-[440px] bg-[#0B0D11] border-l border-white/10 rounded-l-2xl overflow-hidden flex flex-col"
            role="dialog"
            aria-label="Shopping bag"
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-4 h-4 text-[#C7CCD4]" />
                <h2 className="font-display text-lg font-medium text-white">
                  Shopping Bag ({items.reduce((s, i) => s + i.quantity, 0)})
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-lg text-[#9AA0AA] hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                aria-label="Close shopping bag"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Free Shipping Progress */}
            {enriched.length > 0 && (
              <div className="px-6 py-3.5 bg-[#0F1218] border-b border-white/8">
                <p className="text-xs text-[#C7CCD4] mb-2">
                  {subtotal >= FREE_SHIPPING_THRESHOLD
                    ? 'Complimentary insured express delivery unlocked.'
                    : `Add ${formatPrice(FREE_SHIPPING_THRESHOLD - subtotal)} more for free express delivery.`}
                </p>
                <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#60A5FA] transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Items List */}
            <div className="flex-1 overflow-y-auto px-6 py-4">
              {enriched.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-16">
                  <ShoppingBag className="w-8 h-8 text-[#525866] mb-4" strokeWidth={1.4} />
                  <p className="font-display text-lg text-white">Your bag is empty</p>
                  <p className="text-xs text-[#8E96A4] mt-1.5 max-w-[240px]">
                    Explore our 3D showroom to configure flagship devices and add them here.
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="mt-6 px-5 py-2.5 rounded-xl border border-white/20 text-xs font-medium text-white hover:bg-white/8 transition-colors cursor-pointer"
                  >
                    Continue Exploring
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-white/10">
                  {enriched.map(({ item, product, color, storage, unitPrice }) => (
                    <li key={item.key} className="py-5 flex gap-4">
                      <img
                        src={product.image}
                        alt={product.name}
                        referrerPolicy="no-referrer"
                        className="w-20 h-20 rounded-lg object-cover bg-[#15181F] border border-white/10 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs text-[#8D95A2]">{product.brand}</p>
                            <p className="text-sm font-medium text-white truncate">{product.name}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.key)}
                            className="p-1 rounded-md text-[#6E7685] hover:text-[#F87171] hover:bg-white/5 transition-colors cursor-pointer"
                            aria-label={`Remove ${product.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <p className="text-[11px] text-[#9AA0AA] mt-1">
                          {color.name} · {storage.label}
                        </p>

                        <div className="mt-3 flex items-center justify-between">
                          <div className="flex items-center rounded-lg overflow-hidden border border-white/15">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.key, -1)}
                              className="px-2 py-1 text-[#C7CCD4] hover:text-white cursor-pointer"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-7 text-center font-mono text-xs text-white tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.key, 1)}
                              className="px-2 py-1 text-[#C7CCD4] hover:text-white cursor-pointer"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <span className="font-mono text-sm text-white tabular-nums">
                            {formatPrice(unitPrice * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Footer Totals & Checkout */}
            {enriched.length > 0 && (
              <div className="px-6 py-5 border-t border-white/10 bg-[#090B0E] space-y-3">
                <div className="flex justify-between text-xs text-[#9AA0AA]">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums text-[#E5E7EB]">
                    {formatPrice(subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-[#9AA0AA]">
                  <span>Express delivery</span>
                  <span className="font-mono tabular-nums text-[#E5E7EB]">
                    {shipping === 0 ? 'Complimentary' : formatPrice(shipping)}
                  </span>
                </div>
                <div className="pt-3 border-t border-white/10 flex justify-between text-sm font-medium text-white">
                  <span>Estimated Total</span>
                  <span className="font-mono tabular-nums">{formatPrice(total)}</span>
                </div>
                <button
                  type="button"
                  onClick={onCheckout}
                  className="mt-2 w-full py-3.5 rounded-xl bg-white text-[#07080A] text-sm font-semibold hover:bg-[#E4E7EC] transition-colors cursor-pointer"
                >
                  Proceed to Checkout
                </button>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};
