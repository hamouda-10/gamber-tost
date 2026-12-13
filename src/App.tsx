import { useCallback, useEffect, useRef, useState } from 'react';
import {
  type CartItem,
  type MenuProduct,
  type ProductCategory,
  type SavedOrder,
} from './data/catalog';
import { Navbar } from './components/Navbar';
import { ScrollStory } from './components/ScrollStory';
import { ShopSection } from './components/ShopSection';
import { ProductModal } from './components/ProductModal';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import {
  FixedChatButton,
  MobileNavDrawer,
  SearchModal,
  SupportDrawer,
} from './components/Overlays';

const CART_STORAGE_KEY = 'ember_bun_cart_v1';
const ORDERS_STORAGE_KEY = 'ember_bun_orders_v1';

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [cart, setCart] = useState<CartItem[]>(() =>
    loadFromStorage<CartItem[]>(CART_STORAGE_KEY, [])
  );
  const [orders, setOrders] = useState<SavedOrder[]>(() =>
    loadFromStorage<SavedOrder[]>(ORDERS_STORAGE_KEY, [])
  );

  const [activeCategory, setActiveCategory] = useState<ProductCategory | 'all'>('all');
  const [scrolledPastStory, setScrolledPastStory] = useState(false);

  const [customizingProduct, setCustomizingProduct] = useState<MenuProduct | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const scrollToProgressRef = useRef<((targetS: number, durationSec?: number) => void) | null>(
    null
  );
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // ignore storage quota errors
    }
  }, [orders]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 2400);
  }, []);

  const addConfiguredItem = useCallback(
    (newItem: CartItem) => {
      setCart((prev) => {
        const existing = prev.find((i) => i.cartItemId === newItem.cartItemId);
        if (existing) {
          return prev.map((i) =>
            i.cartItemId === newItem.cartItemId
              ? { ...i, quantity: i.quantity + newItem.quantity }
              : i
          );
        }
        return [...prev, newItem];
      });
      showToast(`تمت إضافة «${newItem.name}» إلى السلة`);
    },
    [showToast]
  );

  const handleQuickAdd = useCallback(
    (product: MenuProduct) => {
      const defaultSize = product.sizes[0];
      addConfiguredItem({
        cartItemId: `${product.id}|${defaultSize?.id || 'std'}||`,
        productId: product.id,
        name: product.name,
        image: product.image,
        imageClassName: product.imageClassName,
        isSauceBoxSvg: product.isSauceBoxSvg,
        sizeId: defaultSize?.id || 'std',
        sizeLabel: defaultSize?.label || 'حجم قياسي',
        addonIds: [],
        addonLabels: [],
        unitPriceEgp: product.priceEgp + (defaultSize?.deltaEgp || 0),
        quantity: 1,
      });
    },
    [addConfiguredItem]
  );

  const handleUpdateQty = useCallback((cartItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.cartItemId === cartItemId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const handleRemoveItem = useCallback((cartItemId: string) => {
    setCart((prev) => prev.filter((item) => item.cartItemId !== cartItemId));
  }, []);

  const handleOrderComplete = useCallback(
    (order: SavedOrder) => {
      setOrders((prev) => [order, ...prev]);
      setCart([]);
      showToast(`تم استلام طلبك #${order.orderNumber} بنجاح`);
    },
    [showToast]
  );

  const handleJumpToShop = useCallback((category: ProductCategory | 'all' = 'all') => {
    setActiveCategory(category);
    const el = document.getElementById('shop');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleScrollTop = useCallback(() => {
    if (scrollToProgressRef.current) {
      scrollToProgressRef.current(0, 1.1);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleScrollProgressChange = useCallback((_s: number, pastStory: boolean) => {
    setScrolledPastStory(pastStory);
  }, []);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen bg-[#110E09] text-[#F6EEDC] selection:bg-[#E3B23C] selection:text-[#17130F]">
      {/* Fixed Transparent / Adaptive Navigation */}
      <Navbar
        cartCount={cartCount}
        scrolledPastStory={scrolledPastStory}
        onOpenMenu={() => setMenuOpen(true)}
        onOpenCart={() => setCartOpen(true)}
        onOpenSearch={() => setSearchOpen(true)}
        onJumpToShop={handleJumpToShop}
        onScrollTop={handleScrollTop}
      />

      {/* Three-Section Pre-Rendered Smash Burger Scroll Story */}
      <main>
        <ScrollStory
          onOrderNow={() => handleJumpToShop('all')}
          onSelectPlinthProduct={(product) => setCustomizingProduct(product)}
          onScrollProgressChange={handleScrollProgressChange}
          scrollToProgressRef={scrollToProgressRef}
        />

        {/* Complete Arabic Menu & EGP Shopping Storefront */}
        <ShopSection
          activeCategory={activeCategory}
          onCategoryChange={setActiveCategory}
          onQuickAdd={handleQuickAdd}
          onCustomize={(product) => setCustomizingProduct(product)}
          onOpenCart={() => setCartOpen(true)}
          cartCount={cartCount}
        />
      </main>

      {/* Fixed Mustard Support / Order Tracking Button */}
      <FixedChatButton
        onClick={() => setSupportOpen(true)}
        orderCount={orders.length}
      />

      {/* Subtle Toast Feedback */}
      {toastMsg && (
        <div
          dir="rtl"
          role="status"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 px-5 py-3 rounded-full bg-[#1C160E] border border-[#E3B23C]/60 text-[#F6EEDC] font-cairo text-xs font-semibold shadow-2xl flex items-center gap-3"
        >
          <span>{toastMsg}</span>
          {cartCount > 0 && (
            <button
              type="button"
              onClick={() => {
                setToastMsg(null);
                setCartOpen(true);
              }}
              className="cursor-pointer text-[#E3B23C] underline underline-offset-4 font-bold"
            >
              عرض السلة
            </button>
          )}
        </div>
      )}

      {/* Modals & Slide-Over Drawers */}
      <ProductModal
        product={customizingProduct}
        onClose={() => setCustomizingProduct(null)}
        onAddConfiguredItem={addConfiguredItem}
      />

      <CartCheckoutDrawer
        open={cartOpen}
        items={cart}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onOrderComplete={handleOrderComplete}
      />

      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectProduct={(product) => setCustomizingProduct(product)}
      />

      <MobileNavDrawer
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onJumpToStoryProgress={(s) => scrollToProgressRef.current?.(s, 1.2)}
        onJumpToShop={handleJumpToShop}
        onOpenSupport={() => setSupportOpen(true)}
      />

      <SupportDrawer
        open={supportOpen}
        orders={orders}
        onClose={() => setSupportOpen(false)}
      />
    </div>
  );
}
