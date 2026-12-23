/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Check, X } from 'lucide-react';
import {
  CartItem,
  InfoModalContent,
  LaptopUseCase,
  OrderRecord,
  Product,
  ProductCategory,
} from './types/store';
import { ShowroomCanvas } from './three/ShowroomCanvas';
import { Navbar } from './components/Navbar';
import { HeroOverlay } from './components/HeroOverlay';
import { ScrollStories } from './components/ScrollStories';
import { FeaturedStore } from './components/FeaturedStore';
import { BrandExperience } from './components/BrandExperience';
import { Footer } from './components/Footer';
import { ProductDetailView } from './components/ProductDetailView';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutView } from './components/CheckoutView';
import { SearchOverlay } from './components/SearchOverlay';
import { AccountDrawer } from './components/AccountDrawer';

gsap.registerPlugin(ScrollTrigger);

const STORAGE_KEYS = {
  cart: 'strata_cart_v1',
  orders: 'strata_orders_v1',
  wishlist: 'strata_wishlist_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

type ViewMode = 'showroom' | 'product' | 'checkout';

export default function App() {
  const [view, setView] = useState<ViewMode>('showroom');
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | 'all'>('all');
  const [activeSection, setActiveSection] = useState('hero');

  // Interactive controls bound directly to the live 3D showroom models
  const [activeLaptopUseCase, setActiveLaptopUseCase] = useState<LaptopUseCase>('creative');
  const [laptopColorHex, setLaptopColorHex] = useState('#B8BDC4');
  const [phoneColorHex, setPhoneColorHex] = useState('#1F2126');
  const [watchFaceIndex, setWatchFaceIndex] = useState<0 | 1 | 2>(0);

  // Overlays & Drawers
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [infoModal, setInfoModal] = useState<InfoModalContent | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Persistent Store State
  const [cartItems, setCartItems] = useState<CartItem[]>(() =>
    readStorage<CartItem[]>(STORAGE_KEYS.cart, [])
  );
  const [orders, setOrders] = useState<OrderRecord[]>(() =>
    readStorage<OrderRecord[]>(STORAGE_KEYS.orders, [])
  );
  const [wishlistIds, setWishlistIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.wishlist, [])
  );

  // Reduced motion detection
  const [reducedMotion, setReducedMotion] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cartItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [cartItems]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(orders));
    } catch {
      // Ignore
    }
  }, [orders]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.wishlist, JSON.stringify(wishlistIds));
    } catch {
      // Ignore
    }
  }, [wishlistIds]);

  // Refs passed directly to the persistent Three.js ShowroomCanvas (zero React re-renders per scroll frame)
  const storyTrackRef = useRef<HTMLDivElement | null>(null);
  const scrollProgressRef = useRef(0);
  const canvasOpacityRef = useRef(1);

  useEffect(() => {
    if (view !== 'showroom') {
      canvasOpacityRef.current = 0;
      return;
    }

    canvasOpacityRef.current = 1;
    const track = storyTrackRef.current;
    if (!track) return;

    const trigger = ScrollTrigger.create({
      trigger: track,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        scrollProgressRef.current = self.progress;
        // Fade the 3D showroom gracefully as visitor enters the solid storefront section
        const fade = self.progress > 0.94 ? Math.max(0, 1 - (self.progress - 0.94) / 0.06) : 1;
        canvasOpacityRef.current = fade;
      },
    });

    const sectionIds = [
      'hero',
      'scene-laptops',
      'scene-smartphones',
      'scene-audio',
      'scene-wearables',
      'scene-accessories',
      'storefront',
    ];

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      { rootMargin: '-40% 0px -45% 0px', threshold: 0 }
    );

    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => {
      trigger.kill();
      observer.disconnect();
    };
  }, [view]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2400);
  }, []);

  const scrollToElement = useCallback((id: string) => {
    if (view !== 'showroom') {
      setView('showroom');
      window.setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 90);
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [view]);

  const handleJumpToCategory = useCallback(
    (category: string) => {
      setSelectedCategory(category as ProductCategory | 'all');
      scrollToElement('storefront');
    },
    [scrollToElement]
  );

  const handleSelectProduct = useCallback((product: Product) => {
    setActiveProduct(product);
    setView('product');
  }, []);

  const handleAddToCart = useCallback(
    (product: Product, colorId: string, storageId: string, quantity: number) => {
      const key = `${product.id}__${colorId}__${storageId}`;
      setCartItems((prev) => {
        const existing = prev.find((it) => it.key === key);
        if (existing) {
          return prev.map((it) =>
            it.key === key
              ? { ...it, quantity: Math.min(product.stock, it.quantity + quantity) }
              : it
          );
        }
        return [...prev, { key, productId: product.id, colorId, storageId, quantity }];
      });
      showToast(`${product.name} added to bag`);
    },
    [showToast]
  );

  const handleQuickAdd = useCallback(
    (product: Product) => {
      handleAddToCart(product, product.colors[0].id, product.storageOptions[0].id, 1);
      setCartOpen(true);
    },
    [handleAddToCart]
  );

  const handleBuyNow = useCallback(
    (product: Product, colorId: string, storageId: string, quantity: number) => {
      handleAddToCart(product, colorId, storageId, quantity);
      setView('checkout');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [handleAddToCart]
  );

  const handleUpdateQty = useCallback((key: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((it) => (it.key === key ? { ...it, quantity: it.quantity + delta } : it))
        .filter((it) => it.quantity > 0)
    );
  }, []);

  const handleRemoveItem = useCallback((key: string) => {
    setCartItems((prev) => prev.filter((it) => it.key !== key));
  }, []);

  const handleToggleWishlist = useCallback(
    (productId: string) => {
      setWishlistIds((prev) => {
        const exists = prev.includes(productId);
        showToast(exists ? 'Removed from saved devices' : 'Saved to your account');
        return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      });
    },
    [showToast]
  );

  const handleCompleteOrder = useCallback((order: OrderRecord) => {
    setOrders((prev) => [order, ...prev]);
    setCartItems([]);
  }, []);

  const totalCartCount = cartItems.reduce((sum, it) => sum + it.quantity, 0);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#07080A] text-[#F4F5F7] relative">
        {/* Persistent Floating Navigation */}
        <Navbar
          cartCount={totalCartCount}
          activeSection={activeSection}
          solidSurface={view !== 'showroom'}
          onNavigate={scrollToElement}
          onOpenSearch={() => setSearchOpen(true)}
          onOpenAccount={() => setAccountOpen(true)}
          onOpenCart={() => setCartOpen(true)}
        />

        {/* Continuous Full-Viewport 3D Showroom Canvas (mounted only during showroom view for GPU efficiency) */}
        {view === 'showroom' && (
          <ShowroomCanvas
            progressRef={scrollProgressRef}
            opacityRef={canvasOpacityRef}
            phoneColorHex={phoneColorHex}
            watchFaceIndex={watchFaceIndex}
            laptopColorHex={laptopColorHex}
            reducedMotion={reducedMotion}
          />
        )}

        {/* Active View */}
        {view === 'showroom' && (
          <main>
            {/* Unified Scroll Storytelling Track (Hero + 5 3D Hardware Scenes) */}
            <div ref={storyTrackRef} className="relative">
              <HeroOverlay
                onExplore={() => scrollToElement('scene-laptops')}
                onDiscoverStore={() => scrollToElement('storefront')}
              />

              <ScrollStories
                activeLaptopUseCase={activeLaptopUseCase}
                onSelectLaptopUseCase={(uc, hex) => {
                  setActiveLaptopUseCase(uc);
                  setLaptopColorHex(hex);
                }}
                phoneColorHex={phoneColorHex}
                onSelectPhoneColor={setPhoneColorHex}
                watchFaceIndex={watchFaceIndex}
                onSelectWatchFace={setWatchFaceIndex}
                onInspectProduct={handleSelectProduct}
                onJumpToCategory={handleJumpToCategory}
                activeChapter={activeSection}
                onJumpToChapter={scrollToElement}
              />
            </div>

            {/* Functional Storefront Collection */}
            <FeaturedStore
              selectedCategory={selectedCategory}
              onCategoryChange={setSelectedCategory}
              onSelectProduct={handleSelectProduct}
              onQuickAdd={handleQuickAdd}
            />

            {/* Brand Philosophy */}
            <BrandExperience />

            {/* Sophisticated Dark Footer */}
            <Footer
              onSelectCategory={handleJumpToCategory}
              onOpenInfo={setInfoModal}
            />
          </main>
        )}

        {view === 'product' && activeProduct && (
          <main>
            <ProductDetailView
              product={activeProduct}
              isWishlisted={wishlistIds.includes(activeProduct.id)}
              onToggleWishlist={handleToggleWishlist}
              onBack={() => {
                setView('showroom');
                window.setTimeout(() => {
                  document.getElementById('storefront')?.scrollIntoView({ behavior: 'auto' });
                }, 40);
              }}
              onAddToCart={handleAddToCart}
              onBuyNow={handleBuyNow}
              onSelectProduct={handleSelectProduct}
            />
            <Footer onSelectCategory={handleJumpToCategory} onOpenInfo={setInfoModal} />
          </main>
        )}

        {view === 'checkout' && (
          <main>
            <CheckoutView
              items={cartItems}
              onBack={() => setView('showroom')}
              onCompleteOrder={handleCompleteOrder}
              onContinueShopping={() => {
                setView('showroom');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </main>
        )}

        {/* Interactive Side Drawers & Modals */}
        <CartDrawer
          open={cartOpen}
          items={cartItems}
          onClose={() => setCartOpen(false)}
          onUpdateQty={handleUpdateQty}
          onRemoveItem={handleRemoveItem}
          onCheckout={() => {
            setCartOpen(false);
            setView('checkout');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />

        <SearchOverlay
          open={searchOpen}
          onClose={() => setSearchOpen(false)}
          onSelectProduct={handleSelectProduct}
          onSelectCategory={handleJumpToCategory}
        />

        <AccountDrawer
          open={accountOpen}
          orders={orders}
          wishlistIds={wishlistIds}
          onClose={() => setAccountOpen(false)}
          onSelectProduct={handleSelectProduct}
          onToggleWishlist={handleToggleWishlist}
        />

        {/* Policy / Support Info Modal */}
        <AnimatePresence>
          {infoModal && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setInfoModal(null)}
                className="fixed inset-0 z-[95] bg-black/75"
              />
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 16 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[100] w-[calc(100%-2rem)] max-w-[540px] rounded-2xl bg-[#0B0D11] border border-white/15 p-7"
                role="dialog"
                aria-label={infoModal.title}
              >
                <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
                  <div>
                    <h3 className="font-display text-2xl font-medium text-white">
                      {infoModal.title}
                    </h3>
                    <p className="text-xs text-[#9AA0AA] mt-1">{infoModal.subtitle}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInfoModal(null)}
                    className="p-1.5 rounded-lg text-[#9AA0AA] hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                    aria-label="Close modal"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="mt-5 space-y-5">
                  {infoModal.sections.map((sec) => (
                    <div key={sec.heading}>
                      <h4 className="text-sm font-medium text-white">{sec.heading}</h4>
                      <p className="text-sm leading-relaxed text-[#9AA0AA] mt-1.5">{sec.body}</p>
                    </div>
                  ))}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Subtle Non-Intrusive Feedback Toast */}
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 18 }}
              className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[110] rounded-xl bg-[#141821] border border-white/20 px-4 py-2.5 text-xs font-medium text-white flex items-center gap-2 whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5 text-[#60A5FA]" />
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
