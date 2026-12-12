import { useState, useEffect, useRef } from 'react';
import { X, ChevronLeft, ChevronRight, ShoppingBag } from 'lucide-react';

const renderFormattedDescription = (raw: string) => {
  const normalized = (raw || "")
    .replace(/\*\*/g, "")
    .replace(/\r\n/g, "\n")
    .replace(/\s+(?=(?:XS|S|M|L|XL|XXL)\s*:\s*(?:Lingkar|LD))/gi, "\n")
    .replace(/(cm)\s+(?=(?:XS|S|M|L|XL|XXL)\s*:)/gi, "$1\n");

  const lines = normalized
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && l !== "-" && l !== "•" && l !== "*" && l !== ":");

  type Block =
    | { type: "paragraph"; text: string }
    | { type: "spec"; label: string; text: string }
    | { type: "bullet"; text: string };

  const blocks: Block[] = [];
  const sizes: { size: string; detail: string }[] = [];

  for (const line of lines) {
    if (/^(?:[-•*]\s*)?(?:detail\s+ukuran|size\s+chart|panduan\s+ukuran|ukuran)\s*:?$/i.test(line)) {
      continue;
    }

    const sizeMatch = line.match(
      /^(?:[-•*]\s*)?(?:size\s+|ukuran\s+)?(XS|S|M|L|XL|XXL)\s*(?::|-|\(|\|)\s*(.+)$/i
    );
    if (sizeMatch) {
      sizes.push({
        size: sizeMatch[1].toUpperCase(),
        detail: sizeMatch[2].replace(/\)$/, "").trim(),
      });
      continue;
    }

    const lengthMatch = line.match(
      /^(?:[-•*]\s*)?(?:panjang(?:\s+baju)?|p)\s*:?\s*(±?\s*\d+\s*cm.*)$/i
    );
    if (lengthMatch && sizes.length > 0) {
      const lenVal = lengthMatch[1].trim();
      for (const s of sizes) {
        if (!/panjang|\bp\b/i.test(s.detail)) {
          s.detail = `${s.detail} | Panjang ${lenVal}`;
        }
      }
      continue;
    }

    const specMatch = line.match(/^[-•*]\s*([^:]{2,28})\s*:\s*(.+)$/);
    if (specMatch) {
      blocks.push({
        type: "spec",
        label: specMatch[1].trim(),
        text: specMatch[2].trim(),
      });
      continue;
    }

    const bulletMatch = line.match(/^[-•*]\s*(.+)$/);
    if (bulletMatch) {
      blocks.push({
        type: "bullet",
        text: bulletMatch[1].trim(),
      });
      continue;
    }

    blocks.push({ type: "paragraph", text: line });
  }

  return (
    <span className="block space-y-2.5 leading-relaxed">
      {blocks.map((b, idx) => {
        if (b.type === "spec") {
          return (
            <span key={idx} className="flex items-start gap-2">
              <span className="mt-2 w-1 h-1 rounded-full bg-zinc-400 shrink-0" />
              <span>
                <strong className="font-semibold text-zinc-900">{b.label}:</strong> {b.text}
              </span>
            </span>
          );
        }
        if (b.type === "bullet") {
          return (
            <span key={idx} className="flex items-start gap-2">
              <span className="mt-2 w-1 h-1 rounded-full bg-zinc-400 shrink-0" />
              <span>{b.text}</span>
            </span>
          );
        }
        return (
          <span key={idx} className="block whitespace-pre-line">
            {b.text}
          </span>
        );
      })}
      {sizes.length > 0 && (
        <span className="block rounded-xl bg-zinc-50 border border-zinc-200/80 p-3 space-y-1.5 mt-2">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            Detail Ukuran
          </span>
          {sizes.map((s, idx) => (
            <span key={idx} className="flex items-baseline gap-2 text-xs">
              <span className="inline-block min-w-[2.25rem] font-bold text-zinc-900">{s.size}</span>
              <span className="text-zinc-600">{s.detail}</span>
            </span>
          ))}
        </span>
      )}
    </span>
  );
};

