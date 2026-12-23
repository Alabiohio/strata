import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, Search, ShoppingBag, User, X } from 'lucide-react';

interface NavbarProps {
  cartCount: number;
  activeSection: string;
  onNavigate: (target: string) => void;
  onOpenSearch: () => void;
  onOpenAccount: () => void;
  onOpenCart: () => void;
  solidSurface?: boolean;
}

const NAV_LINKS = [
  { id: 'hero', label: 'Home' },
  { id: 'scene-laptops', label: 'Laptops' },
  { id: 'scene-smartphones', label: 'Smartphones' },
  { id: 'scene-audio', label: 'Audio' },
  { id: 'scene-wearables', label: 'Wearables' },
  { id: 'scene-accessories', label: 'Accessories' },
];

export const Navbar: React.FC<NavbarProps> = ({
  cartCount,
  activeSection,
  onNavigate,
  onOpenSearch,
  onOpenAccount,
  onOpenCart,
  solidSurface = false,
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    let last = window.scrollY > 48;
    setScrolled(last);
    const onScroll = () => {
      const next = window.scrollY > 48;
      if (next !== last) {
        last = next;
        setScrolled(next);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isElevated = solidSurface || scrolled;

  const handleLink = (id: string) => {
    setMobileOpen(false);
    onNavigate(id);
  };

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-colors duration-300 ${
          isElevated
            ? 'bg-[#090B0F]/94 border-b border-white/10'
            : 'bg-transparent border-b border-transparent'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-5 md:px-10 h-16 md:h-[72px] flex items-center justify-between gap-6">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleLink('hero')}
            className="font-display text-lg md:text-xl font-semibold tracking-[0.22em] text-white whitespace-nowrap shrink-0 cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#60A5FA]"
            aria-label="STRATA Home"
          >
            STRATA
          </button>

          {/* Zone 2: Clean single-line typography links */}
          <nav
            className="hidden lg:flex items-center gap-7 text-[13px] font-medium text-[#A9B0BC]"
            aria-label="Primary navigation"
          >
            {NAV_LINKS.map((link) => {
              const active = activeSection === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => handleLink(link.id)}
                  className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:text-white ${
                    active ? 'text-white' : 'hover:text-white'
                  }`}
                >
                  {link.label}
                  {active && (
                    <span className="absolute left-0 right-0 -bottom-0.5 h-px bg-white/80" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Functional utility actions */}
          <div className="flex items-center gap-1 md:gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              className="p-2.5 rounded-lg text-[#C7CCD4] hover:text-white hover:bg-white/5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#60A5FA]"
              aria-label="Search catalog"
            >
              <Search className="w-[18px] h-[18px]" strokeWidth={1.6} />
            </button>
            <button
              type="button"
              onClick={onOpenAccount}
              className="hidden sm:inline-flex p-2.5 rounded-lg text-[#C7CCD4] hover:text-white hover:bg-white/5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#60A5FA]"
              aria-label="Account and orders"
            >
              <User className="w-[18px] h-[18px]" strokeWidth={1.6} />
            </button>
            <button
              type="button"
              onClick={onOpenCart}
              className="relative inline-flex items-center gap-1.5 pl-2.5 pr-2 py-2 rounded-lg text-[#F4F5F7] hover:text-white hover:bg-white/5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#60A5FA]"
              aria-label={`Shopping bag with ${cartCount} items`}
            >
              <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.6} />
              <span className="font-mono text-xs tabular-nums min-w-[1.25rem] text-left text-[#C7CCD4]">
                {cartCount}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2.5 rounded-lg text-[#F4F5F7] hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" strokeWidth={1.6} />
            </button>
          </div>
        </div>
      </header>

      {/* Animated Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-[60] bg-black/70"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
              className="fixed top-0 right-0 bottom-0 z-[70] w-[84vw] max-w-[360px] bg-[#0B0D11] border-l border-white/10 rounded-l-2xl overflow-hidden p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between pb-6 border-b border-white/10">
                  <span className="font-display text-lg font-semibold tracking-[0.22em] text-white">
                    STRATA
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    className="p-2 rounded-lg text-[#9AA0AA] hover:text-white hover:bg-white/5 transition-colors"
                    aria-label="Close menu"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <nav className="mt-8 flex flex-col divide-y divide-white/8">
                  {NAV_LINKS.map((link, idx) => (
                    <button
                      key={link.id}
                      type="button"
                      onClick={() => handleLink(link.id)}
                      className="py-4 flex items-center justify-between text-left text-xl font-display font-medium text-[#E5E7EB] hover:text-white transition-colors"
                    >
                      <span>{link.label}</span>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => handleLink('storefront')}
                    className="py-4 flex items-center justify-between text-left text-xl font-display font-medium text-[#60A5FA] hover:text-white transition-colors"
                  >
                    <span>Shop Collection</span>
                    <span className="font-mono text-xs text-[#6E7685] tabular-nums">07</span>
                  </button>
                </nav>
              </div>

              <div className="pt-6 border-t border-white/10 flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAccount();
                  }}
                  className="w-full py-3 px-4 rounded-xl border border-white/15 text-sm font-medium text-white flex items-center justify-center gap-2 hover:bg-white/5 transition-colors"
                >
                  <User className="w-4 h-4" />
                  Account & Orders
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenCart();
                  }}
                  className="w-full py-3 px-4 rounded-xl bg-white text-[#07080A] text-sm font-semibold hover:bg-[#E4E7EC] transition-colors flex items-center justify-center gap-2"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Shopping Bag ({cartCount})
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
};
