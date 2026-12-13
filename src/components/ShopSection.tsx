import React, { useMemo, useState } from 'react';
import { Plus, SlidersHorizontal, Check, Search } from 'lucide-react';
import {
  MENU_PRODUCTS,
  formatEgp,
  type MenuProduct,
  type ProductCategory,
} from '../data/catalog';
import { FlameSvg } from './Navbar';

interface ShopSectionProps {
  activeCategory: ProductCategory | 'all';
  onCategoryChange: (cat: ProductCategory | 'all') => void;
  onQuickAdd: (product: MenuProduct) => void;
  onCustomize: (product: MenuProduct) => void;
  onOpenCart: () => void;
  cartCount: number;
}

type SortKey = 'popular' | 'price_asc' | 'price_desc';

const CATEGORY_TABS: Array<{ id: ProductCategory | 'all'; label: string }> = [
  { id: 'all', label: 'الكل' },
  { id: 'burgers', label: 'برجر سماش' },
  { id: 'sides', label: 'الجانبيات' },
  { id: 'drinks', label: 'المشروبات والصوصات' },
];

export function SauceBoxArtwork() {
  return (
    <div className="w-full h-full bg-[#15110B] flex items-center justify-center relative overflow-hidden">
      <div
        className="absolute inset-0 opacity-60"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(227,178,60,0.18), transparent 68%)',
        }}
      />
      <svg
        viewBox="0 0 320 220"
        className="w-[82%] h-[82%] relative z-10"
        fill="none"
        aria-hidden="true"
      >
        {/* Dark stone base */}
        <ellipse cx="160" cy="176" rx="122" ry="18" fill="#1F1911" stroke="#E3B23C" strokeOpacity="0.22" />
        {/* Left dip bowl: House smoky sauce */}
        <g transform="translate(46, 86)">
          <path d="M12 40h66l-7 34c-2 8-9 13-17 13H36c-8 0-15-5-17-13l-7-34z" fill="#241C13" stroke="#F6EEDC" strokeOpacity="0.28" strokeWidth="1.5" />
          <ellipse cx="45" cy="40" rx="33" ry="11" fill="#C9592E" />
          <ellipse cx="45" cy="39" rx="22" ry="6" fill="#DE7648" fillOpacity="0.7" />
        </g>
        {/* Center dip bowl: Warm cheddar pour */}
        <g transform="translate(115, 68)">
          <path d="M10 44h70l-8 38c-2 9-9 14-18 14H36c-9 0-16-5-18-14l-8-38z" fill="#2A2014" stroke="#E3B23C" strokeOpacity="0.55" strokeWidth="1.6" />
          <ellipse cx="45" cy="44" rx="35" ry="12" fill="#E3B23C" />
          <ellipse cx="45" cy="42" rx="23" ry="6.5" fill="#F5CD67" fillOpacity="0.8" />
          <path d="M36 53c0 10-4 14-2 20" stroke="#E3B23C" strokeWidth="4.5" strokeLinecap="round" />
        </g>
        {/* Right dip bowl: Black truffle mayo */}
        <g transform="translate(186, 86)">
          <path d="M12 40h66l-7 34c-2 8-9 13-17 13H36c-8 0-15-5-17-13l-7-34z" fill="#241C13" stroke="#F6EEDC" strokeOpacity="0.28" strokeWidth="1.5" />
          <ellipse cx="45" cy="40" rx="33" ry="11" fill="#EAE0CA" />
          <circle cx="38" cy="39" r="1.6" fill="#2C2318" />
          <circle cx="51" cy="41" r="1.4" fill="#2C2318" />
          <circle cx="44" cy="36" r="1.2" fill="#2C2318" />
          <circle cx="57" cy="38" r="1.3" fill="#2C2318" />
        </g>
      </svg>
    </div>
  );
}