export type SizeKey = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';
export const SIZES: SizeKey[] = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
export type ColorStockMap = Record<string, StockMap>;
export type ProductStock = StockMap | ColorStockMap;

export const DEFAULT_FLAT_STOCK: StockMap = {
  XS: -1,
  S: 5,
  M: 10,
  L: 10,
  XL: 5,
  XXL: -1,
};

export const isSizeVisible = (stock: Partial<Record<SizeKey, number>> | undefined, sz: SizeKey): boolean => {
  const val = stock?.[sz];
  if (val === undefined || val === null) return sz !== 'XS' && sz !== 'XXL';
  return val >= 0;
};

export const isPerColorStock = (stock: any): stock is ColorStockMap => {
  if (!stock || typeof stock !== 'object') return false;
  return !SIZES.some((sz) => typeof stock[sz] === 'number');
};

export const isColorManualSoldOut = (product: any, color?: string): boolean => {
  if (!color) return false;
  const nss = product?.no_size_stock;
  if (!nss || typeof nss !== "object") return false;
  const map = (nss as any)._sold_out_colors;
  if (!map || typeof map !== "object") return false;
  if (map[color] === true) return true;
  const clean = color.trim().toLowerCase();
  const found = Object.entries(map).find(([k]) => k.trim().toLowerCase() === clean);
  return found?.[1] === true;
};

export const getStockForColor = (stock: any, color?: string): StockMap => {
  if (!stock || typeof stock !== 'object') {
    return { XS: -1, S: 0, M: 0, L: 0, XL: 0, XXL: -1 };
  }
  if (isPerColorStock(stock)) {
    const target =
      color && stock[color]
        ? stock[color]
        : color
        ? Object.entries(stock).find(([k]) => k.trim().toLowerCase() === color.trim().toLowerCase())?.[1]
        : undefined;
    if (target && typeof target === 'object') {
      return {
        XS: typeof target.XS === 'number' ? target.XS : -1,
        S: typeof target.S === 'number' ? target.S : 0,
        M: typeof target.M === 'number' ? target.M : 0,
        L: typeof target.L === 'number' ? target.L : 0,
        XL: typeof target.XL === 'number' ? target.XL : 0,
        XXL: typeof target.XXL === 'number' ? target.XXL : -1,
      };
    }
    return { XS: -1, S: 0, M: 0, L: 0, XL: 0, XXL: -1 };
  }
  return {
    XS: typeof stock.XS === 'number' ? stock.XS : -1,
    S: typeof stock.S === 'number' ? stock.S : 0,
    M: typeof stock.M === 'number' ? stock.M : 0,
    L: typeof stock.L === 'number' ? stock.L : 0,
    XL: typeof stock.XL === 'number' ? stock.XL : 0,
    XXL: typeof stock.XXL === 'number' ? stock.XXL : -1,
  };
};
export type StockMap = Record<SizeKey, number>;

export const isNoSizeProduct = (p: any): boolean =>
  Boolean(p?.no_size_stock && typeof p.no_size_stock === 'object' && p.no_size_stock._enabled === true);

export const isManualSoldOut = (p: any): boolean =>
  Boolean(p?.no_size_stock && typeof p.no_size_stock === 'object' && p.no_size_stock._sold_out === true);

export const getNoSizeStockCount = (p: any, color?: string): number => {
  if (!isNoSizeProduct(p)) return 0;
  const map = p.no_size_stock || {};
  const cols = Array.isArray(p.colors) ? p.colors.filter(Boolean) : [];
  if (cols.length > 0) {
    if (color) {
      if (typeof map[color] === 'number') return Math.max(0, map[color]);
      const found = Object.entries(map).find(
        ([k]) => k !== '_enabled' && k !== 'default' && k !== '_sold_out' && k.trim().toLowerCase() === color.trim().toLowerCase()
      );
      return found ? Math.max(0, Number(found[1]) || 0) : 0;
    }
    return cols.reduce((sum: number, c: string) => {
      const found = Object.entries(map).find(
        ([k]) => k !== '_enabled' && k !== 'default' && k !== '_sold_out' && k.trim().toLowerCase() === c.trim().toLowerCase()
      );
      return sum + (found ? Math.max(0, Number(found[1]) || 0) : 0);
    }, 0);
  }
  return Math.max(0, Number(map.default) || 0);
};

