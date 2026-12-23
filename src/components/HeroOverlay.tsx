import React from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowUpRight } from 'lucide-react';

interface HeroOverlayProps {
  onExplore: () => void;
  onDiscoverStore: () => void;
}

export const HeroOverlay: React.FC<HeroOverlayProps> = ({
  onExplore,
  onDiscoverStore,
}) => {
  return (
    <section
      id="hero"
      className="relative z-10 min-h-screen flex flex-col justify-between px-5 md:px-10 pt-24 pb-10 md:pb-12 max-w-[1440px] mx-auto"
    >

      {/* Bottom anchored editorial lockup keeping the center 3D universe completely unobstructed */}
      <div className="mt-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
        <div className="lg:col-span-7">
          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
            className="font-display font-medium tracking-[-0.03em] leading-[1.02] text-white"
            style={{ fontSize: 'clamp(2.8rem, 6.4vw, 5.5rem)' }}
          >
            Technology.
            <br />
            <span className="text-[#C7CCD4]">Beyond Ordinary.</span>
          </motion.h1>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-5 lg:pl-8 flex flex-col gap-6"
        >
          <p className="text-[15px] md:text-base leading-relaxed text-[#B8BFC9] max-w-md">
            Discover the devices that redefine how you work, create, connect and
            experience the world.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onExplore}
              className="px-6 py-3 rounded-xl bg-white text-[#07080A] text-sm font-semibold tracking-tight hover:bg-[#E4E7EC] transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              Explore Collection
              <ArrowDown className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onDiscoverStore}
              className="px-6 py-3 rounded-xl bg-[#0C0E13]/85 border border-white/20 text-white text-sm font-medium hover:border-white/45 transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              Discover Our Store
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
