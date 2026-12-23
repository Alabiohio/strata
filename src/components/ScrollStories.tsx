import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Headphones, Laptop, Smartphone, Watch, Boxes } from 'lucide-react';
import { LAPTOP_USE_CASES, PRODUCTS, formatPrice } from '../data/products';
import { LaptopUseCase, Product } from '../types/store';

interface ScrollStoriesProps {
  activeLaptopUseCase: LaptopUseCase;
  onSelectLaptopUseCase: (uc: LaptopUseCase, hex: string) => void;
  phoneColorHex: string;
  onSelectPhoneColor: (hex: string) => void;
  watchFaceIndex: 0 | 1 | 2;
  onSelectWatchFace: (idx: 0 | 1 | 2) => void;
  onInspectProduct: (product: Product) => void;
  onJumpToCategory: (category: string) => void;
  activeChapter: string;
  onJumpToChapter: (id: string) => void;
}

const USE_CASE_FINISH: Record<LaptopUseCase, string> = {
  business: '#2F343D',
  creative: '#B8BDC4',
  gaming: '#1A1C21',
  everyday: '#D0D4DA',
};

const PHONE_FINISHES = [
  { id: 'black-ti', name: 'Black Titanium', hex: '#1F2126' },
  { id: 'natural-ti', name: 'Natural Titanium', hex: '#8C8981' },
  { id: 'silver-ti', name: 'Silver Frost', hex: '#CFD3D9' },
  { id: 'slate-ti', name: 'Deep Slate', hex: '#2F3B4C' },
];

const CHAPTERS = [
  { id: 'hero', label: 'Universe' },
  { id: 'scene-laptops', label: 'Laptops' },
  { id: 'scene-smartphones', label: 'Phones' },
  { id: 'scene-audio', label: 'Audio' },
  { id: 'scene-wearables', label: 'Wearables' },
  { id: 'scene-accessories', label: 'Accessories' },
  { id: 'storefront', label: 'Store' },
];