export function ProductMedia({
  product,
  className = '',
}: {
  product: MenuProduct;
  className?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  if (product.isSauceBoxSvg) {
    return (
      <div className={`relative w-full aspect-[4/3] overflow-hidden bg-[#15110B] ${className}`}>
        <SauceBoxArtwork />
      </div>
    );
  }

  return (
    <div className={`relative w-full aspect-[4/3] overflow-hidden bg-[#15110B] ${className}`}>
      {!imgFailed && product.image ? (
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${
            product.imageClassName || ''
          }`}
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center bg-[#18130D] text-[#E3B23C]/70 gap-2">
          <FlameSvg className="w-7 h-9" />
          <span className="font-ruqaa text-lg text-[#F6EEDC]">{product.name}</span>
        </div>
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#18130D]/70 via-transparent to-transparent" />
    </div>
  );
}

export const ShopSection: React.FC<ShopSectionProps> = ({
  activeCategory,
  onCategoryChange,
  onQuickAdd,
  onCustomize,
  onOpenCart,
  cartCount,
}) => {
  const [sortBy, setSortBy] = useState<SortKey>('popular');
  const [query, setQuery] = useState('');
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = MENU_PRODUCTS.filter((p) => {
      const catMatch = activeCategory === 'all' || p.category === activeCategory;
      const textMatch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return catMatch && textMatch;
    });

    if (sortBy === 'price_asc') {
      return [...list].sort((a, b) => a.priceEgp - b.priceEgp);
    }
    if (sortBy === 'price_desc') {
      return [...list].sort((a, b) => b.priceEgp - a.priceEgp);
    }
    return list;
  }, [activeCategory, query, sortBy]);

  const handleQuickAddClick = (product: MenuProduct) => {
    onQuickAdd(product);
    setJustAddedId(product.id);
    window.setTimeout(() => {
      setJustAddedId((curr) => (curr === product.id ? null : curr));
    }, 1100);
  };

  return (
    <div id="shop" dir="rtl" className="relative z-10 bg-[#110E09] text-[#F6EEDC]">
      {/* Hairline transition divider */}
      <div className="max-w-[1240px] mx-auto px-6 md:px-10">
        <div className="h-px w-full bg-[#F6EEDC]/12" />
      </div>

      {/* Main Catalog Section */}
      <section className="max-w-[1240px] mx-auto px-6 md:px-10 pt-20 pb-24">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-10 border-b border-[#F6EEDC]/10">
          <div className="max-w-2xl">
            <p className="font-cairo text-sm font-semibold text-[#E3B23C] mb-3">
              مطبخ جمر وخبز · الطلب المباشر بالجنيه المصري
            </p>
            <h2 className="font-ruqaa text-4xl sm:text-5xl text-[#F6EEDC] leading-[1.3]">
              قائمة الدار الكاملة
            </h2>
            <p className="font-cairo text-base text-[#F6EEDC]/75 mt-3 leading-relaxed">
              كل شريحة تُكبس لحظة الطلب على صاج ساخن من لحم الأنجوس الطازج ١٠٠٪، مع
              التوصيل الساخن داخل القاهرة والجيزة وخيارات دفع مصرية متنوعة.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {cartCount > 0 && (
              <button
                type="button"
                onClick={onOpenCart}
                className="cursor-pointer inline-flex items-center gap-2.5 h-11 px-5 rounded-full bg-[#E3B23C] text-[#17130F] font-cairo font-bold text-sm hover:bg-[#f0c251] transition-colors whitespace-nowrap"
              >
                <span>مراجعة السلة ({cartCount})</span>
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Tabs + Search & Sort Toolbar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 py-7">
          <div
            role="tablist"
            aria-label="تصفية القائمة"
            className="inline-flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[#18130D] border border-[#F6EEDC]/10 w-fit"
          >
            {CATEGORY_TABS.map((tab) => {
              const isActive = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onCategoryChange(tab.id)}
                  className={`cursor-pointer px-4 py-2 rounded-lg font-cairo text-sm font-semibold transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#E3B23C] text-[#17130F]'
                      : 'text-[#F6EEDC]/75 hover:text-[#F6EEDC]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="w-4 h-4 text-[#F6EEDC]/45 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ابحث عن برجر أو صوص..."
                className="h-10 w-full sm:w-56 pr-10 pl-3.5 rounded-lg bg-[#18130D] border border-[#F6EEDC]/12 text-sm text-[#F6EEDC] placeholder:text-[#F6EEDC]/40 focus:outline-none focus:border-[#E3B23C] font-cairo"
              />
            </div>

            <select
              aria-label="ترتيب المنتجات"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="h-10 px-3.5 rounded-lg bg-[#18130D] border border-[#F6EEDC]/12 text-sm text-[#F6EEDC] focus:outline-none focus:border-[#E3B23C] font-cairo cursor-pointer"
            >
              <option value="popular">الترتيب: الأكثر طلباً</option>
              <option value="price_asc">السعر: من الأقل للأعلى</option>
              <option value="price_desc">السعر: من الأعلى للأقل</option>
            </select>
          </div>
        </div>

        {/* 3-Column Uniform Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="py-20 text-center border border-[#F6EEDC]/10 rounded-xl bg-[#18130D]">
            <p className="font-ruqaa text-2xl text-[#F6EEDC]">لم نجد أصنافاً مطابقة لبحثك</p>
            <p className="font-cairo text-sm text-[#F6EEDC]/60 mt-2">
              جرّب مسح كلمة البحث أو اختيار قسم آخر من القائمة.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                onCategoryChange('all');
              }}
              className="mt-5 cursor-pointer px-5 py-2.5 rounded-full border border-[#E3B23C] text-[#E3B23C] hover:bg-[#E3B23C] hover:text-[#17130F] font-cairo text-sm font-semibold transition-colors"
            >
              عرض كل القائمة
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {filteredProducts.map((product) => {
              const isJustAdded = justAddedId === product.id;
              return (
                <article
                  key={product.id}
                  className="group flex flex-col bg-[#18130D] border border-[#F6EEDC]/10 rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#E3B23C]/35"
                >
                  {/* Image Clickable to Customize */}
                  <button
                    type="button"
                    onClick={() => onCustomize(product)}
                    className="block w-full text-right cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E3B23C]"
                  >
                    <ProductMedia product={product} />
                  </button>

                  {/* Card Body */}
                  <div className="flex flex-col flex-1 p-5">
                    {/* Clean unboxed typographic metadata (no pill clutter) */}
                    <div className="flex items-center gap-2 text-xs text-[#F6EEDC]/55 font-cairo mb-2">
                      <span>{product.categoryLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{product.calories}</span>
                      {product.featuredNote && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#E3B23C] font-semibold">
                            {product.featuredNote}
                          </span>
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onCustomize(product)}
                      className="text-right cursor-pointer"
                    >
                      <h3 className="font-ruqaa text-2xl text-[#F6EEDC] group-hover:text-[#E3B23C] transition-colors leading-[1.35]">
                        {product.name}
                      </h3>
                    </button>

                    <p className="font-cairo text-sm text-[#F6EEDC]/70 mt-2 leading-relaxed line-clamp-2 flex-1">
                      {product.description}
                    </p>

                    {/* Price & Actions Baseline */}
                    <div className="mt-5 pt-4 border-t border-[#F6EEDC]/10 flex items-center justify-between gap-3">
                      <div className="font-cairo font-bold text-lg text-[#E3B23C] tabular-nums whitespace-nowrap">
                        {formatEgp(product.priceEgp)}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onCustomize(product)}
                          aria-label={`تخصيص ${product.name}`}
                          className="cursor-pointer h-10 px-3 rounded-lg border border-[#F6EEDC]/15 text-[#F6EEDC]/85 hover:border-[#E3B23C]/60 hover:text-[#E3B23C] transition-colors inline-flex items-center gap-1.5 text-xs font-cairo font-semibold whitespace-nowrap"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                          <span>تخصيص</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleQuickAddClick(product)}
                          className={`cursor-pointer h-10 px-4 rounded-lg font-cairo font-bold text-xs transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                            isJustAdded
                              ? 'bg-[#F6EEDC] text-[#17130F]'
                              : 'bg-[#E3B23C] text-[#17130F] hover:bg-[#f0c251]'
                          }`}
                        >
                          {isJustAdded ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>تمت الإضافة</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-3.5 h-3.5" />
                              <span>أضف للسلة</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Craftsmanship & Egyptian Local Payment Assurance Strip */}
      <section className="border-t border-[#F6EEDC]/10 bg-[#14100A]">
        <div className="max-w-[1240px] mx-auto px-6 md:px-10 py-16">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            <div>
              <p className="font-cairo text-xs font-semibold text-[#E3B23C] mb-2">
                ٠١ · حرفة السماش
              </p>
              <h3 className="font-ruqaa text-2xl text-[#F6EEDC] mb-2 leading-[1.35]">
                لحم أنجوس طازج كل يوم
              </h3>
              <p className="font-cairo text-sm text-[#F6EEDC]/70 leading-relaxed">
                نفرم اللحم يومياً داخل المطبخ دون تجميد، ونكبسه على صاج حديدي بدرجة حرارة
                عالية لنحصل على الحواف المقرمشة الشهيرة مع قلب طري غني بالعصارة.
              </p>
            </div>

            <div>
              <p className="font-cairo text-xs font-semibold text-[#E3B23C] mb-2">
                ٠٢ · خيارات الدفع المصرية
              </p>
              <h3 className="font-ruqaa text-2xl text-[#F6EEDC] mb-2 leading-[1.35]">
                ادفع بالطريقة التي تريحك
              </h3>
              <p className="font-cairo text-sm text-[#F6EEDC]/70 leading-relaxed">
                ندعم الجنيه المصري بالكامل عبر فودافون كاش، إنستاباي، بطاقات ميزة وفيزا
                وماستركارد، تقسيط ڤاليو للطلبات الكبيرة، والدفع نقداً أو بالفيزا عند
                الاستلام.
              </p>
            </div>

            <div>
              <p className="font-cairo text-xs font-semibold text-[#E3B23C] mb-2">
                ٠٣ · التوصيل الساخن
              </p>
              <h3 className="font-ruqaa text-2xl text-[#F6EEDC] mb-2 leading-[1.35]">
                توصيل مجاني فوق ٦٠٠ ج.م
              </h3>
              <p className="font-cairo text-sm text-[#F6EEDC]/70 leading-relaxed">
                عبوات حرارية تحفظ قرمشة البطاطس وحرارة الشيدر السائل طوال الطريق إلى
                القاهرة الجديدة، المعادي، الزمالك، الشيخ زايد، وأكتوبر خلال ٣٥ دقيقة.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#F6EEDC]/10 bg-[#110E09]">
        <div className="max-w-[1240px] mx-auto px-6 md:px-10 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div>
            <div className="font-ruqaa text-3xl text-[#F6EEDC] inline-flex items-center gap-1">
              <span>جمر</span>
              <span className="text-[#E3B23C]">و</span>
              <span>خبز</span>
            </div>
            <p className="font-cairo text-xs text-[#F6EEDC]/55 mt-2">
              الفروع: التجمع الخامس (كايرو فيستيفال) · الشيخ زايد (أركان) · المعادي (شارع ٩)
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-8 text-xs font-cairo text-[#F6EEDC]/60">
            <span>مواعيد العمل يومياً: ١٢ ظهراً — ٢ بعد منتصف الليل</span>
            <span>الخط الساخن: ١٩٦٤٢</span>
            <span>© ٢٠٢٦ جمر وخبز — جميع الحقوق محفوظة</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
