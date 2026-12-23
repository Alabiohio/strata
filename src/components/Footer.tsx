import React, { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { InfoModalContent } from '../types/store';

interface FooterProps {
  onSelectCategory: (category: string) => void;
  onOpenInfo: (info: InfoModalContent) => void;
}

const INFO_DOCS: Record<string, InfoModalContent> = {
  shipping: {
    title: 'Shipping & Returns',
    subtitle: 'Insured worldwide dispatch with complimentary 30-day returns.',
    sections: [
      {
        heading: 'Express & Priority Delivery',
        body: 'Orders over $500 qualify for complimentary insured express shipping (2–4 business days). Next-Day Priority and scheduled White-Glove Courier options are selectable during checkout.',
      },
      {
        heading: '30-Day Studio Return Policy',
        body: 'Return any eligible item within 30 calendar days of delivery in original condition with all accessories. Prepaid return labels are generated upon request with zero restocking fees.',
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    subtitle: 'Minimal data collection built around customer confidentiality.',
    sections: [
      {
        heading: 'Local Cart & Order Persistence',
        body: 'This showroom keeps your shopping bag, saved items, and order receipts locally inside your browser storage so you can return effortlessly without unnecessary third-party tracking.',
      },
      {
        heading: 'Newsletter Communications',
        body: 'Email addresses submitted for studio dispatches are used exclusively for product launch announcements and may be unsubscribed at any time.',
      },
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    subtitle: 'Transparent pricing, warranty terms, and consumer protections.',
    sections: [
      {
        heading: 'Pricing & Availability',
        body: 'All prices are displayed in USD. Inventory counts update dynamically based on real-time showroom allocation. Promotional pricing applies only while stock remains available.',
      },
      {
        heading: 'Warranty Coverage',
        body: 'Every device carries a minimum 2-year hardware warranty covering manufacturing defects, panel uniformity, and structural tolerances.',
      },
    ],
  },
  support: {
    title: 'Customer Support',
    subtitle: 'Direct specialist guidance from configuration to setup.',
    sections: [
      {
        heading: 'Studio Concierge',
        body: 'Email concierge@strata-showroom.example or call +1 (800) 555-0194 daily between 08:00 and 21:00 EST for tailored device comparisons and order assistance.',
      },
      {
        heading: 'Flagship Appointments',
        body: 'Private listening rooms and color-grading calibration sessions are available at our London, Tokyo, and New York showrooms.',
      },
    ],
  },
};

export const Footer: React.FC<FooterProps> = ({ onSelectCategory, onOpenInfo }) => {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [error, setError] = useState('');

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');
    setSubscribed(true);
    setEmail('');
  };

  return (
    <footer className="relative z-20 bg-[#07080A] border-t border-white/10 pt-20 pb-12 px-5 md:px-10">
      <div className="max-w-[1440px] mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 pb-16 border-b border-white/10">
          {/* Brand Column */}
          <div className="lg:col-span-4">
            <span className="font-display text-xl font-semibold tracking-[0.22em] text-white">
              STRATA
            </span>
            <p className="mt-4 text-sm leading-relaxed text-[#9AA0AA] max-w-xs">
              An architectural digital showroom presenting flagship laptops, smartphones,
              wireless audio, wearables, and modular accessories.
            </p>
            <div className="mt-6 text-xs text-[#8A92A0] space-y-1">
              <p>concierge@strata-showroom.example</p>
              <p className="font-mono tabular-nums">+2348005550194</p>
              <p>London · Tokyo · New York</p>
            </div>
          </div>

          {/* Categories */}
          <div className="lg:col-span-2">
            <h4 className="text-xs font-medium text-white mb-4">Categories</h4>
            <ul className="space-y-2.5 text-sm text-[#9AA0AA]">
              {(['laptops', 'smartphones', 'audio', 'wearables', 'accessories'] as const).map(
                (cat) => (
                  <li key={cat}>
                    <button
                      type="button"
                      onClick={() => onSelectCategory(cat)}
                      className="capitalize hover:text-white transition-colors cursor-pointer"
                    >
                      {cat}
                    </button>
                  </li>
                )
              )}
            </ul>
          </div>

          {/* Support & Legal */}
          <div className="lg:col-span-2">
            <h4 className="text-xs font-medium text-white mb-4">Support</h4>
            <ul className="space-y-2.5 text-sm text-[#9AA0AA]">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfo(INFO_DOCS.support)}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Customer Support
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfo(INFO_DOCS.shipping)}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Shipping & Returns
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfo(INFO_DOCS.privacy)}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfo(INFO_DOCS.terms)}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Terms & Conditions
                </button>
              </li>
            </ul>
          </div>

          {/* Newsletter */}
          <div className="lg:col-span-4">
            <h4 className="text-xs font-medium text-white mb-4">Studio Dispatches</h4>
            <p className="text-sm text-[#9AA0AA] mb-4">
              Receive private launch invitations and hardware release notes.
            </p>
            {subscribed ? (
              <div className="flex items-center gap-2 text-sm text-white py-3 border-b border-white/30">
                <Check className="w-4 h-4 text-[#60A5FA]" />
                You are subscribed to studio updates.
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="space-y-2" noValidate>
                <div className="flex rounded-xl overflow-hidden border border-white/15 focus-within:border-white/50 transition-colors bg-[#0C0E12]">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email address"
                    aria-label="Email address for newsletter"
                    className="flex-1 bg-transparent px-4 py-3 text-sm text-white placeholder-[#6E7685] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="px-4 py-3 text-white hover:bg-white/10 transition-colors inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer whitespace-nowrap"
                    aria-label="Subscribe"
                  >
                    Join
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                {error && <p className="text-xs text-[#F87171]">{error}</p>}
              </form>
            )}
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6E7685]">
          <p>
            © {new Date().getFullYear()}{' '}
            <a
              href="https://oheo.site/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white underline transition-colors"
            >
              OHEO LTD
            </a>
            . All rights reserved · RC 10052491
          </p>
          <div className="flex items-center gap-6">
            <a
              href="#hero"
              onClick={(e) => {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:text-white transition-colors"
            >
              Back to top
            </a>
            <span>Instagram · X · YouTube</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
