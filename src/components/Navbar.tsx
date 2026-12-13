import React from 'react';
import { ShoppingBag } from 'lucide-react';
import type { ProductCategory } from '../data/catalog';

interface NavbarProps {
  cartCount: number;
  scrolledPastStory: boolean;
  onOpenMenu: () => void;
  onOpenCart: () => void;
  onOpenSearch: () => void;
  onJumpToShop: (category?: ProductCategory | 'all') => void;
  onScrollTop: () => void;
}

export function FlameSvg({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 12 16"
      aria-hidden="true"
      className={className}
      fill="var(--mus)"
    >
      <path d="M6 0c1 3 5 5 5 9.5A5 5 0 0 1 1 9.5C1 7 3 6 3 3.5 4.5 5 4.8 6 5 7 6 5 6.5 3 6 0z" />
    </svg>
  );
}

export const Navbar: React.FC<NavbarProps> = ({
  cartCount,
  scrolledPastStory,
  onOpenMenu,
  onOpenCart,
  onOpenSearch,
  onJumpToShop,
  onScrollTop,
}) => {
  return (
    <header
      id="nav"
      dir="rtl"
      className={`fixed top-0 left-0 right-0 z-20 transition-colors duration-300 ${
        scrolledPastStory
          ? 'bg-[#110E09]/90 backdrop-blur-md border-b border-[#F6EEDC]/10'
          : 'bg-transparent'
      }`}
      style={{
        height: 'max(64px, calc(64 * var(--u)))',
        paddingInline: 'max(18px, calc(28 * var(--u)))',
      }}
    >
      <div className="relative h-full w-full flex items-center justify-between">
        {/* Right Zone (RTL start): Hamburger + small Ruq'ah wordmark */}
        <div className="flex items-center gap-[calc(26*var(--u))] shrink-0">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="فتح القائمة الجانبية"
            className="group flex flex-col justify-between cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E3B23C] focus-visible:outline-offset-4"
            style={{
              width: 'max(24px, calc(30 * var(--u)))',
              height: 'max(16px, calc(20 * var(--u)))',
            }}
          >
            <span className="block w-full h-[2px] rounded-[1px] bg-[#F6EEDC] transition-transform duration-200 group-hover:translate-x-[-2px]" />
            <span className="block w-full h-[2px] rounded-[1px] bg-[#F6EEDC] transition-opacity duration-200 group-hover:opacity-75" />
            <span className="block w-full h-[2px] rounded-[1px] bg-[#F6EEDC] transition-transform duration-200 group-hover:translate-x-[2px]" />
          </button>

          <button
            type="button"
            onClick={onScrollTop}
            className="hidden min-[821px]:inline-flex items-center cursor-pointer font-ruqaa text-[#F6EEDC] hover:text-[#E3B23C] transition-colors whitespace-nowrap shrink-0"
            style={{ fontSize: 'calc(24 * var(--u))', lineHeight: 1.15 }}
          >
            <span className="relative inline-block">
              جمر
              <FlameSvg className="absolute -top-[0.34em] left-[0.22em] w-[0.3em] h-[0.4em] pointer-events-none" />
            </span>
            <span className="mx-[0.18em] text-[#E3B23C]">و</span>
            <span>خبز</span>
          </button>
        </div>

        {/* Center Logo: Professional Ruq'ah calligraphy with two mustard flames */}
        <button
          type="button"
          onClick={onScrollTop}
          aria-label="العودة إلى بداية جمر وخبز"
          className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 cursor-pointer font-ruqaa text-[#F6EEDC] whitespace-nowrap shrink-0 select-none focus-visible:outline-2 focus-visible:outline-[#E3B23C] focus-visible:outline-offset-4"
          style={{
            top: '50%',
            fontSize: 'clamp(22px, calc(40 * var(--u)), 44px)',
            lineHeight: 1.05,
          }}
        >
          <span className="relative inline-block">
            جمر
            <FlameSvg className="absolute -top-[0.32em] right-[0.38em] w-[0.28em] h-[0.38em] pointer-events-none" />
          </span>
          <span className="relative inline-block mx-[0.16em] text-[#E3B23C]">
            و
            <FlameSvg className="absolute -top-[0.36em] left-[0.06em] w-[0.26em] h-[0.36em] pointer-events-none" />
          </span>
          <span>خبز</span>
        </button>

        {/* Left Zone (RTL end): Category links + Order Pill + Search + Cart */}
        <div className="flex items-center gap-[calc(22*var(--u))] max-[820px]:gap-2.5 shrink-0">
          <nav
            aria-label="أقسام القائمة"
            className="hidden min-[821px]:flex items-center gap-[calc(30*var(--u))]"
          >
            <button
              type="button"
              onClick={() => onJumpToShop('burgers')}
              className="cursor-pointer font-cairo font-semibold text-[#F6EEDC]/90 hover:text-[#E3B23C] transition-colors whitespace-nowrap shrink-0"
              style={{ fontSize: 'calc(14.5 * var(--u))' }}
            >
              البرجر
            </button>
            <button
              type="button"
              onClick={() => onJumpToShop('sides')}
              className="cursor-pointer font-cairo font-semibold text-[#F6EEDC]/90 hover:text-[#E3B23C] transition-colors whitespace-nowrap shrink-0"
              style={{ fontSize: 'calc(14.5 * var(--u))' }}
            >
              الجانبيات
            </button>
            <button
              type="button"
              onClick={() => onJumpToShop('drinks')}
              className="cursor-pointer font-cairo font-semibold text-[#F6EEDC]/90 hover:text-[#E3B23C] transition-colors whitespace-nowrap shrink-0"
              style={{ fontSize: 'calc(14.5 * var(--u))' }}
            >
              المشروبات
            </button>
          </nav>

          {/* Outlined Mustard Order Pill */}
          <button
            type="button"
            onClick={() => onJumpToShop('all')}
            className="cursor-pointer rounded-full border-[1.5px] border-[#E3B23C] text-[#E3B23C] hover:bg-[#E3B23C] hover:text-[#17130F] font-cairo font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center justify-center"
            style={{
              height: 'max(32px, calc(40 * var(--u)))',
              paddingInline: 'max(12px, calc(20 * var(--u)))',
              fontSize: 'max(11px, calc(13.5 * var(--u)))',
            }}
          >
            اطلب الآن
          </button>

          {/* Search Icon (desktop) */}
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="البحث في القائمة"
            className="hidden min-[821px]:inline-flex items-center justify-center cursor-pointer text-[#F6EEDC] hover:text-[#E3B23C] transition-colors shrink-0"
            style={{
              width: 'calc(28 * var(--u))',
              height: 'calc(28 * var(--u))',
            }}
          >
            <svg viewBox="0 0 26 26" className="w-full h-full" fill="none">
              <circle cx="10.5" cy="10.5" r="7" stroke="currentColor" strokeWidth="1.8" />
              <line
                x1="16"
                y1="16"
                x2="22"
                y2="22"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </button>

          {/* Shopping Bag with live count */}
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`سلة الطلبات (${cartCount})`}
            className="relative inline-flex items-center justify-center cursor-pointer text-[#F6EEDC] hover:text-[#E3B23C] transition-colors shrink-0"
            style={{
              width: 'max(34px, calc(34 * var(--u)))',
              height: 'max(34px, calc(34 * var(--u)))',
            }}
          >
            <ShoppingBag className="w-[21px] h-[21px]" strokeWidth={1.75} />
            {cartCount > 0 && (
              <span className="absolute -top-0.5 -left-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E3B23C] text-[#17130F] font-cairo font-bold text-[11px] leading-[18px] text-center tabular-nums">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
