import React, { useMemo, useState } from 'react';
import { X, Search, Clock, MapPin, Phone, PackageCheck, ArrowLeft } from 'lucide-react';
import {
  MENU_PRODUCTS,
  formatEgp,
  type MenuProduct,
  type ProductCategory,
  type SavedOrder,
} from '../data/catalog';
import { SauceBoxArtwork } from './ShopSection';

/* ─── Fixed Chat Button (#chat) matching exact spec ─── */
export const FixedChatButton: React.FC<{
  onClick: () => void;
  orderCount: number;
}> = ({ onClick, orderCount }) => {
  return (
    <button
      id="chat"
      type="button"
      onClick={onClick}
      aria-label="خدمة العملاء ومتابعة الطلبات"
      className="fixed z-[21] rounded-full bg-[#E3B23C] hover:bg-[#f0c251] text-[#17130F] shadow-xl shadow-black/50 flex items-center justify-center cursor-pointer transition-transform duration-200 hover:scale-105 focus-visible:outline-2 focus-visible:outline-[#F6EEDC] focus-visible:outline-offset-4
      max-[820px]:w-[52px] max-[820px]:h-[52px] max-[820px]:right-[16px] max-[820px]:bottom-[16px]
      min-[821px]:w-[calc(72*var(--u))] min-[821px]:h-[calc(72*var(--u))] min-[821px]:right-[calc(26*var(--u))] min-[821px]:bottom-[max(18px,calc(50vh-392*var(--u)))]"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="w-[44%] h-[44%]"
        aria-hidden="true"
      >
        <path
          d="M4 5.5h16v10.5H10l-4.5 3.5V16H4z"
          stroke="#17130F"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
      </svg>
      {orderCount > 0 && (
        <span className="absolute -top-1 -left-1 min-w-[20px] h-[20px] px-1 rounded-full bg-[#110E09] border border-[#E3B23C] text-[#E3B23C] font-cairo font-bold text-[11px] leading-[18px] text-center tabular-nums">
          {orderCount}
        </span>
      )}
    </button>
  );
};