export interface Product {
  id: string;
  name: string;
  category: string;
  categoryLabel: string;
  price: number;
  originalPrice?: number;
  tag?: string;
  image: string;
  images?: string[];
  description: string;
  stock: any;
  no_size_stock?: Record<string, any>;
  colors?: string[];
}

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, size: SizeKey, color?: string, quantity?: number) => void;
  onBuyNow?: (product: Product, size: SizeKey, color?: string, quantity?: number) => void;
  formatRupiah: (amount: number) => string;
}

const COLOR_HEX: Record<string, string> = {
  hitam: '#18181b', black: '#18181b', putih: '#f4f4f5', white: '#f4f4f5',
  navy: '#1e3a5f', biru: '#2563eb', blue: '#2563eb', abu: '#71717a',
  grey: '#71717a', gray: '#71717a', cream: '#e7dcc8', krem: '#e7dcc8',
  beige: '#d6c6a8', olive: '#556b2f', hijau: '#16a34a', green: '#16a34a',
  maroon: '#7f1d1d', merah: '#dc2626', red: '#dc2626', coklat: '#78350f',
  brown: '#78350f', khaki: '#c3b091', pink: '#ec4899', kuning: '#eab308',
};

export function getColorHex(name: string): string | null {
  const k = name.trim().toLowerCase();
  for (const key of Object.keys(COLOR_HEX)) {
    if (k.includes(key)) return COLOR_HEX[key];
  }
  return null;
}