export const ScrollStories: React.FC<ScrollStoriesProps> = ({
  activeLaptopUseCase,
  onSelectLaptopUseCase,
  phoneColorHex,
  onSelectPhoneColor,
  watchFaceIndex,
  onSelectWatchFace,
  onInspectProduct,
  onJumpToCategory,
  activeChapter,
  onJumpToChapter,
}) => {
  const featuredLaptop =
    PRODUCTS.find((p) => p.category === 'laptops' && p.laptopUseCase === activeLaptopUseCase) ||
    PRODUCTS[0];
  const flagshipPhone = PRODUCTS.find((p) => p.id === 'apex-phone-16-pro')!;
  const flagshipAudio = PRODUCTS.find((p) => p.id === 'sonora-one-anc')!;
  const flagshipWatch = PRODUCTS.find((p) => p.id === 'chrono-s-titanium')!;
  const accessoryProducts = PRODUCTS.filter((p) => p.category === 'accessories').slice(0, 4);

  const activeUseCaseMeta =
    LAPTOP_USE_CASES.find((u) => u.id === activeLaptopUseCase) || LAPTOP_USE_CASES[0];

  return (
    <>

      {/* SCENE 01 — THE LAPTOP EXPERIENCE */}
      <section
        id="scene-laptops"
        className="relative z-10 min-h-[125vh] flex items-center px-5 md:px-10 py-28 max-w-[1440px] mx-auto"
      >
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-[490px] rounded-2xl bg-[#090B0F]/86 border border-white/10 p-6 md:p-8"
        >

          <h2 className="font-display text-3xl md:text-5xl font-medium tracking-[-0.025em] leading-[1.06] text-white">
            Power Your Possibilities.
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-[#B2B9C5]">
            Performance engineered for everything you imagine. Milled aluminum unibody
            opening seamlessly to calibrated tandem OLED clarity.
          </p>

          {/* Selectable laptop categories */}
          <div className="mt-6 flex flex-wrap gap-1.5 border-b border-white/10 pb-5">
            {LAPTOP_USE_CASES.map((uc) => {
              const selected = activeLaptopUseCase === uc.id;
              return (
                <button
                  key={uc.id}
                  type="button"
                  onClick={() => onSelectLaptopUseCase(uc.id, USE_CASE_FINISH[uc.id])}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    selected
                      ? 'bg-white text-[#07080A]'
                      : 'bg-white/5 text-[#C7CCD4] hover:bg-white/12 hover:text-white'
                  }`}
                >
                  {uc.label}
                </button>
              );
            })}
          </div>

          <div className="mt-5">
            <p className="text-xs font-mono text-[#60A5FA] tabular-nums">
              {activeUseCaseMeta.specHighlight}
            </p>
            <p className="mt-2 text-sm text-[#B2B9C5] leading-relaxed">
              {activeUseCaseMeta.summary}
            </p>
          </div>

          <div className="mt-6 pt-5 border-t border-white/10 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs text-[#8E96A4]">{featuredLaptop.brand}</p>
              <p className="text-base font-medium text-white">{featuredLaptop.name}</p>
              <p className="font-mono text-sm text-[#C7CCD4] tabular-nums mt-0.5">
                {formatPrice(featuredLaptop.discountPrice ?? featuredLaptop.price)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onInspectProduct(featuredLaptop)}
              className="px-4 py-2.5 rounded-lg bg-white text-[#07080A] text-xs font-semibold hover:bg-[#E4E7EC] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              Inspect 3D
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.div>
      </section>

      {/* SCENE 02 — THE SMARTPHONE EXPERIENCE */}
      <section
        id="scene-smartphones"
        className="relative z-10 min-h-[125vh] flex items-center justify-end px-5 md:px-10 py-28 max-w-[1440px] mx-auto"
      >
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-[490px] rounded-2xl bg-[#090B0F]/86 border border-white/10 p-6 md:p-8"
        >

          <h2 className="font-display text-3xl md:text-5xl font-medium tracking-[-0.025em] leading-[1.06] text-white">
            More Than a Smartphone.
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-[#B2B9C5]">
            Powerful technology. Beautifully designed. Always connected. Rotates 360° from
            its sapphire triple-lens array to an illuminated LTPO horizon display.
          </p>

          {/* Interactive live color finish switcher updating the 3D smartphone */}
          <div className="mt-6 pt-5 border-t border-white/10">
            <div className="flex items-center justify-between text-xs mb-3">
              <span className="text-[#9AA0AA]">Titanium finish</span>
              <span className="text-white font-medium">
                {PHONE_FINISHES.find((f) => f.hex === phoneColorHex)?.name || 'Black Titanium'}
              </span>
            </div>
            <div className="flex items-center gap-3">
              {PHONE_FINISHES.map((finish) => {
                const selected = finish.hex === phoneColorHex;
                return (
                  <button
                    key={finish.id}
                    type="button"
                    onClick={() => onSelectPhoneColor(finish.hex)}
                    title={finish.name}
                    aria-label={`Select ${finish.name} finish`}
                    className={`w-8 h-8 rounded-full transition-transform cursor-pointer border-2 ${
                      selected ? 'border-white scale-110' : 'border-white/20 hover:border-white/60'
                    }`}
                    style={{ backgroundColor: finish.hex }}
                  />
                );
              })}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-3 pt-4 border-t border-white/10 text-xs">
            <div>
              <p className="text-[#8E96A4]">Storage</p>
              <p className="text-white font-mono mt-0.5 tabular-nums">256 GB – 1 TB</p>
            </div>
            <div>
              <p className="text-[#8E96A4]">Camera</p>
              <p className="text-white font-mono mt-0.5 tabular-nums">48 MP 5× Opt</p>
            </div>
            <div>
              <p className="text-[#8E96A4]">From</p>
              <p className="text-white font-mono mt-0.5 tabular-nums">{formatPrice(flagshipPhone.price)}</p>
            </div>
          </div>

          <div className="mt-6 flex items-center gap-3">
            <button
              type="button"
              onClick={() => onInspectProduct(flagshipPhone)}
              className="px-4 py-2.5 rounded-lg bg-white text-[#07080A] text-xs font-semibold hover:bg-[#E4E7EC] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              View Flagship
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onJumpToCategory('smartphones')}
              className="px-4 py-2.5 rounded-lg border border-white/15 text-white text-xs font-medium hover:border-white/40 transition-colors cursor-pointer whitespace-nowrap"
            >
              All Smartphones
            </button>
          </div>
        </motion.div>
      </section>

      {/* SCENE 03 — AUDIO EXPERIENCE */}
      <section
        id="scene-audio"
        className="relative z-10 min-h-[125vh] flex items-center px-5 md:px-10 py-28 max-w-[1440px] mx-auto"
      >
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-[490px] rounded-2xl bg-[#090B0F]/86 border border-white/10 p-6 md:p-8"
        >
          <h2 className="font-display text-3xl md:text-5xl font-medium tracking-[-0.025em] leading-[1.06] text-white">
            Feel Every Detail.
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-[#B2B9C5]">
            Discover a richer world of sound. Machined folding yokes, memory-foam acoustic
            seals, and 50 mm beryllium drivers tuned for total stillness.
          </p>

          <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 pt-5 border-t border-white/10 text-xs">
            <div>
              <p className="text-white font-medium">Wireless Headphones</p>
              <p className="text-[#8E96A4] mt-0.5">42-hr adaptive ANC endurance</p>
            </div>
            <div>
              <p className="text-white font-medium">Lossless Earbuds</p>
              <p className="text-[#8E96A4] mt-0.5">Ultra-low latency studio chambers</p>
            </div>
            <div>
              <p className="text-white font-medium">Hybrid Cancellation</p>
              <p className="text-[#8E96A4] mt-0.5">8-mic ambient noise inversion</p>
            </div>
            <div>
              <p className="text-white font-medium">Audio Accessories</p>
              <p className="text-[#8E96A4] mt-0.5">USB-C DAC & braided cables</p>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-white/10 flex items-center justify-between gap-4">
            <div>
              <p className="text-base font-medium text-white">{flagshipAudio.name}</p>
              <p className="font-mono text-sm text-[#C7CCD4] tabular-nums mt-0.5">
                {formatPrice(flagshipAudio.discountPrice ?? flagshipAudio.price)}{' '}
                <span className="line-through text-[#6E7685] text-xs ml-1">
                  {formatPrice(flagshipAudio.price)}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => onInspectProduct(flagshipAudio)}
              className="px-4 py-2.5 rounded-lg bg-white text-[#07080A] text-xs font-semibold hover:bg-[#E4E7EC] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              Experience 3D
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.div>
      </section>

      {/* SCENE 04 — SMARTER LIVING (WEARABLES) */}
      <section
        id="scene-wearables"
        className="relative z-10 min-h-[125vh] flex items-center justify-end px-5 md:px-10 py-28 max-w-[1440px] mx-auto"
      >
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-[490px] rounded-2xl bg-[#090B0F]/86 border border-white/10 p-6 md:p-8"
        >
          <h2 className="font-display text-3xl md:text-5xl font-medium tracking-[-0.025em] leading-[1.06] text-white">
            Technology That Moves With You.
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-[#B2B9C5]">
            Stay connected to everything that matters. Grade-5 titanium, curved sapphire
            glass, and quick-release Italian leather engineered to endure 50 m underwater.
          </p>

          {/* Interactive Watch Face Switcher synced live to 3D Watch Dial */}
          <div className="mt-6 pt-5 border-t border-white/10">
            <p className="text-xs text-[#9AA0AA] mb-3">Preview watch face on 3D model</p>
            <div className="flex items-center gap-2">
              {(['Minimal Analog', 'Chronograph', 'Metric Digital'] as const).map((label, i) => {
                const selected = watchFaceIndex === i;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => onSelectWatchFace(i as 0 | 1 | 2)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      selected
                        ? 'bg-white text-[#07080A]'
                        : 'bg-white/5 text-[#C7CCD4] hover:bg-white/12 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-white/10 flex items-center justify-between gap-4">
            <div>
              <p className="text-base font-medium text-white">{flagshipWatch.name}</p>
              <p className="font-mono text-sm text-[#C7CCD4] tabular-nums mt-0.5">
                {formatPrice(flagshipWatch.price)} · 42 mm / 46 mm
              </p>
            </div>
            <button
              type="button"
              onClick={() => onInspectProduct(flagshipWatch)}
              className="px-4 py-2.5 rounded-lg bg-white text-[#07080A] text-xs font-semibold hover:bg-[#E4E7EC] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              Configure
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.div>
      </section>

      {/* SCENE 05 — THE ACCESSORY COLLECTION */}
      <section
        id="scene-accessories"
        className="relative z-10 min-h-[120vh] flex items-center px-5 md:px-10 py-28 max-w-[1440px] mx-auto"
      >
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-[520px] rounded-2xl bg-[#090B0F]/86 border border-white/10 p-6 md:p-8"
        >

          <h2 className="font-display text-3xl md:text-5xl font-medium tracking-[-0.025em] leading-[1.06] text-white">
            The Details Matter.
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-[#B2B9C5]">
            Complete your setup with chargers, power banks, mechanical keyboards, mice,
            cables and sleeves designed to work beautifully together.
          </p>

          <div className="mt-6 divide-y divide-white/8 border-t border-white/10">
            {accessoryProducts.map((acc) => (
              <button
                key={acc.id}
                type="button"
                onClick={() => onInspectProduct(acc)}
                className="w-full py-3 flex items-center justify-between text-left group cursor-pointer"
              >
                <div>
                  <p className="text-sm font-medium text-[#E5E7EB] group-hover:text-white transition-colors">
                    {acc.name}
                  </p>
                  <p className="text-xs text-[#8A92A0]">{acc.brand}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-[#C7CCD4] tabular-nums">
                    {formatPrice(acc.discountPrice ?? acc.price)}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#8A92A0] group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                </div>
              </button>
            ))}
          </div>

          <div className="mt-6">
            <button
              type="button"
              onClick={() => onJumpToCategory('accessories')}
              className="w-full py-3 rounded-xl bg-white text-[#07080A] text-xs font-semibold hover:bg-[#E4E7EC] transition-colors cursor-pointer"
            >
              Browse All Accessories
            </button>
          </div>
        </motion.div>
      </section>
    </>
  );
};