/* ─── Support & Order Tracking Drawer ─── */
export const SupportDrawer: React.FC<{
  open: boolean;
  orders: SavedOrder[];
  onClose: () => void;
}> = ({ open, orders, onClose }) => {
  const [tab, setTab] = useState<'orders' | 'info'>(orders.length > 0 ? 'orders' : 'info');

  React.useEffect(() => {
    if (open && orders.length > 0) setTab('orders');
  }, [open, orders.length]);

  if (!open) return null;

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label="خدمة عملاء جمر وخبز ومتابعة الطلبات"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:justify-start p-4 sm:p-6 bg-black/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[85vh] bg-[#16110B] border border-[#F6EEDC]/15 rounded-2xl overflow-hidden flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#F6EEDC]/10 flex items-center justify-between">
          <div>
            <h2 className="font-ruqaa text-2xl text-[#F6EEDC] leading-snug">
              خدمة جمر وخبز
            </h2>
            <p className="font-cairo text-xs text-[#F6EEDC]/55">
              متابعة طلباتك · الفروع ومواعيد التوصيل
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="cursor-pointer w-9 h-9 rounded-full bg-[#201911] text-[#F6EEDC] hover:text-[#E3B23C] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 pt-4 flex gap-2">
          <button
            type="button"
            onClick={() => setTab('orders')}
            className={`cursor-pointer flex-1 py-2 rounded-lg font-cairo text-xs font-bold transition-colors ${
              tab === 'orders'
                ? 'bg-[#E3B23C] text-[#17130F]'
                : 'bg-[#1D160F] text-[#F6EEDC]/75 hover:text-[#F6EEDC]'
            }`}
          >
            طلباتي ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('info')}
            className={`cursor-pointer flex-1 py-2 rounded-lg font-cairo text-xs font-bold transition-colors ${
              tab === 'info'
                ? 'bg-[#E3B23C] text-[#17130F]'
                : 'bg-[#1D160F] text-[#F6EEDC]/75 hover:text-[#F6EEDC]'
            }`}
          >
            الفروع والتوصيل
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {tab === 'orders' ? (
            orders.length === 0 ? (
              <div className="py-10 text-center">
                <PackageCheck className="w-10 h-10 text-[#E3B23C]/70 mx-auto mb-3" />
                <p className="font-ruqaa text-xl text-[#F6EEDC]">لا توجد طلبات مسجّلة بعد</p>
                <p className="font-cairo text-xs text-[#F6EEDC]/60 mt-1.5">
                  فور إتمام أول طلب من القائمة ستظهر فاتورتك وحالة التحضير هنا مباشرة.
                </p>
              </div>
            ) : (
              orders.map((order) => (
                <div
                  key={order.orderNumber}
                  className="p-4 rounded-xl bg-[#1D160F] border border-[#F6EEDC]/10 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-cairo text-xs font-bold text-[#E3B23C]">
                      طلب #{order.orderNumber}
                    </span>
                    <span className="font-cairo text-[11px] text-[#F6EEDC]/55">
                      {order.createdAt}
                    </span>
                  </div>
                  <p className="font-cairo text-xs text-emerald-400 font-semibold">
                    قيد التحضير على الصاج — التوصيل خلال ٣٠ إلى ٤٠ دقيقة
                  </p>
                  <p className="font-cairo text-xs text-[#F6EEDC]/75">
                    {order.area} · {order.paymentLabel}
                  </p>
                  <div className="pt-2 border-t border-[#F6EEDC]/10 flex items-center justify-between font-cairo text-xs">
                    <span className="text-[#F6EEDC]/65">
                      {order.items.reduce((s, i) => s + i.quantity, 0)} أصناف
                    </span>
                    <span className="font-bold text-[#E3B23C] tabular-nums">
                      {formatEgp(order.totalEgp)}
                    </span>
                  </div>
                </div>
              ))
            )
          ) : (
            <div className="space-y-4 font-cairo text-sm">
              <div className="p-4 rounded-xl bg-[#1D160F] border border-[#F6EEDC]/10 space-y-3">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#E3B23C] mt-0.5 shrink-0" />
                  <div>
                    <p className="font-bold text-[#F6EEDC] text-xs">فروع القاهرة والجيزة</p>
                    <p className="text-xs text-[#F6EEDC]/70 mt-1 leading-relaxed">
                      التجمع الخامس (كايرو فيستيفال) · الشيخ زايد (أركان بلازا) · المعادي
                      (شارع ٩).
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-[#E3B23C] mt-0.5 shrink-0" />
                  <div>
                    <p className="font-bold text-[#F6EEDC] text-xs">مواعيد العمل والتوصيل</p>
                    <p className="text-xs text-[#F6EEDC]/70 mt-1">
                      يومياً من ١٢:٠٠ ظهراً حتى ٢:٠٠ بعد منتصف الليل. التوصيل مجاني للطلبات فوق
                      ٦٠٠ ج.م.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Phone className="w-4 h-4 text-[#E3B23C] mt-0.5 shrink-0" />
                  <div>
                    <p className="font-bold text-[#F6EEDC] text-xs">الخط الساخن وواتساب</p>
                    <p className="text-xs text-[#F6EEDC]/70 mt-1 tabular-nums">
                      ١٩٦٤٢ · كود خصم الطلب الأول: EMBER15
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#1D160F] border border-[#F6EEDC]/10">
                <p className="font-bold text-[#E3B23C] text-xs mb-1.5">
                  هل جميع اللحوم حلال وطازجة؟
                </p>
                <p className="text-xs text-[#F6EEDC]/75 leading-relaxed">
                  نعم، نستخدم لحم بقري أنجوس حلال ١٠٠٪ مذبوح محلياً ومفروم طازج يومياً، مع
                  بيكون بقري مدخّن حلال بالكامل.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ─── Search Modal ─── */
export const SearchModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onSelectProduct: (product: MenuProduct) => void;
}> = ({ open, onClose, onSelectProduct }) => {
  const [term, setTerm] = useState('');

  const results = useMemo(() => {
    const q = term.trim().toLowerCase();
    if (!q) return MENU_PRODUCTS.slice(0, 6);
    return MENU_PRODUCTS.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q)
    );
  }, [term]);

  if (!open) return null;

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label="البحث في قائمة جمر وخبز"
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-[#16110B] border border-[#F6EEDC]/15 rounded-2xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-5 py-4 border-b border-[#F6EEDC]/10">
          <Search className="w-5 h-5 text-[#E3B23C] shrink-0" />
          <input
            type="search"
            autoFocus
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="ابحث عن سماش برجر، ترافل، بطاطس، ميلك شيك..."
            className="flex-1 bg-transparent text-[#F6EEDC] placeholder:text-[#F6EEDC]/40 focus:outline-none font-cairo text-sm"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق البحث"
            className="cursor-pointer w-8 h-8 rounded-full bg-[#201911] text-[#F6EEDC] hover:text-[#E3B23C] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-1.5">
          {results.length === 0 ? (
            <p className="py-10 text-center font-cairo text-sm text-[#F6EEDC]/60">
              لا توجد نتائج مطابقة لـ «{term}»
            </p>
          ) : (
            results.map((product) => (
              <button
                key={product.id}
                type="button"
                onClick={() => {
                  onSelectProduct(product);
                  onClose();
                }}
                className="cursor-pointer w-full flex items-center gap-3.5 p-2.5 rounded-xl hover:bg-[#221A10] transition-colors text-right"
              >
                <div className="w-14 h-12 rounded-lg overflow-hidden bg-[#1D160E] shrink-0">
                  {product.isSauceBoxSvg ? (
                    <SauceBoxArtwork />
                  ) : product.image ? (
                    <img
                      src={product.image}
                      alt={product.name}
                      referrerPolicy="no-referrer"
                      className={`w-full h-full object-cover ${product.imageClassName || ''}`}
                    />
                  ) : null}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-ruqaa text-lg text-[#F6EEDC] truncate">
                    {product.name}
                  </p>
                  <p className="font-cairo text-xs text-[#F6EEDC]/55 truncate">
                    {product.subtitle}
                  </p>
                </div>
                <span className="font-cairo font-bold text-sm text-[#E3B23C] tabular-nums shrink-0">
                  {formatEgp(product.priceEgp)}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

/* ─── Navigation Slide-Out Drawer (Hamburger) ─── */
export const MobileNavDrawer: React.FC<{
  open: boolean;
  onClose: () => void;
  onJumpToStoryProgress: (s: number) => void;
  onJumpToShop: (cat: ProductCategory | 'all') => void;
  onOpenSupport: () => void;
}> = ({ open, onClose, onJumpToStoryProgress, onJumpToShop, onOpenSupport }) => {
  if (!open) return null;

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label="قائمة التنقل"
      className="fixed inset-0 z-50 flex justify-start bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <aside
        className="w-full max-w-xs h-full bg-[#15110B] border-l border-[#F6EEDC]/12 flex flex-col p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-5 border-b border-[#F6EEDC]/10">
          <span className="font-ruqaa text-3xl text-[#F6EEDC]">
            جمر <span className="text-[#E3B23C]">و</span> خبز
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق القائمة"
            className="cursor-pointer w-9 h-9 rounded-full bg-[#1F1810] text-[#F6EEDC] hover:text-[#E3B23C] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="py-6 space-y-6 flex-1 overflow-y-auto">
          <div>
            <p className="font-cairo text-xs font-bold text-[#E3B23C] mb-3">
              فصول القصة التفاعلية
            </p>
            <div className="space-y-1.5">
              {[
                { label: 'الفصل الأول — البداية والسقوط', s: 0 },
                { label: 'الفصل الثاني — الصوص والطبقات', s: 0.42 },
                { label: 'الفصل الثالث — صبّة الشيدر والقائمة', s: 0.92 },
              ].map((ch) => (
                <button
                  key={ch.label}
                  type="button"
                  onClick={() => {
                    onClose();
                    onJumpToStoryProgress(ch.s);
                  }}
                  className="cursor-pointer w-full flex items-center justify-between py-2.5 px-3 rounded-lg hover:bg-[#201910] font-cairo text-sm text-[#F6EEDC]/85 hover:text-[#E3B23C] transition-colors"
                >
                  <span>{ch.label}</span>
                  <ArrowLeft className="w-4 h-4 opacity-60" />
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[#F6EEDC]/10">
            <p className="font-cairo text-xs font-bold text-[#E3B23C] mb-3">
              التسوّق والطلب المباشر
            </p>
            <div className="space-y-1.5">
              {[
                { label: 'جميع الأصناف', cat: 'all' as const },
                { label: 'برجر السماش', cat: 'burgers' as const },
                { label: 'البطاطس والجانبيات', cat: 'sides' as const },
                { label: 'المشروبات والصوصات', cat: 'drinks' as const },
              ].map((item) => (
                <button
                  key={item.cat}
                  type="button"
                  onClick={() => {
                    onClose();
                    onJumpToShop(item.cat);
                  }}
                  className="cursor-pointer w-full flex items-center justify-between py-2.5 px-3 rounded-lg hover:bg-[#201910] font-ruqaa text-xl text-[#F6EEDC] hover:text-[#E3B23C] transition-colors"
                >
                  <span>{item.label}</span>
                  <ArrowLeft className="w-4 h-4 opacity-60" />
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenSupport();
          }}
          className="cursor-pointer w-full py-3 rounded-xl border border-[#E3B23C]/50 text-[#E3B23C] hover:bg-[#E3B23C] hover:text-[#17130F] font-cairo text-sm font-bold transition-colors"
        >
          متابعة الطلبات والفروع
        </button>
      </aside>
    </div>
  );
};