export function ProductDetailModal({ product, onClose, onAddToCart, onBuyNow, formatRupiah }: ProductDetailModalProps) {
  const actionSectionRef = useRef<HTMLDivElement>(null);
  const [showOrderScrollHint, setShowOrderScrollHint] = useState(true);
  const [quantity, setQuantity] = useState<number>(1);

  useEffect(() => {
    const el = actionSectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setShowOrderScrollHint(!entry.isIntersecting),
      { threshold: 0.9 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [product?.id]);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState<SizeKey>('M');
  const [selectedColor, setSelectedColor] = useState<string>('');
  useEffect(() => {
    if (!product) return;
    setActiveImgIdx(0);
    setSelectedColor('');
    const baseStock = getStockForColor(product.stock);
    const vis = SIZES.filter((s) => isSizeVisible(baseStock, s));
    setSelectedSize(vis.find((s) => (baseStock[s] ?? 0) > 0) || vis[0] || 'M');
    setQuantity(1);
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const cStock = getStockForColor(product.stock, selectedColor);
    const vis = SIZES.filter((s) => isSizeVisible(cStock, s));
    if (vis.length > 0 && !vis.includes(selectedSize)) {
      setSelectedSize(vis.find((s) => (cStock[s] ?? 0) > 0) || vis[0]);
    }
  }, [product, selectedColor]);

  useEffect(() => {
    if (!product) return;
    if (isNoSizeProduct(product)) {
      const maxS = getNoSizeStockCount(product, selectedColor || (product.colors || [])[0] || '');
      setQuantity((q) => (maxS > 0 ? Math.min(Math.max(1, q), maxS) : 1));
      return;
    }
    const cStock = getStockForColor(product.stock, selectedColor);
    const maxS = cStock[selectedSize] ?? 0;
    setQuantity((q) => (maxS > 0 ? Math.min(Math.max(1, q), maxS) : 1));
  }, [product, selectedColor, selectedSize]);

  if (!product) return null;
  const noSize = isNoSizeProduct(product);
  const images = product.images?.length ? product.images : product.image ? [product.image] : [];
  const origPrice = product.originalPrice ?? (product as any).original_price;
  const productColors = (product.colors || []).filter(Boolean);
  const needsColorChoice = productColors.length > 0 && !selectedColor;
  const currentColorStock = getStockForColor(product.stock, selectedColor);
  const activeStock = (needsColorChoice || isColorManualSoldOut(product, selectedColor))
    ? 0
    : noSize
    ? getNoSizeStockCount(product, selectedColor)
    : (currentColorStock[selectedSize] ?? 0);
  const visibleSizes = noSize ? [] : SIZES.filter((s) => isSizeVisible(currentColorStock, s));
  const manualSoldOut = isManualSoldOut(product);
  const colorManualSoldOut = isColorManualSoldOut(product, selectedColor);
  const isTotalOut = manualSoldOut || colorManualSoldOut || (noSize
    ? productColors.length > 0 && !selectedColor
      ? productColors.every((c) => isColorManualSoldOut(product, c) || getNoSizeStockCount(product, c) <= 0)
      : activeStock <= 0
    : productColors.length > 0 && !selectedColor
    ? productColors.every((c) => {
        if (isColorManualSoldOut(product, c)) return true;
        const cs = getStockForColor(product.stock, c);
        const vs = SIZES.filter((s) => isSizeVisible(cs, s));
        return vs.length === 0 || vs.every((s) => (cs[s] ?? 0) <= 0);
      })
    : visibleSizes.length === 0 || visibleSizes.every((s) => (currentColorStock[s] ?? 0) <= 0));
  const safeQty = activeStock > 0 ? Math.min(Math.max(1, quantity), activeStock) : 1;
  const colors = product.colors || [];


  const colorImagesMap: Record<string, string> = (product as any).colorImages || (product as any).color_images || {};

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm p-3 sm:p-5" onClick={onClose}>
      <div className="relative w-full max-w-3xl" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={onClose} aria-label="Tutup" className="absolute top-3.5 right-3.5 z-40 w-9 h-9 rounded-full bg-white/95 backdrop-blur-sm border border-zinc-200 text-zinc-700 hover:text-zinc-950 hover:border-zinc-400 flex items-center justify-center transition cursor-pointer shadow-sm">
          <X className="w-4 h-4" />
        </button>
        <div className="w-full max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-zinc-200 text-zinc-950 shadow-2xl grid grid-cols-1 md:grid-cols-2">

        <div className="bg-zinc-50 p-4 sm:p-5 flex flex-col justify-between border-b md:border-b-0 md:border-r border-zinc-200">
          <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-zinc-100 border border-zinc-200">
            {images.length > 0 ? (
              <img src={images[activeImgIdx] || images[0]} alt={product.name} className="w-full h-full object-contain" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs text-zinc-400">Tidak ada foto</div>
            )}
            {images.length > 1 && (
              <>
                <button type="button" onClick={() => setActiveImgIdx((p) => (p === 0 ? images.length - 1 : p - 1))} className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 border border-zinc-200 text-zinc-900 flex items-center justify-center hover:bg-white shadow-xs cursor-pointer"><ChevronLeft className="w-4 h-4" /></button>
                <button type="button" onClick={() => setActiveImgIdx((p) => (p === images.length - 1 ? 0 : p + 1))} className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 border border-zinc-200 text-zinc-900 flex items-center justify-center hover:bg-white shadow-xs cursor-pointer"><ChevronRight className="w-4 h-4" /></button>
              </>
            )}
          </div>
          {images.length > 1 && (
            <div className="flex gap-2.5 mt-3 overflow-x-auto pb-1">
              {images.map((img, idx) => {
                const targetUrl = (images[idx] || '').trim();
                const thumbColor =
                  Object.entries(colorImagesMap).find(
                    ([, u]) => (u || '').trim() === targetUrl
                  )?.[0] || '';
                const isSelected = activeImgIdx === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setActiveImgIdx(idx);
                      setSelectedColor(thumbColor || '');
                    }}
                    className="flex flex-col items-center gap-1 shrink-0 group"
                  >
                    <div
                      className={`h-16 w-16 rounded-xl overflow-hidden border-2 transition-all ${
                        isSelected
                          ? 'border-zinc-900 shadow-sm'
                          : 'border-transparent opacity-70 group-hover:opacity-100'
                      }`}
                    >
                      <img
                        src={img}
                        alt={thumbColor || `Foto ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    {thumbColor && (
                      <span
                        className={`text-[11px] leading-tight max-w-[68px] truncate ${
                          isSelected
                            ? 'font-semibold text-zinc-900'
                            : 'font-medium text-zinc-500'
                        }`}
                      >
                        {thumbColor}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
          
        </div>

        <div className="p-5 sm:p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-block text-[11px] font-medium uppercase tracking-wider text-zinc-600 bg-zinc-100 border border-zinc-200 px-2.5 py-0.5 rounded-full">{product.category}</span>
                {isTotalOut && (
                  <span className="inline-block text-[10px] font-bold uppercase tracking-[0.18em] text-white bg-zinc-950 px-2.5 py-0.5 rounded-full">SOLD OUT</span>
                )}
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-zinc-950 mt-2 leading-snug">{product.name}</h2>
              <div className="flex items-baseline gap-2.5 mt-1.5">
                <span className="font-display text-xl font-bold text-zinc-950">{formatRupiah(product.price)}</span>
                {origPrice && origPrice > product.price && <span className="text-sm text-zinc-600 font-medium line-through">{formatRupiah(origPrice)}</span>}
              </div>
            </div>
            {product.description && <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed border-t border-zinc-100 pt-3">{renderFormattedDescription(product.description || "")}</p>}

            {colors.length > 0 && (
              <div className="space-y-2 pt-1">
                <span className="text-xs font-medium text-zinc-600">
                  Pilih Warna: <strong className="text-zinc-950">{selectedColor || 'Belum dipilih'}</strong>
                </span>
                <div className="flex flex-wrap gap-2">
                  {colors.map((c) => {
                  const active = selectedColor === c;
                  const cSoldOut = isColorManualSoldOut(product, c);
                  return (
                      <button key={c} type="button" onClick={() => {
                      setSelectedColor(c);
                        const cleanC = c.trim().toLowerCase();
                        const matchedEntry = Object.entries(colorImagesMap).find(
                          ([k]) => k.trim().toLowerCase() === cleanC
                        );
                        const mappedUrl = matchedEntry?.[1]?.trim();
                        const mappedIdx = mappedUrl
                          ? images.findIndex((u) => u.trim() === mappedUrl)
                          : -1;
                        if (mappedIdx !== -1) {
                          setActiveImgIdx(mappedIdx);
                        }
                    }} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition cursor-pointer ${active ? 'border-zinc-950 bg-zinc-950 text-white' : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-400'} ${cSoldOut ? 'line-through opacity-55' : ''}`}>
                        {c}{cSoldOut ? ' (Habis)' : ''}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {!noSize && visibleSizes.length > 0 && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-zinc-600">
                    Pilih Ukuran: <strong className="text-zinc-950">{selectedSize}</strong>
                    {activeStock > 0 && <span className="text-zinc-400 ml-1.5">(Stok: {activeStock})</span>}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {visibleSizes.map((sz) => {
                    const disabled = (currentColorStock[sz] ?? 0) <= 0;
                    const active = selectedSize === sz && !disabled;
                    return (
                      <button key={sz} type="button" disabled={disabled} onClick={() => setSelectedSize(sz)} className={`py-2.5 rounded-xl text-xs font-semibold border transition ${disabled ? 'border-zinc-100 bg-zinc-50 text-zinc-300 line-through cursor-not-allowed' : active ? 'border-zinc-950 bg-zinc-950 text-white cursor-pointer' : 'border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400 cursor-pointer'}`}>
                        {sz}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-600">Jumlah</span>
                {activeStock > 0 && (
                  <span className="text-xs text-zinc-400">Maks. {activeStock} pcs</span>
                )}
              </div>
              <div className="inline-flex items-center rounded-xl border border-zinc-200 bg-zinc-50 p-1">
                <button
                  type="button"
                  disabled={isTotalOut || activeStock <= 0 || safeQty <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Kurangi jumlah"
                  className="w-8 h-8 flex items-center justify-center rounded-lg text-zinc-700 hover:bg-white disabled:opacity-35 disabled:pointer-events-none transition font-semibold"
                >
                  −
                </button>
                <span className="w-10 text-center text-sm font-semibold text-zinc-900 select-none">
                  {safeQty}
                </span>
                <button
                  type="button"
                  disabled={isTotalOut || activeStock <= 0 || safeQty >= activeStock}
                  onClick={() => setQuantity((q) => Math.min(activeStock, q + 1))}
                  aria-label="Tambah jumlah"
                  className="w-8 h-8 flex items-center justify-center rounded-lg text-zinc-700 hover:bg-white disabled:opacity-35 disabled:pointer-events-none transition font-semibold"
                >
                  +
                </button>
              </div>
            </div>

            <div className="pt-3 border-t border-zinc-100 grid grid-cols-2 gap-2.5">
            <button type="button" disabled={isTotalOut || activeStock <= 0} onClick={() => { onAddToCart(product, noSize ? ('' as SizeKey) : selectedSize, selectedColor || colors[0] || '', safeQty); onClose(); }} className="py-3 rounded-xl bg-white hover:bg-zinc-100 border border-zinc-300 disabled:bg-zinc-50 disabled:text-zinc-300 text-zinc-900 font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition cursor-pointer disabled:cursor-not-allowed">
              <ShoppingBag className="w-4 h-4" />
              {isTotalOut ? 'Sold Out' : '+ Keranjang'}
            </button>
            <button type="button" disabled={isTotalOut || activeStock <= 0} onClick={() => { (onBuyNow || onAddToCart)(product, noSize ? ('' as SizeKey) : selectedSize, selectedColor || colors[0] || '', safeQty); onClose(); }} className="py-3 rounded-xl bg-zinc-950 hover:bg-zinc-800 disabled:bg-zinc-200 disabled:text-zinc-400 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition cursor-pointer disabled:cursor-not-allowed">
              {isTotalOut ? 'Sold Out' : 'Beli Sekarang'}
            </button>
            <div ref={actionSectionRef} className="col-span-2 h-1 pointer-events-none" aria-hidden="true" />
          </div>
        </div>
          {showOrderScrollHint && (
            <div className="sticky bottom-3 z-30 flex justify-center pointer-events-none px-4 pb-1">
              <button
                type="button"
                onClick={() => {
                  const el = actionSectionRef.current;
                  if (!el) return;
                  let parent = el.parentElement;
                  while (parent) {
                    const style = window.getComputedStyle(parent);
                    if (/(auto|scroll)/.test(style.overflowY) && parent.scrollHeight > parent.clientHeight) {
                      parent.scrollTo({ top: parent.scrollHeight, behavior: 'smooth' });
                    }
                    parent = parent.parentElement;
                  }
                  el.scrollIntoView({ behavior: 'smooth', block: 'end' });
                }}
                className="pointer-events-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-zinc-950/90 hover:bg-zinc-900 text-white text-[11px] font-medium tracking-wide shadow-lg backdrop-blur-md border border-white/10 transition-all cursor-pointer animate-bounce"
              >
                <span>Order &amp; Payment di Bawah</span>
                <svg viewBox="0 0 20 20" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
                  <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          )}
      </div>
      </div>
    </div>
  );
}
