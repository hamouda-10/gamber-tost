import React, { useMemo, useState } from 'react';
import {
  X,
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  CreditCard,
  Smartphone,
  Banknote,
  Building2,
  Percent,
  CheckCircle2,
  Copy,
  Check,
  ArrowRight,
  Tag,
} from 'lucide-react';
import {
  CAIRO_GIZA_AREAS,
  FLAT_DELIVERY_FEE_EGP,
  FREE_DELIVERY_THRESHOLD_EGP,
  PAYMENT_METHODS,
  PROMO_CODES,
  formatEgp,
  type CartItem,
  type EgyptianPaymentMethod,
  type SavedOrder,
} from '../data/catalog';
import { SauceBoxArtwork } from './ShopSection';

interface CartCheckoutDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (cartItemId: string, delta: number) => void;
  onRemoveItem: (cartItemId: string) => void;
  onOrderComplete: (order: SavedOrder) => void;
}

type DrawerStep = 'cart' | 'checkout' | 'confirmed';

export const CartCheckoutDrawer: React.FC<CartCheckoutDrawerProps> = ({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onOrderComplete,
}) => {
  const [step, setStep] = useState<DrawerStep>('cart');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [promoError, setPromoError] = useState('');

  // Checkout Form State
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [area, setArea] = useState(CAIRO_GIZA_AREAS[0]);
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<EgyptianPaymentMethod>('cod');

  // Egyptian Payment Specific Fields
  const [walletProvider, setWalletProvider] = useState('فودافون كاش');
  const [walletNumber, setWalletNumber] = useState('');
  const [instapayRef, setInstapayRef] = useState('');
  const [copiedIp, setCopiedIp] = useState(false);
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [valuPhone, setValuPhone] = useState('');
  const [valuMonths, setValuMonths] = useState<3 | 6>(3);

  const [formError, setFormError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<SavedOrder | null>(null);

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.unitPriceEgp * item.quantity, 0),
    [items]
  );

  const discountEgp = useMemo(() => {
    if (!appliedPromo || !PROMO_CODES[appliedPromo]) return 0;
    return Math.round((subtotal * PROMO_CODES[appliedPromo].percent) / 100);
  }, [appliedPromo, subtotal]);

  const deliveryEgp =
    subtotal === 0 || subtotal >= FREE_DELIVERY_THRESHOLD_EGP
      ? 0
      : FLAT_DELIVERY_FEE_EGP;

  const grandTotal = Math.max(0, subtotal - discountEgp + deliveryEgp);
  const remainingForFree = Math.max(0, FREE_DELIVERY_THRESHOLD_EGP - subtotal);
  const freeProgress = Math.min(100, (subtotal / FREE_DELIVERY_THRESHOLD_EGP) * 100);

  if (!open) return null;

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    if (PROMO_CODES[code]) {
      setAppliedPromo(code);
      setPromoError('');
    } else {
      setPromoError('كود الخصم غير صحيح. جرّب EMBER15');
    }
  };

  const handleCopyInstapay = () => {
    navigator.clipboard?.writeText('emberbun@instapay').catch(() => {});
    setCopiedIp(true);
    window.setTimeout(() => setCopiedIp(false), 1800);
  };

  const detectCardNetwork = (num: string) => {
    const digits = num.replace(/\D/g, '');
    if (digits.startsWith('5078')) return 'بطاقة ميزة المصرية';
    if (digits.startsWith('4')) return 'فيزا (Visa)';
    if (digits.startsWith('5')) return 'ماستركارد (Mastercard)';
    return 'ميزة / فيزا / ماستركارد';
  };

  const validateAndSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (customerName.trim().length < 2) {
      setFormError('يرجى كتابة الاسم الكامل.');
      return;
    }

    const cleanPhone = phone.replace(/\s+/g, '');
    if (!/^01[0125]\d{8}$/.test(cleanPhone)) {
      setFormError('يرجى إدخال رقم موبايل مصري صحيح مكوّن من ١١ رقماً (يبدأ بـ 010 أو 011 أو 012 أو 015).');
      return;
    }

    if (address.trim().length < 6) {
      setFormError('يرجى كتابة العنوان التفصيلي (اسم الشارع، رقم العمارة، الدور).');
      return;
    }

    if (paymentMethod === 'vodafone_cash') {
      const cleanWallet = walletNumber.replace(/\s+/g, '');
      if (!/^01[0125]\d{8}$/.test(cleanWallet)) {
        setFormError('يرجى إدخال رقم المحفظة الإلكترونية المصرية الصحيح (١١ رقماً).');
        return;
      }
    }

    if (paymentMethod === 'instapay') {
      if (instapayRef.trim().length < 4) {
        setFormError('يرجى إدخال حساب إنستاباي الخاص بك أو رقم مرجع التحويل.');
        return;
      }
    }

    if (paymentMethod === 'card_meeza') {
      const digits = cardNumber.replace(/\D/g, '');
      if (digits.length < 16) {
        setFormError('يرجى إدخال رقم البطاقة البنكية المكوّن من ١٦ رقماً.');
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry.trim())) {
        setFormError('يرجى إدخال تاريخ انتهاء البطاقة بصيغة MM/YY.');
        return;
      }
      if (cardCvv.trim().length < 3) {
        setFormError('يرجى إدخال رمز الأمان CVV.');
        return;
      }
    }

    if (paymentMethod === 'valu') {
      const cleanValu = valuPhone.replace(/\s+/g, '');
      if (!/^01[0125]\d{8}$/.test(cleanValu)) {
        setFormError('يرجى إدخال رقم الموبايل المسجل في تطبيق ڤاليو (١١ رقماً).');
        return;
      }
    }

    const methodInfo = PAYMENT_METHODS.find((m) => m.id === paymentMethod);
    let paymentLabel = methodInfo?.title || 'الدفع عند الاستلام';
    if (paymentMethod === 'vodafone_cash') {
      paymentLabel = `${walletProvider} (${walletNumber})`;
    } else if (paymentMethod === 'instapay') {
      paymentLabel = `إنستاباي — مرجع: ${instapayRef.trim()}`;
    } else if (paymentMethod === 'card_meeza') {
      const last4 = cardNumber.replace(/\D/g, '').slice(-4);
      paymentLabel = `${detectCardNetwork(cardNumber)} تنتهي بـ ${last4}`;
    } else if (paymentMethod === 'valu') {
      paymentLabel = `تقسيط ڤاليو (${valuMonths} أشهر — ${formatEgp(grandTotal / valuMonths)}/شهر)`;
    }

    const orderNum = `EB-${Math.floor(1000 + Math.random() * 9000)}`;
    const newOrder: SavedOrder = {
      orderNumber: orderNum,
      createdAt: new Date().toLocaleString('ar-EG', {
        hour: '2-digit',
        minute: '2-digit',
        day: 'numeric',
        month: 'short',
      }),
      status: 'preparing',
      customerName: customerName.trim(),
      phone: cleanPhone,
      area,
      address: address.trim(),
      paymentMethod,
      paymentLabel,
      subtotalEgp: subtotal,
      deliveryEgp,
      discountEgp,
      totalEgp: grandTotal,
      items: [...items],
    };

    setConfirmedOrder(newOrder);
    onOrderComplete(newOrder);
    setStep('confirmed');
  };

  const handleCloseDrawer = () => {
    if (step === 'confirmed') {
      setStep('cart');
      setConfirmedOrder(null);
      setAppliedPromo(null);
      setPromoInput('');
    }
    onClose();
  };

  const renderPaymentIcon = (id: EgyptianPaymentMethod) => {
    switch (id) {
      case 'cod':
        return <Banknote className="w-5 h-5" />;
      case 'vodafone_cash':
        return <Smartphone className="w-5 h-5" />;
      case 'instapay':
        return <Building2 className="w-5 h-5" />;
      case 'card_meeza':
        return <CreditCard className="w-5 h-5" />;
      case 'valu':
        return <Percent className="w-5 h-5" />;
    }
  };

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label="سلة الطلبات وإتمام الدفع"
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
      onClick={handleCloseDrawer}
    >
      <aside
        className="w-full max-w-[490px] h-full bg-[#15110B] border-r border-[#F6EEDC]/12 flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-6 py-5 border-b border-[#F6EEDC]/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => setStep('cart')}
                aria-label="العودة للسلة"
                className="cursor-pointer w-9 h-9 rounded-full bg-[#1F1810] text-[#F6EEDC] hover:text-[#E3B23C] flex items-center justify-center transition-colors"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
            <div>
              <h2 className="font-ruqaa text-2xl text-[#F6EEDC] leading-[1.2]">
                {step === 'cart' && 'سلة الطلبات'}
                {step === 'checkout' && 'التوصيل والدفع بالجنيه المصري'}
                {step === 'confirmed' && 'تم تأكيد طلبك بنجاح'}
              </h2>
              {step === 'cart' && (
                <p className="font-cairo text-xs text-[#F6EEDC]/55 mt-0.5 tabular-nums">
                  {items.reduce((s, i) => s + i.quantity, 0)} أصناف في السلة
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleCloseDrawer}
            aria-label="إغلاق السلة"
            className="cursor-pointer w-9 h-9 rounded-full bg-[#1F1810] text-[#F6EEDC] hover:text-[#E3B23C] flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* STEP 1: CART */}
        {step === 'cart' && (
          <>
            {items.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center px-8 text-center">
                <div className="w-16 h-16 rounded-full bg-[#1E170F] border border-[#F6EEDC]/10 flex items-center justify-center text-[#E3B23C] mb-4">
                  <ShoppingBag className="w-7 h-7" />
                </div>
                <p className="font-ruqaa text-2xl text-[#F6EEDC]">سلتك فارغة حالياً</p>
                <p className="font-cairo text-sm text-[#F6EEDC]/60 mt-2 leading-relaxed">
                  تصفح قائمة جمر وخبز وأضف السماش برجر المفضل لديك مع الإضافات والصوصات.
                </p>
                <button
                  type="button"
                  onClick={handleCloseDrawer}
                  className="mt-6 cursor-pointer px-6 py-3 rounded-full bg-[#E3B23C] text-[#17130F] font-cairo font-bold text-sm hover:bg-[#f0c251] transition-colors"
                >
                  تصفح القائمة
                </button>
              </div>
            ) : (
              <>
                {/* Free delivery progress */}
                <div className="px-6 py-3.5 bg-[#1B150D] border-b border-[#F6EEDC]/8">
                  <div className="flex items-center justify-between text-xs font-cairo mb-2">
                    <span className="text-[#F6EEDC]/80">
                      {remainingForFree === 0
                        ? 'مبروك! حصلت على توصيل مجاني داخل القاهرة والجيزة'
                        : `أضف ${formatEgp(remainingForFree)} للحصول على توصيل مجاني`}
                    </span>
                    <span className="text-[#E3B23C] font-semibold tabular-nums">
                      {Math.round(freeProgress)}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#2A2116] overflow-hidden">
                    <div
                      className="h-full bg-[#E3B23C] transition-all duration-300"
                      style={{ width: `${freeProgress}%` }}
                    />
                  </div>
                </div>

                {/* Item List */}
                <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
                  {items.map((item) => (
                    <div
                      key={item.cartItemId}
                      className="flex gap-3.5 pb-4 border-b border-[#F6EEDC]/10"
                    >
                      <div className="w-20 h-20 rounded-lg overflow-hidden bg-[#1D160E] shrink-0 border border-[#F6EEDC]/10">
                        {item.isSauceBoxSvg ? (
                          <SauceBoxArtwork />
                        ) : item.image ? (
                          <img
                            src={item.image}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className={`w-full h-full object-cover ${item.imageClassName || ''}`}
                          />
                        ) : null}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-ruqaa text-lg text-[#F6EEDC] leading-snug">
                            {item.name}
                          </h3>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.cartItemId)}
                            aria-label={`حذف ${item.name}`}
                            className="cursor-pointer text-[#F6EEDC]/45 hover:text-red-400 transition-colors p-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <p className="font-cairo text-xs text-[#F6EEDC]/60 mt-0.5">
                          {item.sizeLabel}
                        </p>
                        {item.addonLabels.length > 0 && (
                          <p className="font-cairo text-xs text-[#E3B23C]/90 mt-0.5">
                            + {item.addonLabels.join('، ')}
                          </p>
                        )}
                        {item.notes && (
                          <p className="font-cairo text-xs text-[#F6EEDC]/50 mt-0.5">
                            ملاحظة: {item.notes}
                          </p>
                        )}

                        <div className="mt-3 flex items-center justify-between">
                          <div className="inline-flex items-center rounded-lg bg-[#1D160E] border border-[#F6EEDC]/12 h-8 px-1">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.cartItemId, -1)}
                              aria-label="تقليل"
                              className="cursor-pointer w-6 h-6 flex items-center justify-center text-[#F6EEDC]/80 hover:text-[#E3B23C]"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-7 text-center font-cairo text-xs font-bold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.cartItemId, 1)}
                              aria-label="زيادة"
                              className="cursor-pointer w-6 h-6 flex items-center justify-center text-[#F6EEDC]/80 hover:text-[#E3B23C]"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <span className="font-cairo font-bold text-sm text-[#E3B23C] tabular-nums">
                            {formatEgp(item.unitPriceEgp * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Promo Code Box */}
                  <div className="pt-1">
                    <label className="block font-cairo text-xs text-[#F6EEDC]/65 mb-2">
                      كود الخصم (جرّب <span className="text-[#E3B23C] font-semibold">EMBER15</span> لخصم ١٥٪)
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Tag className="w-4 h-4 text-[#F6EEDC]/40 absolute right-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={promoInput}
                          onChange={(e) => setPromoInput(e.target.value)}
                          placeholder="أدخل كود الخصم"
                          className="w-full h-10 pr-9 pl-3 rounded-lg bg-[#1C160F] border border-[#F6EEDC]/12 text-xs text-[#F6EEDC] focus:outline-none focus:border-[#E3B23C] font-cairo"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleApplyPromo}
                        className="cursor-pointer px-4 h-10 rounded-lg border border-[#E3B23C] text-[#E3B23C] hover:bg-[#E3B23C] hover:text-[#17130F] font-cairo text-xs font-bold transition-colors whitespace-nowrap"
                      >
                        تطبيق
                      </button>
                    </div>
                    {promoError && (
                      <p className="font-cairo text-xs text-red-400 mt-1.5">{promoError}</p>
                    )}
                    {appliedPromo && (
                      <p className="font-cairo text-xs text-emerald-400 mt-1.5">
                        تم تطبيق كود {appliedPromo} ({PROMO_CODES[appliedPromo].label})
                      </p>
                    )}
                  </div>
                </div>

                {/* Totals & Proceed CTA */}
                <div className="px-6 py-5 border-t border-[#F6EEDC]/12 bg-[#120E09]">
                  <div className="space-y-2 text-sm font-cairo mb-4">
                    <div className="flex justify-between text-[#F6EEDC]/75">
                      <span>المجموع الفرعي</span>
                      <span className="tabular-nums">{formatEgp(subtotal)}</span>
                    </div>
                    {discountEgp > 0 && (
                      <div className="flex justify-between text-emerald-400">
                        <span>الخصم ({appliedPromo})</span>
                        <span className="tabular-nums">- {formatEgp(discountEgp)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-[#F6EEDC]/75">
                      <span>رسوم التوصيل</span>
                      <span className="tabular-nums">
                        {deliveryEgp === 0 ? 'مجاني' : formatEgp(deliveryEgp)}
                      </span>
                    </div>
                    <div className="flex justify-between text-base font-bold text-[#F6EEDC] pt-2 border-t border-[#F6EEDC]/10">
                      <span>الإجمالي المستحق</span>
                      <span className="text-[#E3B23C] tabular-nums">
                        {formatEgp(grandTotal)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setStep('checkout')}
                    className="cursor-pointer w-full h-12 rounded-xl bg-[#E3B23C] hover:bg-[#f0c251] text-[#17130F] font-cairo font-bold text-sm transition-colors"
                  >
                    متابعة لإتمام الطلب والدفع
                  </button>
                </div>
              </>
            )}
          </>
        )}

        {/* STEP 2: EGYPTIAN CHECKOUT & PAYMENT */}
        {step === 'checkout' && (
          <form onSubmit={validateAndSubmitOrder} className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              {/* Delivery Information */}
              <div>
                <h3 className="font-cairo text-sm font-bold text-[#E3B23C] mb-3">
                  ١. بيانات التوصيل (القاهرة والجيزة)
                </h3>
                <div className="space-y-3">
                  <div>
                    <label className="block font-cairo text-xs text-[#F6EEDC]/70 mb-1">
                      الاسم الكامل
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="مثال: أحمد محمود"
                      className="w-full h-10 px-3.5 rounded-lg bg-[#1C160F] border border-[#F6EEDC]/12 text-sm text-[#F6EEDC] focus:outline-none focus:border-[#E3B23C] font-cairo"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-cairo text-xs text-[#F6EEDC]/70 mb-1">
                        رقم الموبايل المصري
                      </label>
                      <input
                        type="tel"
                        dir="ltr"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="01012345678"
                        className="w-full h-10 px-3.5 rounded-lg bg-[#1C160F] border border-[#F6EEDC]/12 text-sm text-[#F6EEDC] text-left focus:outline-none focus:border-[#E3B23C] font-cairo tabular-nums"
                      />
                    </div>

                    <div>
                      <label className="block font-cairo text-xs text-[#F6EEDC]/70 mb-1">
                        المنطقة
                      </label>
                      <select
                        value={area}
                        onChange={(e) => setArea(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg bg-[#1C160F] border border-[#F6EEDC]/12 text-xs text-[#F6EEDC] focus:outline-none focus:border-[#E3B23C] font-cairo"
                      >
                        {CAIRO_GIZA_AREAS.map((a) => (
                          <option key={a} value={a}>
                            {a}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block font-cairo text-xs text-[#F6EEDC]/70 mb-1">
                      العنوان التفصيلي
                    </label>
                    <input
                      type="text"
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="اسم الشارع، رقم العمارة، الدور ورقم الشقة"
                      className="w-full h-10 px-3.5 rounded-lg bg-[#1C160F] border border-[#F6EEDC]/12 text-sm text-[#F6EEDC] focus:outline-none focus:border-[#E3B23C] font-cairo"
                    />
                  </div>
                </div>
              </div>

              {/* Egyptian Payment Methods */}
              <div>
                <h3 className="font-cairo text-sm font-bold text-[#E3B23C] mb-3">
                  ٢. اختر وسيلة الدفع (بالجنيه المصري)
                </h3>

                <div className="space-y-2.5">
                  {PAYMENT_METHODS.map((method) => {
                    const active = paymentMethod === method.id;
                    return (
                      <div
                        key={method.id}
                        className={`rounded-xl border transition-colors ${
                          active
                            ? 'bg-[#211A10] border-[#E3B23C]'
                            : 'bg-[#19130D] border-[#F6EEDC]/10 hover:border-[#F6EEDC]/25'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setPaymentMethod(method.id)}
                          className="cursor-pointer w-full p-3.5 flex items-start gap-3 text-right"
                        >
                          <div
                            className={`mt-0.5 shrink-0 ${
                              active ? 'text-[#E3B23C]' : 'text-[#F6EEDC]/60'
                            }`}
                          >
                            {renderPaymentIcon(method.id)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-cairo font-bold text-sm text-[#F6EEDC]">
                                {method.title}
                              </span>
                              <span className="font-cairo text-[11px] font-semibold text-[#E3B23C] shrink-0">
                                {method.badge}
                              </span>
                            </div>
                            <p className="font-cairo text-xs text-[#F6EEDC]/60 mt-0.5">
                              {method.subtitle}
                            </p>
                          </div>
                        </button>

                        {/* Method-specific Egyptian payment fields */}
                        {active && method.id === 'vodafone_cash' && (
                          <div className="px-4 pb-4 pt-1 border-t border-[#F6EEDC]/10 space-y-2.5">
                            <div className="flex flex-wrap gap-1.5 pt-2">
                              {['فودافون كاش', 'أورانج كاش', 'اتصالات كاش', 'وي باي'].map(
                                (prov) => (
                                  <button
                                    key={prov}
                                    type="button"
                                    onClick={() => setWalletProvider(prov)}
                                    className={`cursor-pointer px-2.5 py-1 rounded-md text-xs font-cairo font-semibold transition-colors ${
                                      walletProvider === prov
                                        ? 'bg-[#E3B23C] text-[#17130F]'
                                        : 'bg-[#130F0A] text-[#F6EEDC]/75 hover:text-[#F6EEDC]'
                                    }`}
                                  >
                                    {prov}
                                  </button>
                                )
                              )}
                            </div>
                            <input
                              type="tel"
                              dir="ltr"
                              value={walletNumber}
                              onChange={(e) => setWalletNumber(e.target.value)}
                              placeholder="رقم المحفظة: 010XXXXXXXX"
                              className="w-full h-10 px-3.5 rounded-lg bg-[#130F0A] border border-[#F6EEDC]/15 text-sm text-[#F6EEDC] text-left focus:outline-none focus:border-[#E3B23C] font-cairo tabular-nums"
                            />
                            <p className="font-cairo text-[11px] text-[#F6EEDC]/55">
                              سيتم إرسال طلب تأكيد الدفع الفوري على محفظتك بقيمة{' '}
                              {formatEgp(grandTotal)}.
                            </p>
                          </div>
                        )}

                        {active && method.id === 'instapay' && (
                          <div className="px-4 pb-4 pt-2 border-t border-[#F6EEDC]/10 space-y-2.5">
                            <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#130F0A] border border-[#F6EEDC]/12">
                              <div className="text-right">
                                <span className="block font-cairo text-[11px] text-[#F6EEDC]/55">
                                  عنوان إنستاباي الرسمي لجمر وخبز
                                </span>
                                <span
                                  dir="ltr"
                                  className="font-mono text-sm font-bold text-[#E3B23C]"
                                >
                                  emberbun@instapay
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={handleCopyInstapay}
                                className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#221A10] text-xs font-cairo text-[#F6EEDC] hover:text-[#E3B23C]"
                              >
                                {copiedIp ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                                    <span>تم النسخ</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5" />
                                    <span>نسخ</span>
                                  </>
                                )}
                              </button>
                            </div>
                            <input
                              type="text"
                              value={instapayRef}
                              onChange={(e) => setInstapayRef(e.target.value)}
                              placeholder="حساب إنستاباي الخاص بك أو رقم مرجع التحويل"
                              className="w-full h-10 px-3.5 rounded-lg bg-[#130F0A] border border-[#F6EEDC]/15 text-xs text-[#F6EEDC] focus:outline-none focus:border-[#E3B23C] font-cairo"
                            />
                          </div>
                        )}

                        {active && method.id === 'card_meeza' && (
                          <div className="px-4 pb-4 pt-2 border-t border-[#F6EEDC]/10 space-y-2.5">
                            <div className="flex items-center justify-between text-[11px] font-cairo text-[#F6EEDC]/60">
                              <span>النوع المكتشف:</span>
                              <span className="text-[#E3B23C] font-semibold">
                                {detectCardNetwork(cardNumber)}
                              </span>
                            </div>
                            <input
                              type="text"
                              dir="ltr"
                              maxLength={19}
                              value={cardNumber}
                              onChange={(e) => {
                                const raw = e.target.value.replace(/\D/g, '').slice(0, 16);
                                const formatted = raw.replace(/(\d{4})(?=\d)/g, '$1 ');
                                setCardNumber(formatted);
                              }}
                              placeholder="5078 0000 0000 0000"
                              className="w-full h-10 px-3.5 rounded-lg bg-[#130F0A] border border-[#F6EEDC]/15 text-sm text-[#F6EEDC] text-left focus:outline-none focus:border-[#E3B23C] font-cairo tabular-nums"
                            />
                            <div className="grid grid-cols-2 gap-2.5">
                              <input
                                type="text"
                                dir="ltr"
                                maxLength={5}
                                value={cardExpiry}
                                onChange={(e) => {
                                  const raw = e.target.value.replace(/\D/g, '').slice(0, 4);
                                  setCardExpiry(
                                    raw.length > 2 ? `${raw.slice(0, 2)}/${raw.slice(2)}` : raw
                                  );
                                }}
                                placeholder="MM/YY"
                                className="h-10 px-3 rounded-lg bg-[#130F0A] border border-[#F6EEDC]/15 text-sm text-[#F6EEDC] text-left focus:outline-none focus:border-[#E3B23C] font-cairo tabular-nums"
                              />
                              <input
                                type="password"
                                dir="ltr"
                                maxLength={4}
                                value={cardCvv}
                                onChange={(e) =>
                                  setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))
                                }
                                placeholder="CVV"
                                className="h-10 px-3 rounded-lg bg-[#130F0A] border border-[#F6EEDC]/15 text-sm text-[#F6EEDC] text-left focus:outline-none focus:border-[#E3B23C] font-cairo tabular-nums"
                              />
                            </div>
                            <input
                              type="text"
                              value={cardHolder}
                              onChange={(e) => setCardHolder(e.target.value)}
                              placeholder="الاسم المطبوع على البطاقة"
                              className="w-full h-10 px-3.5 rounded-lg bg-[#130F0A] border border-[#F6EEDC]/15 text-xs text-[#F6EEDC] focus:outline-none focus:border-[#E3B23C] font-cairo"
                            />
                          </div>
                        )}

                        {active && method.id === 'valu' && (
                          <div className="px-4 pb-4 pt-2 border-t border-[#F6EEDC]/10 space-y-2.5">
                            <div className="grid grid-cols-2 gap-2">
                              {([3, 6] as const).map((m) => (
                                <button
                                  key={m}
                                  type="button"
                                  onClick={() => setValuMonths(m)}
                                  className={`cursor-pointer p-2.5 rounded-lg border text-right transition-colors ${
                                    valuMonths === m
                                      ? 'bg-[#2A2013] border-[#E3B23C] text-[#F6EEDC]'
                                      : 'bg-[#130F0A] border-[#F6EEDC]/12 text-[#F6EEDC]/75'
                                  }`}
                                >
                                  <span className="block font-cairo text-xs font-bold">
                                    {m} أشهر (٠٪ فوائد)
                                  </span>
                                  <span className="block font-cairo text-xs text-[#E3B23C] tabular-nums mt-0.5">
                                    {formatEgp(grandTotal / m)} / شهرياً
                                  </span>
                                </button>
                              ))}
                            </div>
                            <input
                              type="tel"
                              dir="ltr"
                              value={valuPhone}
                              onChange={(e) => setValuPhone(e.target.value)}
                              placeholder="رقم الموبايل المسجل في ڤاليو: 01XXXXXXXXX"
                              className="w-full h-10 px-3.5 rounded-lg bg-[#130F0A] border border-[#F6EEDC]/15 text-sm text-[#F6EEDC] text-left focus:outline-none focus:border-[#E3B23C] font-cairo tabular-nums"
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {formError && (
                <div className="p-3.5 rounded-xl bg-red-950/50 border border-red-400/40 font-cairo text-xs text-red-200 leading-relaxed">
                  {formError}
                </div>
              )}
            </div>

            {/* Submit Bar */}
            <div className="px-6 py-5 border-t border-[#F6EEDC]/12 bg-[#120E09]">
              <button
                type="submit"
                className="cursor-pointer w-full h-12 rounded-xl bg-[#E3B23C] hover:bg-[#f0c251] text-[#17130F] font-cairo font-bold text-sm transition-colors flex items-center justify-between px-5"
              >
                <span>تأكيد الطلب الآن</span>
                <span className="tabular-nums">{formatEgp(grandTotal)}</span>
              </button>
            </div>
          </form>
        )}

        {/* STEP 3: ORDER CONFIRMED RECEIPT */}
        {step === 'confirmed' && confirmedOrder && (
          <div className="flex-1 overflow-y-auto px-6 py-8 flex flex-col">
            <div className="text-center pb-6 border-b border-[#F6EEDC]/10">
              <div className="w-14 h-14 mx-auto rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-400 flex items-center justify-center mb-3">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <p className="font-cairo text-xs font-semibold text-[#E3B23C]">
                رقم الطلب #{confirmedOrder.orderNumber}
              </p>
              <h3 className="font-ruqaa text-3xl text-[#F6EEDC] mt-1 leading-[1.3]">
                طلبك الآن على الصاج الساخن
              </h3>
              <p className="font-cairo text-xs text-[#F6EEDC]/65 mt-2">
                الوقت المتوقع للتوصيل إلى {confirmedOrder.area}: ٣٠ – ٤٠ دقيقة
              </p>
            </div>

            <div className="py-5 space-y-3 text-sm font-cairo border-b border-[#F6EEDC]/10">
              <div className="flex justify-between gap-4">
                <span className="text-[#F6EEDC]/55">العميل</span>
                <span className="text-[#F6EEDC] font-semibold">
                  {confirmedOrder.customerName}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#F6EEDC]/55">العنوان</span>
                <span className="text-[#F6EEDC] text-left">
                  {confirmedOrder.area} — {confirmedOrder.address}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#F6EEDC]/55">طريقة الدفع</span>
                <span className="text-[#E3B23C] font-semibold text-left">
                  {confirmedOrder.paymentLabel}
                </span>
              </div>
            </div>

            <div className="py-5 space-y-2.5 flex-1">
              <h4 className="font-cairo text-xs font-bold text-[#F6EEDC]/60 mb-2">
                ملخص الأصناف
              </h4>
              {confirmedOrder.items.map((it) => (
                <div
                  key={it.cartItemId}
                  className="flex items-center justify-between text-xs font-cairo"
                >
                  <span className="text-[#F6EEDC]/85">
                    {it.quantity}× {it.name} ({it.sizeLabel})
                  </span>
                  <span className="text-[#F6EEDC] tabular-nums">
                    {formatEgp(it.unitPriceEgp * it.quantity)}
                  </span>
                </div>
              ))}

              <div className="pt-3 mt-3 border-t border-[#F6EEDC]/10 flex items-center justify-between font-cairo font-bold text-base">
                <span>الإجمالي المدفوع / المستحق</span>
                <span className="text-[#E3B23C] tabular-nums">
                  {formatEgp(confirmedOrder.totalEgp)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCloseDrawer}
              className="mt-4 cursor-pointer w-full h-12 rounded-xl bg-[#E3B23C] hover:bg-[#f0c251] text-[#17130F] font-cairo font-bold text-sm transition-colors"
            >
              العودة إلى جمر وخبز
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
