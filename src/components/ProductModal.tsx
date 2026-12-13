import React, { useMemo, useState } from 'react';
import { X, Plus, Minus, Check } from 'lucide-react';
import {
  formatEgp,
  type CartItem,
  type MenuProduct,
} from '../data/catalog';
import { ProductMedia } from './ShopSection';

interface ProductModalProps {
  product: MenuProduct | null;
  onClose: () => void;
  onAddConfiguredItem: (item: CartItem) => void;
}

export const ProductModal: React.FC<ProductModalProps> = ({
  product,
  onClose,
  onAddConfiguredItem,
}) => {
  const [selectedSizeId, setSelectedSizeId] = useState<string>(
    product?.sizes[0]?.id || ''
  );
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [quantity, setQuantity] = useState<number>(1);
  const [notes, setNotes] = useState<string>('');

  // Sync defaults when product switches
  React.useEffect(() => {
    if (product) {
      setSelectedSizeId(product.sizes[0]?.id || '');
      setSelectedAddonIds([]);
      setQuantity(1);
      setNotes('');
    }
  }, [product]);

  const selectedSize = useMemo(
    () =>
      product?.sizes.find((s) => s.id === selectedSizeId) || product?.sizes[0],
    [product, selectedSizeId]
  );

  const unitPrice = useMemo(() => {
    if (!product) return 0;
    const sizeDelta = selectedSize?.deltaEgp || 0;
    const addonsSum = product.addons
      .filter((a) => selectedAddonIds.includes(a.id))
      .reduce((acc, a) => acc + a.priceEgp, 0);
    return product.priceEgp + sizeDelta + addonsSum;
  }, [product, selectedSize, selectedAddonIds]);

  if (!product) return null;

  const toggleAddon = (id: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleConfirm = () => {
    const chosenAddons = product.addons.filter((a) =>
      selectedAddonIds.includes(a.id)
    );
    const key = [
      product.id,
      selectedSize?.id || 'std',
      ...chosenAddons.map((a) => a.id).sort(),
      notes.trim(),
    ].join('|');

    onAddConfiguredItem({
      cartItemId: key,
      productId: product.id,
      name: product.name,
      image: product.image,
      imageClassName: product.imageClassName,
      isSauceBoxSvg: product.isSauceBoxSvg,
      sizeId: selectedSize?.id || 'std',
      sizeLabel: selectedSize?.label || 'حجم قياسي',
      addonIds: chosenAddons.map((a) => a.id),
      addonLabels: chosenAddons.map((a) => a.label),
      unitPriceEgp: unitPrice,
      quantity,
      notes: notes.trim() || undefined,
    });
    onClose();
  };

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label={`تخصيص ${product.name}`}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto bg-[#16110B] border border-[#F6EEDC]/15 rounded-2xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق النافذة"
          className="cursor-pointer absolute top-4 left-4 z-20 w-10 h-10 rounded-full bg-[#110E09]/85 border border-[#F6EEDC]/15 text-[#F6EEDC] hover:text-[#E3B23C] flex items-center justify-center transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* Image Column */}
          <div className="md:col-span-5 bg-[#120E09] flex flex-col justify-between">
            <ProductMedia product={product} className="md:h-full md:aspect-auto min-h-[240px]" />
          </div>

          {/* Contiguous Purchase & Customization Module */}
          <div className="md:col-span-7 p-6 sm:p-7 flex flex-col">
            <div className="flex items-center gap-2 text-xs text-[#E3B23C] font-cairo font-semibold mb-1.5">
              <span>{product.categoryLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#F6EEDC]/60 font-normal">{product.calories}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#F6EEDC]/60 font-normal">
                التحضير ~{product.prepMinutes} دقيقة
              </span>
            </div>

            <h3 className="font-ruqaa text-3xl text-[#F6EEDC] leading-[1.3]">
              {product.name}
            </h3>
            <p className="font-cairo text-sm text-[#F6EEDC]/75 mt-2 leading-relaxed">
              {product.description}
            </p>

            {/* Size / Combo Selection */}
            {product.sizes.length > 0 && (
              <div className="mt-6">
                <h4 className="font-cairo text-xs font-bold text-[#F6EEDC]/65 mb-2.5">
                  اختر الحجم أو الوجبة
                </h4>
                <div className="space-y-2">
                  {product.sizes.map((size) => {
                    const checked = size.id === selectedSize?.id;
                    return (
                      <button
                        key={size.id}
                        type="button"
                        onClick={() => setSelectedSizeId(size.id)}
                        className={`cursor-pointer w-full flex items-center justify-between px-4 py-3 rounded-xl border text-right transition-colors ${
                          checked
                            ? 'bg-[#221A10] border-[#E3B23C] text-[#F6EEDC]'
                            : 'bg-[#120E09] border-[#F6EEDC]/10 text-[#F6EEDC]/80 hover:border-[#F6EEDC]/25'
                        }`}
                      >
                        <span className="font-cairo text-sm font-semibold">
                          {size.label}
                        </span>
                        <span className="font-cairo text-xs font-bold text-[#E3B23C] tabular-nums">
                          {size.deltaEgp > 0 ? `+ ${formatEgp(size.deltaEgp)}` : 'مشـمول'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Optional Add-ons */}
            {product.addons.length > 0 && (
              <div className="mt-6">
                <h4 className="font-cairo text-xs font-bold text-[#F6EEDC]/65 mb-2.5">
                  إضافات اختيارية
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {product.addons.map((addon) => {
                    const active = selectedAddonIds.includes(addon.id);
                    return (
                      <button
                        key={addon.id}
                        type="button"
                        onClick={() => toggleAddon(addon.id)}
                        className={`cursor-pointer flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-right transition-colors ${
                          active
                            ? 'bg-[#221A10] border-[#E3B23C] text-[#F6EEDC]'
                            : 'bg-[#120E09] border-[#F6EEDC]/10 text-[#F6EEDC]/80 hover:border-[#F6EEDC]/25'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 font-cairo text-xs font-medium">
                          <span
                            className={`w-4 h-4 rounded flex items-center justify-center border ${
                              active
                                ? 'bg-[#E3B23C] border-[#E3B23C] text-[#17130F]'
                                : 'border-[#F6EEDC]/30'
                            }`}
                          >
                            {active && <Check className="w-3 h-3" strokeWidth={3} />}
                          </span>
                          <span>{addon.label}</span>
                        </span>
                        <span className="font-cairo text-xs text-[#E3B23C] tabular-nums shrink-0">
                          +{formatEgp(addon.priceEgp)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Special Kitchen Notes */}
            <div className="mt-5">
              <label
                htmlFor="kitchen-notes"
                className="block font-cairo text-xs font-bold text-[#F6EEDC]/65 mb-1.5"
              >
                ملاحظات للمطبخ (اختياري)
              </label>
              <input
                id="kitchen-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="مثال: بدون بصل، صوص جانبي..."
                className="w-full h-10 px-3.5 rounded-xl bg-[#120E09] border border-[#F6EEDC]/12 text-sm text-[#F6EEDC] placeholder:text-[#F6EEDC]/35 focus:outline-none focus:border-[#E3B23C] font-cairo"
              />
            </div>

            {/* Bottom Sticky Quantity & Add CTA */}
            <div className="mt-6 pt-5 border-t border-[#F6EEDC]/10 flex items-center gap-3">
              <div className="inline-flex items-center h-12 rounded-xl bg-[#120E09] border border-[#F6EEDC]/15 px-1.5">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="تقليل الكمية"
                  className="cursor-pointer w-9 h-9 flex items-center justify-center text-[#F6EEDC] hover:text-[#E3B23C]"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-8 text-center font-cairo font-bold text-base tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  aria-label="زيادة الكمية"
                  className="cursor-pointer w-9 h-9 flex items-center justify-center text-[#F6EEDC] hover:text-[#E3B23C]"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleConfirm}
                className="cursor-pointer flex-1 h-12 rounded-xl bg-[#E3B23C] hover:bg-[#f0c251] text-[#17130F] font-cairo font-bold text-sm transition-colors flex items-center justify-between px-5"
              >
                <span>أضف إلى السلة</span>
                <span className="tabular-nums">{formatEgp(unitPrice * quantity)}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
