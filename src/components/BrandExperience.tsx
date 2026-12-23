import React from 'react';
import { motion } from 'framer-motion';

const PILLARS = [
  {
    index: '01',
    title: 'Carefully Selected Hardware',
    detail:
      'Every instrument in our catalog is evaluated for chassis tolerance, acoustic fidelity, thermal silence, and multi-year longevity before earning shelf space.',
  },
  {
    index: '02',
    title: 'Verified Authenticity',
    detail:
      'Sourced directly from authorized flagship manufacturers with serialized factory warranties, sealed packaging, and full regional service coverage.',
  },
  {
    index: '03',
    title: 'Protected Checkout',
    detail:
      'End-to-end encrypted payments supporting major cards, digital wallets, and verified courier delivery options with transparent pricing.',
  },
  {
    index: '04',
    title: 'Precision Fulfillment',
    detail:
      'Insured express dispatch with shock-dampened packaging, live transit updates, and complimentary 30-day studio returns.',
  },
  {
    index: '05',
    title: 'Dedicated Specialists',
    detail:
      'Human technical advisors available seven days a week for configuration guidance, setup migration, and post-purchase care.',
  },
];

export const BrandExperience: React.FC = () => {
  return (
    <section
      id="brand-experience"
      className="relative z-20 bg-[#0A0C10] border-t border-white/10 py-24 md:py-32 px-5 md:px-10"
    >
      <div className="max-w-[1440px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          <div className="lg:col-span-5 lg:sticky lg:top-28">
            <h2 className="font-display text-3xl md:text-5xl font-medium tracking-[-0.025em] leading-[1.06] text-white">
              Better Technology.
              <br />
              <span className="text-[#9AA0AA]">Better Experiences.</span>
            </h2>
            <p className="mt-5 text-[15px] leading-relaxed text-[#A8B0BC] max-w-md">
              We strip away the noise of conventional electronics retail so every material,
              hinge, acoustic chamber, and display speaks for itself.
            </p>

            {/* Subtle architectural horizontal precision bars */}
            <div className="mt-10 pt-8 border-t border-white/10 grid grid-cols-2 gap-6 text-xs">
              <div>
                <p className="font-display text-3xl font-medium text-white tabular-nums">30 Days</p>
                <p className="text-[#8E96A4] mt-1">No-friction home trial & returns</p>
              </div>
              <div>
                <p className="font-display text-3xl font-medium text-white tabular-nums">2 Years</p>
                <p className="text-[#8E96A4] mt-1">Standard hardware warranty included</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 divide-y divide-white/10 border-t border-b border-white/10">
            {PILLARS.map((pillar, i) => (
              <motion.div
                key={pillar.index}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{
                  duration: 0.65,
                  delay: i * 0.05,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="py-8 grid grid-cols-12 gap-4 items-baseline group"
              >
                <div className="col-span-10 sm:col-span-11">
                  <h3 className="font-display text-xl md:text-2xl font-medium text-white tracking-tight">
                    {pillar.title}
                  </h3>
                  <p className="mt-2.5 text-sm md:text-[15px] leading-relaxed text-[#9AA0AA] max-w-xl">
                    {pillar.detail}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
