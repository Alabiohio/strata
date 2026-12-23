import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, CheckCircle2, CreditCard, Lock, Smartphone, Truck } from 'lucide-react';
import { CartItem, OrderRecord } from '../types/store';
import { formatPrice, getProductById } from '../data/products';

interface CheckoutViewProps {
  items: CartItem[];
  onBack: () => void;
  onCompleteOrder: (order: OrderRecord) => void;
  onContinueShopping: () => void;
}

const DELIVERY_METHODS = [
  { id: 'express' as const, label: 'Standard Express', eta: '2–4 business days', cost: 0 },
  { id: 'priority' as const, label: 'Next-Day Priority', eta: 'Tomorrow by 18:00', cost: 35 },
  {
    id: 'white-glove' as const,
    label: 'White-Glove Courier',
    eta: 'Scheduled 2-hour window + setup',
    cost: 75,
  },
];

export const CheckoutView: React.FC<CheckoutViewProps> = ({
  items,
  onBack,
  onCompleteOrder,
  onContinueShopping,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState<'express' | 'priority' | 'white-glove'>(
    'express'
  );
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'digital' | 'cod'>('card');
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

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

  const subtotal = enriched.reduce((sum, r) => sum + r.unitPrice * r.item.quantity, 0);
  const methodObj = DELIVERY_METHODS.find((m) => m.id === deliveryMethod)!;
  const baseShipping = deliveryMethod === 'express' && subtotal >= 500 ? 0 : methodObj.cost;
  const shipping = enriched.length === 0 ? 0 : deliveryMethod === 'express' && subtotal < 500 ? 25 : baseShipping;
  const total = subtotal + shipping;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !email.trim() || !phone.trim() || !address.trim() || !city.trim()) {
      setError('Please complete all required customer and delivery fields.');
      return;
    }
    if (!email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');

    const order: OrderRecord = {
      id: `STR-${Math.floor(100000 + Math.random() * 899999)}`,
      createdAt: new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }),
      customerName: customerName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      address: address.trim(),
      city: city.trim(),
      postalCode: postalCode.trim() || '—',
      deliveryMethod,
      paymentMethod,
      items: enriched.map(({ item, product, color, storage, unitPrice }) => ({
        name: product.name,
        brand: product.brand,
        colorName: color.name,
        storageLabel: storage.label,
        quantity: item.quantity,
        unitPrice,
        image: product.image,
      })),
      subtotal,
      shipping,
      total,
      status: 'Confirmed — Preparing Shipment',
    };

    setConfirmedOrder(order);
    onCompleteOrder(order);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (confirmedOrder) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-20 min-h-screen bg-[#07080A] pt-28 pb-24 px-5 md:px-10"
      >
        <div className="max-w-[700px] mx-auto rounded-2xl bg-[#0C0E13] border border-white/12 p-8 md:p-10">
          <div className="flex items-center gap-3 text-[#8EC59B] mb-4">
            <CheckCircle2 className="w-6 h-6" />
            <span className="text-sm font-medium">{confirmedOrder.status}</span>
          </div>
          <h1 className="font-display text-3xl md:text-4xl font-medium text-white">
            Thank you, {confirmedOrder.customerName.split(' ')[0]}.
          </h1>
          <p className="mt-2 text-sm text-[#9AA0AA]">
            Order <span className="font-mono text-white">{confirmedOrder.id}</span> has been
            registered and saved to your Account order history. A confirmation copy will be
            sent to <span className="text-white">{confirmedOrder.email}</span>.
          </p>

          <div className="mt-8 pt-6 border-t border-white/10 divide-y divide-white/8">
            {confirmedOrder.items.map((row, idx) => (
              <div key={idx} className="py-3.5 flex items-center justify-between gap-4 text-sm">
                <div>
                  <p className="text-white font-medium">
                    {row.name} <span className="text-[#8E96A4] font-normal">× {row.quantity}</span>
                  </p>
                  <p className="text-xs text-[#8E96A4]">
                    {row.colorName} · {row.storageLabel}
                  </p>
                </div>
                <span className="font-mono text-white tabular-nums">
                  {formatPrice(row.unitPrice * row.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-6 pt-5 border-t border-white/10 space-y-2 text-sm">
            <div className="flex justify-between text-[#9AA0AA]">
              <span>Ship to</span>
              <span className="text-white text-right">
                {confirmedOrder.address}, {confirmedOrder.city}
              </span>
            </div>
            <div className="flex justify-between text-[#9AA0AA]">
              <span>Total paid</span>
              <span className="font-mono text-white tabular-nums">
                {formatPrice(confirmedOrder.total)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onContinueShopping}
            className="mt-8 w-full py-3.5 rounded-xl bg-white text-[#07080A] text-sm font-semibold hover:bg-[#E4E7EC] transition-colors cursor-pointer"
          >
            Return to Showroom
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="relative z-20 min-h-screen bg-[#07080A] pt-24 pb-24 px-5 md:px-10"
    >
      <div className="max-w-[1200px] mx-auto">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs text-[#9AA0AA] hover:text-white transition-colors mb-8 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Showroom
        </button>

        <h1 className="font-display text-3xl md:text-4xl font-medium text-white mb-10">
          Checkout
        </h1>

        {enriched.length === 0 ? (
          <div className="p-12 rounded-2xl border border-white/10 bg-[#0C0E13] text-center">
            <p className="text-white font-display text-xl">Your shopping bag is empty.</p>
            <button
              type="button"
              onClick={onContinueShopping}
              className="mt-6 px-6 py-3 rounded-xl bg-white text-[#07080A] text-xs font-semibold hover:bg-[#E4E7EC] transition-colors cursor-pointer"
            >
              Browse Devices
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start"
            noValidate
          >
            {/* Left form */}
            <div className="lg:col-span-7 space-y-8">
              {/* Customer Info */}
              <div className="rounded-2xl bg-[#0C0E13] border border-white/10 p-6 md:p-7 space-y-4">
                <h2 className="font-display text-lg font-medium text-white">
                  1. Customer Information
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1.5 sm:col-span-2">
                    <span className="text-xs text-[#9AA0AA]">Full Name *</span>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Alex Mercer"
                      className="w-full rounded-lg bg-[#090B0F] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-[#5D6472] focus:outline-none focus:border-white/50"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs text-[#9AA0AA]">Email Address *</span>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="alex@domain.com"
                      className="w-full rounded-lg bg-[#090B0F] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-[#5D6472] focus:outline-none focus:border-white/50"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs text-[#9AA0AA]">Phone Number *</span>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 (555) 234-5678"
                      className="w-full rounded-lg bg-[#090B0F] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-[#5D6472] focus:outline-none focus:border-white/50"
                    />
                  </label>
                </div>
              </div>

              {/* Delivery Address */}
              <div className="rounded-2xl bg-[#0C0E13] border border-white/10 p-6 md:p-7 space-y-4">
                <h2 className="font-display text-lg font-medium text-white">2. Delivery Address</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1.5 sm:col-span-2">
                    <span className="text-xs text-[#9AA0AA]">Street Address *</span>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="145 Mercer Street, Suite 4B"
                      className="w-full rounded-lg bg-[#090B0F] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-[#5D6472] focus:outline-none focus:border-white/50"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs text-[#9AA0AA]">City *</span>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="New York"
                      className="w-full rounded-lg bg-[#090B0F] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-[#5D6472] focus:outline-none focus:border-white/50"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs text-[#9AA0AA]">Postal Code</span>
                    <input
                      type="text"
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="10012"
                      className="w-full rounded-lg bg-[#090B0F] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-[#5D6472] focus:outline-none focus:border-white/50"
                    />
                  </label>
                </div>
              </div>

              {/* Delivery Method */}
              <div className="rounded-2xl bg-[#0C0E13] border border-white/10 p-6 md:p-7 space-y-3">
                <h2 className="font-display text-lg font-medium text-white mb-2">
                  3. Delivery Method
                </h2>
                {DELIVERY_METHODS.map((m) => {
                  const selected = deliveryMethod === m.id;
                  const displayCost =
                    m.id === 'express' ? (subtotal >= 500 ? 'Free' : formatPrice(25)) : formatPrice(m.cost);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setDeliveryMethod(m.id)}
                      className={`w-full p-4 rounded-xl border text-left flex items-center justify-between gap-4 transition-colors cursor-pointer ${
                        selected
                          ? 'bg-white/8 border-white'
                          : 'bg-[#090B0F] border-white/12 hover:border-white/30'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Truck className="w-4 h-4 text-[#9AA0AA]" />
                        <div>
                          <p className="text-sm font-medium text-white">{m.label}</p>
                          <p className="text-xs text-[#8E96A4]">{m.eta}</p>
                        </div>
                      </div>
                      <span className="font-mono text-xs text-white tabular-nums">
                        {displayCost}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Payment Method */}
              <div className="rounded-2xl bg-[#0C0E13] border border-white/10 p-6 md:p-7 space-y-3">
                <h2 className="font-display text-lg font-medium text-white mb-2">
                  4. Payment Method
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { id: 'card' as const, label: 'Card', icon: CreditCard },
                    { id: 'digital' as const, label: 'Digital Pay', icon: Smartphone },
                    { id: 'cod' as const, label: 'Pay on Delivery', icon: Truck },
                  ].map(({ id, label, icon: Icon }) => {
                    const selected = paymentMethod === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setPaymentMethod(id)}
                        className={`p-3.5 rounded-xl border flex items-center justify-center gap-2 text-xs font-medium transition-colors cursor-pointer ${
                          selected
                            ? 'bg-white text-[#07080A] border-white'
                            : 'bg-[#090B0F] border-white/15 text-[#C7CCD4] hover:border-white/40'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {label}
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-[#7E8694] pt-2">
                  Demo checkout: no real payment card is charged. Orders are stored locally inside
                  your Account history.
                </p>
              </div>
            </div>

            {/* Right Order Summary */}
            <aside className="lg:col-span-5 lg:sticky lg:top-24 rounded-2xl bg-[#0C0E13] border border-white/10 p-6 md:p-7 space-y-5">
              <h2 className="font-display text-lg font-medium text-white">Order Summary</h2>

              <ul className="divide-y divide-white/8 max-h-[320px] overflow-y-auto pr-1">
                {enriched.map(({ item, product, color, storage, unitPrice }) => (
                  <li key={item.key} className="py-3 flex gap-3.5">
                    <img
                      src={product.image}
                      alt={product.name}
                      referrerPolicy="no-referrer"
                      className="w-14 h-14 rounded-lg object-cover bg-[#15181F] border border-white/10 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white font-medium truncate">
                        {product.name}{' '}
                        <span className="text-[#8E96A4] font-normal">× {item.quantity}</span>
                      </p>
                      <p className="text-xs text-[#8E96A4] truncate">
                        {color.name} · {storage.label}
                      </p>
                    </div>
                    <span className="font-mono text-xs text-white tabular-nums shrink-0">
                      {formatPrice(unitPrice * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="pt-4 border-t border-white/10 space-y-2.5 text-sm">
                <div className="flex justify-between text-[#9AA0AA]">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums text-white">{formatPrice(subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#9AA0AA]">
                  <span>Delivery</span>
                  <span className="font-mono tabular-nums text-white">
                    {shipping === 0 ? 'Complimentary' : formatPrice(shipping)}
                  </span>
                </div>
                <div className="pt-3 border-t border-white/10 flex justify-between text-base font-medium text-white">
                  <span>Total</span>
                  <span className="font-mono tabular-nums">{formatPrice(total)}</span>
                </div>
              </div>

              {error && <p className="text-xs text-[#F87171]">{error}</p>}

              <button
                type="submit"
                className="w-full py-3.5 rounded-xl bg-white text-[#07080A] text-sm font-semibold hover:bg-[#E4E7EC] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                Complete Order · {formatPrice(total)}
              </button>
            </aside>
          </form>
        )}
      </div>
    </motion.div>
  );
};
