import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, Package, User, X } from 'lucide-react';
import { OrderRecord, Product } from '../types/store';
import { formatPrice, getProductById } from '../data/products';

interface AccountDrawerProps {
  open: boolean;
  orders: OrderRecord[];
  wishlistIds: string[];
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
}

export const AccountDrawer: React.FC<AccountDrawerProps> = ({
  open,
  orders,
  wishlistIds,
  onClose,
  onSelectProduct,
  onToggleWishlist,
}) => {
  const savedProducts = wishlistIds
    .map((id) => getProductById(id))
    .filter((p): p is Product => Boolean(p));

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
            className="fixed top-0 right-0 bottom-0 z-[90] w-full max-w-[420px] bg-[#0B0D11] border-l border-white/10 rounded-l-2xl overflow-hidden flex flex-col"
            role="dialog"
            aria-label="Account and orders"
          >
            <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <User className="w-4 h-4 text-[#C7CCD4]" />
                <h2 className="font-display text-lg font-medium text-white">Studio Account</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-lg text-[#9AA0AA] hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                aria-label="Close account panel"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-8">
              {/* Saved / Wishlist */}
              <div>
                <h3 className="text-xs font-medium text-[#9AA0AA] mb-3 flex items-center gap-2">
                  <Heart className="w-3.5 h-3.5" />
                  Saved Devices ({savedProducts.length})
                </h3>
                {savedProducts.length === 0 ? (
                  <p className="text-xs text-[#6E7685] py-4 border-t border-white/8">
                    Tap the heart icon on any product detail page to save devices for later.
                  </p>
                ) : (
                  <div className="divide-y divide-white/8 border-t border-white/8">
                    {savedProducts.map((p) => (
                      <div key={p.id} className="py-3 flex items-center gap-3">
                        <img
                          src={p.image}
                          alt={p.name}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-lg object-cover bg-[#15181F] shrink-0"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            onSelectProduct(p);
                            onClose();
                          }}
                          className="flex-1 text-left min-w-0 cursor-pointer"
                        >
                          <p className="text-sm text-white font-medium truncate">{p.name}</p>
                          <p className="font-mono text-xs text-[#9AA0AA] tabular-nums">
                            {formatPrice(p.discountPrice ?? p.price)}
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleWishlist(p.id)}
                          className="p-1.5 rounded-md text-[#8E96A4] hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                          aria-label={`Remove ${p.name} from wishlist`}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Order History */}
              <div>
                <h3 className="text-xs font-medium text-[#9AA0AA] mb-3 flex items-center gap-2">
                  <Package className="w-3.5 h-3.5" />
                  Order History ({orders.length})
                </h3>
                {orders.length === 0 ? (
                  <p className="text-xs text-[#6E7685] py-4 border-t border-white/8">
                    No orders placed yet. Completed checkouts will appear here with receipt details.
                  </p>
                ) : (
                  <div className="space-y-3 border-t border-white/8 pt-3">
                    {orders.map((ord) => (
                      <div key={ord.id} className="p-4 rounded-xl bg-[#101319] border border-white/10 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono text-white">{ord.id}</span>
                          <span className="text-[#8E96A4]">{ord.createdAt}</span>
                        </div>
                        <p className="text-xs text-[#8EC59B]">{ord.status}</p>
                        <div className="pt-2 border-t border-white/8 flex items-center justify-between text-xs">
                          <span className="text-[#9AA0AA]">
                            {ord.items.reduce((s, i) => s + i.quantity, 0)} items
                          </span>
                          <span className="font-mono text-white tabular-nums">
                            {formatPrice(ord.total)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};
