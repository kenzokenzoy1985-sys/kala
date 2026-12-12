import React, { useState, useEffect } from 'react';
import { X, Save, Upload, Image as ImageIcon } from 'lucide-react';
import {
  type Product,
  type SizeKey,
  SIZES,
  type StockMap,
  isPerColorStock,
  DEFAULT_FLAT_STOCK,
  isNoSizeProduct,
} from './ProductDetailModal';

interface EditProductModalProps {
  product: Product | null;
  onClose: () => void;
  supabase: any;
  onUpdated: (updated: Product) => void;
}

interface PhotoSlideItem {
  id: string;
  url: string;
  file?: File;
  colorLabel: string;
}

const CATEGORY_OPTIONS = [
  { key: 'tops', label: 'Kaos & Atasan' },
  { key: 'outerwear', label: 'Outerwear' },
  { key: 'pants', label: 'Celana' },
  { key: 'accessories', label: 'Aksesoris' },
];

const compressImageFile = (rawFile: File): Promise<Blob | File> =>
  new Promise((resolve) => {
    if (!rawFile.type.startsWith('image/')) return resolve(rawFile);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 1080;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(rawFile);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (blob) => resolve(blob || rawFile),
          'image/jpeg',
          0.85
        );
      };
      img.onerror = () => resolve(rawFile);
      img.src = (ev.target?.result as string) || '';
    };
    reader.onerror = () => resolve(rawFile);
    reader.readAsDataURL(rawFile);
  });

export function EditProductModal({
  product,
  onClose,
  supabase,
  onUpdated,
}: EditProductModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('tops');
  const [price, setPrice] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [tag, setTag] = useState('');
  const [description, setDescription] = useState('');

  const [slides, setSlides] = useState<PhotoSlideItem[]>([]);
  const [manualColors, setManualColors] = useState<string[]>([]);
  const [colorInput, setColorInput] = useState('');
  const [selectedColor, setSelectedColor] = useState('');

  const [flatStock, setFlatStock] = useState<StockMap>({ ...DEFAULT_FLAT_STOCK });
  const [colorStocks, setColorStocks] = useState<Record<string, StockMap>>({});
  const [hideSize, setHideSize] = useState(false);
  const [noSizeDefaultStock, setNoSizeDefaultStock] = useState<number>(10);
  const [noSizeColorStocks, setNoSizeColorStocks] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!product) return;
    const pAny = product as any;

    setName(product.name || '');
    setCategory(product.category || 'tops');
    setPrice(String(product.price || ''));
    const orig = product.originalPrice ?? pAny.original_price;
    setOriginalPrice(orig ? String(orig) : '');
    setTag(product.tag || '');
    setDescription(product.description || '');

    // Build existing photo slides + color labels
    const existingUrls: string[] = Array.from(
      new Set([product.image, ...(product.images || [])].filter(Boolean))
    );
    const existingColorImages: Record<string, string> =
      pAny.color_images || pAny.colorImages || {};
    const urlToColor = new Map<string, string>();
    Object.entries(existingColorImages).forEach(([col, u]) => {
      if (col && u && !urlToColor.has(u)) {
        urlToColor.set(u, col);
      }
    });

    const initialSlides: PhotoSlideItem[] = existingUrls.map((u, idx) => ({
      id: `existing-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      url: u,
      colorLabel: urlToColor.get(u) || '',
    }));
    setSlides(initialSlides);

    // Parse existing stock (flat vs per-color) & existing colors
    const rawStock = product.stock;
    const existingColorsArr: string[] = Array.isArray(pAny.colors)
      ? pAny.colors.map((c: string) => c.trim()).filter(Boolean)
      : [];

    if (rawStock && isPerColorStock(rawStock)) {
      const perColMap = rawStock as Record<string, StockMap>;
      const cloned: Record<string, StockMap> = {};
      Object.entries(perColMap).forEach(([col, sMap]) => {
        cloned[col] = { ...DEFAULT_FLAT_STOCK, ...sMap };
      });
      setColorStocks(cloned);
      setFlatStock({ ...DEFAULT_FLAT_STOCK });

      const allCols = Array.from(
        new Set([...Object.keys(cloned), ...existingColorsArr])
      );
      const photoAssignedCols = new Set(
        initialSlides.map((s) => s.colorLabel.trim()).filter(Boolean)
      );
      setManualColors(allCols.filter((c) => !photoAssignedCols.has(c)));
      setSelectedColor(allCols[0] || '');
    } else {
      const baseFlat: StockMap = {
        ...DEFAULT_FLAT_STOCK,
        ...((rawStock as StockMap) || {}),
      };
      setFlatStock(baseFlat);

      if (existingColorsArr.length > 0) {
        const seeded: Record<string, StockMap> = {};
        existingColorsArr.forEach((c) => {
          seeded[c] = { ...baseFlat };
        });
        setColorStocks(seeded);
        const photoAssignedCols = new Set(
          initialSlides.map((s) => s.colorLabel.trim()).filter(Boolean)
        );
        setManualColors(
          existingColorsArr.filter((c) => !photoAssignedCols.has(c))
        );
        setSelectedColor(existingColorsArr[0] || '');
      } else {
        setColorStocks({});
        setManualColors([]);
        setSelectedColor('');
      }
    }
    const noSz = isNoSizeProduct(product);
    setHideSize(noSz);
    const nsMap = pAny.no_size_stock && typeof pAny.no_size_stock === 'object' ? pAny.no_size_stock : {};
    setNoSizeDefaultStock(typeof nsMap.default === 'number' ? nsMap.default : 10);
    const nsCols: Record<string, number> = {};
    Object.entries(nsMap).forEach(([k, v]) => {
      if (k !== '_enabled' && k !== 'default') nsCols[k] = Number(v) || 0;
    });
    existingColorsArr.forEach((c) => {
      if (nsCols[c] === undefined) nsCols[c] = 10;
    });
    setNoSizeColorStocks(nsCols);
    setColorInput('');
  }, [product]);

  if (!product) return null;

  const handleAddFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const newItems: PhotoSlideItem[] = files.map((file, idx) => ({
      id: `new-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      url: URL.createObjectURL(file),
      file,
      colorLabel: '',
    }));
    setSlides((prev) => [...prev, ...newItems]);
    e.target.value = '';
  };

  const moveSlide = (from: number, to: number) => {
    if (to < 0 || to >= slides.length) return;
    setSlides((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(from, 1);
      copy.splice(to, 0, moved);
      return copy;
    });
  };

  const removeSlide = (idx: number) => {
    setSlides((prev) => {
      const target = prev[idx];
      if (target?.file && target.url.startsWith('blob:')) {
        URL.revokeObjectURL(target.url);
      }
      return prev.filter((_, i) => i !== idx);
    });
  };

  const updateSlideColor = (idx: number, val: string) => {
    setSlides((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, colorLabel: val } : item))
    );
  };

  const photoDetectedColors = Array.from(
    new Set(
      slides
        .map((s) => s.colorLabel.trim())
        .filter((c) => c && c.toLowerCase() !== 'utama')
    )
  );

  const detectedColors = Array.from(
    new Set([
      ...photoDetectedColors,
      ...manualColors.map((c) => c.trim()).filter(Boolean),
    ])
  );

  const addManualColors = () => {
    const parts = colorInput
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s && s.toLowerCase() !== 'utama');
    if (parts.length === 0) return;
    setManualColors((prev) => Array.from(new Set([...prev, ...parts])));
    setColorStocks((prev) => {
      const next = { ...prev };
      parts.forEach((col) => {
        if (!next[col]) next[col] = { ...flatStock };
      });
      return next;
    });
    setSelectedColor(parts[0]);
    setColorInput('');
  };

  const removeManualColor = (targetCol: string) => {
    setManualColors((prev) => prev.filter((c) => c !== targetCol));
    setColorStocks((prev) => {
      const copy = { ...prev };
      delete copy[targetCol];
      return copy;
    });
    if (selectedColor === targetCol) {
      setSelectedColor('');
    }
  };

  const hasColors = detectedColors.length > 0;
  const activeCol =
    hasColors && detectedColors.includes(selectedColor)
      ? selectedColor
      : detectedColors[0] || '';
  const activeStockMap: StockMap = hasColors
    ? activeCol
      ? colorStocks[activeCol] || flatStock
      : flatStock
    : flatStock;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !price) {
      alert('Nama dan harga produk wajib diisi.');
      return;
    }
    if (slides.length === 0) {
      alert('Minimal harus ada 1 foto produk.');
      return;
    }
    if (!supabase) return;

    setSaving(true);
    try {
      // 1. Upload new image files if any
      const finalSlideUrls: string[] = [];
      for (let i = 0; i < slides.length; i++) {
        const slide = slides[i];
        if (slide.file) {
          const compressed = await compressImageFile(slide.file);
          const ext = slide.file.name.split('.').pop() || 'jpg';
          const filePath = `${Date.now()}-${i}-${Math.random()
            .toString(36)
            .slice(2, 7)}.${ext}`;
          const { error: uploadError } = await supabase.storage
            .from('product-images')
            .upload(filePath, compressed, {
              contentType: 'image/jpeg',
              upsert: false,
            });
          if (uploadError) throw uploadError;
          const { data: pubData } = supabase.storage
            .from('product-images')
            .getPublicUrl(filePath);
          finalSlideUrls.push(pubData.publicUrl);
        } else {
          finalSlideUrls.push(slide.url);
        }
      }

      // 2. Build color_images & colors & stock payload
      const cleanedColorImages: Record<string, string> = {};
      slides.forEach((slide, idx) => {
        const cleanCol = slide.colorLabel.trim();
        const url = finalSlideUrls[idx];
        if (cleanCol && cleanCol.toLowerCase() !== 'utama' && url) {
          cleanedColorImages[cleanCol] = url;
        }
      });

      const finalColors = Array.from(
        new Set([
          ...photoDetectedColors,
          ...manualColors.map((c) => c.trim()).filter(Boolean),
        ])
      );

      let finalStock: StockMap | Record<string, StockMap>;
      if (finalColors.length > 0) {
        const perCol: Record<string, StockMap> = {};
        finalColors.forEach((col) => {
          perCol[col] = colorStocks[col] || { ...flatStock };
        });
        finalStock = perCol;
      } else {
        finalStock = flatStock;
      }

      const numPrice = Number(price);
      const numOrig = originalPrice ? Number(originalPrice) : null;
      const catObj = CATEGORY_OPTIONS.find((c) => c.key === category) || {
        key: category,
        label: (product as any).category_label || product.category || 'Lainnya',
      };

      const prevSoldOut = Boolean((product as any)?.no_size_stock?._sold_out);
      const finalNoSizeStock: Record<string, any> = hideSize
        ? finalColors.length > 0
          ? finalColors.reduce(
              (acc, col) => ({ ...acc, [col]: Math.max(0, Number(noSizeColorStocks[col] ?? 0)) }),
              { _enabled: true, _sold_out: prevSoldOut } as Record<string, any>
            )
          : { _enabled: true, _sold_out: prevSoldOut, default: Math.max(0, Number(noSizeDefaultStock) || 0) }
        : { _enabled: false, _sold_out: prevSoldOut };

      const { error } = await supabase
        .from('products')
        .update({
          name: name.trim(),
          category: catObj.key,
          category_label: catObj.label,
          price: numPrice,
          original_price: numOrig,
          tag: tag.trim() || null,
          image: finalSlideUrls[0],
          images: finalSlideUrls,
          colors: finalColors,
          color_images: cleanedColorImages,
          stock: finalStock,
          no_size_stock: finalNoSizeStock,
          description: description.trim(),
        })
        .eq('id', product.id);

      if (error) throw error;

      // 3. Clean up removed storage images safely
      const pAny = product as any;
      const prevUrls = [
        product.image,
        ...(product.images || []),
        ...Object.values((pAny.color_images || {}) as Record<string, string>),
      ].filter(Boolean);
      const keepSet = new Set([
        ...finalSlideUrls,
        ...Object.values(cleanedColorImages),
      ]);
      const orphanPaths = Array.from(
        new Set(
          prevUrls
            .filter((u) => !keepSet.has(u))
            .map((u) => u.split('/product-images/')[1]?.split('?')[0])
            .filter(Boolean)
        )
      );
      if (orphanPaths.length > 0) {
        void supabase.storage.from('product-images').remove(orphanPaths);
      }

      onUpdated({
        ...product,
        name: name.trim(),
        category: catObj.key,
        category_label: catObj.label,
        price: numPrice,
        originalPrice: numOrig || undefined,
        original_price: numOrig,
        tag: tag.trim() || undefined,
        image: finalSlideUrls[0],
        images: finalSlideUrls,
        colors: finalColors,
        color_images: cleanedColorImages,
        stock: finalStock,
        no_size_stock: finalNoSizeStock,
        description: description.trim(),
      } as any);
      onClose();
    } catch (err) {
      console.error(err);
      alert('Gagal menyimpan perubahan produk.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-3 sm:p-4">
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-white rounded-2xl border border-neutral-200 shadow-2xl p-5 sm:p-6">
        <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-neutral-200 sticky top-0 bg-white z-10">
          <h3 className="text-base font-bold text-neutral-900">Edit Produk</h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Foto Produk Slide */}
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1.5">
              Foto Produk (Slide 1 jadi foto utama) *
            </label>
            <div className="rounded-xl border border-dashed border-neutral-300 bg-neutral-50/60 p-3">
              <div className="flex gap-3 overflow-x-auto pb-1">
                {slides.map((slide, idx) => (
                  <div
                    key={slide.id}
                    className="w-28 shrink-0 space-y-1.5"
                  >
                    <div className="relative h-32 w-28 rounded-lg overflow-hidden border border-neutral-200 bg-white">
                      <img
                        src={slide.url}
                        alt={`Slide ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/70 text-white text-[10px] font-semibold">
                        {idx === 0 ? 'Utama' : `#${idx + 1}`}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeSlide(idx)}
                        className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-red-600 text-white text-xs flex items-center justify-center hover:bg-red-700"
                        title="Hapus foto"
                      >
                        ×
                      </button>
                      <div className="absolute bottom-1.5 inset-x-1.5 flex justify-between">
                        <button
                          type="button"
                          onClick={() => moveSlide(idx, idx - 1)}
                          disabled={idx === 0}
                          className="px-1.5 py-0.5 rounded bg-black/70 text-white text-[10px] disabled:opacity-30"
                        >
                          ←
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSlide(idx, idx + 1)}
                          disabled={idx === slides.length - 1}
                          className="px-1.5 py-0.5 rounded bg-black/70 text-white text-[10px] disabled:opacity-30"
                        >
                          →
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={slide.colorLabel}
                      onChange={(e) => updateSlideColor(idx, e.target.value)}
                      placeholder="Warna foto (opsional)"
                      className="w-full px-2 py-1 text-[11px] bg-white border border-neutral-300 rounded-md focus:outline-none focus:border-neutral-900"
                    />
                  </div>
                ))}

                <label
                  htmlFor="edit-product-photo-input"
                  className="h-32 w-28 shrink-0 rounded-lg border border-dashed border-neutral-300 bg-white hover:border-neutral-900 flex flex-col items-center justify-center cursor-pointer text-neutral-500 hover:text-neutral-900 transition"
                >
                  <Upload className="w-5 h-5 mb-1" />
                  <span className="text-[11px] font-medium">+ Foto</span>
                </label>
                <input
                  id="edit-product-photo-input"
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleAddFiles}
                  className="hidden"
                />
              </div>
              {slides.length === 0 && (
                <div className="flex items-center gap-2 text-xs text-neutral-500 py-2">
                  <ImageIcon className="w-4 h-4" />
                  <span>Belum ada foto. Klik "+ Foto" untuk menambahkan.</span>
                </div>
              )}
            </div>
          </div>

          {/* Nama & Kategori */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Nama Produk *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-xl focus:outline-none focus:border-neutral-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Kategori *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-white border border-neutral-300 rounded-xl focus:outline-none focus:border-neutral-900"
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
                {!CATEGORY_OPTIONS.some((c) => c.key === category) && (
                  <option value={category}>{category}</option>
                )}
              </select>
            </div>
          </div>

          {/* Harga Jual & Harga Coret */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Harga Jual (Angka saja) *
              </label>
              <input
                type="number"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-xl focus:outline-none focus:border-neutral-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Harga Coret / Sebelum Diskon (Opsional)
              </label>
              <input
                type="number"
                value={originalPrice}
                onChange={(e) => setOriginalPrice(e.target.value)}
                placeholder="Contoh: 159000"
                className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-xl focus:outline-none focus:border-neutral-900"
              />
            </div>
          </div>

          {/* Label / Tag */}
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              Label / Tag (Opsional)
            </label>
            <input
              type="text"
              value={tag}
              onChange={(e) => setTag(e.target.value)}
              placeholder="Best Seller / New"
              className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-xl focus:outline-none focus:border-neutral-900"
            />
          </div>

          {/* Varian Warna & Stok per Ukuran */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xs font-medium text-neutral-700">
                Varian & Stok Produk *
              </label>
              <button
                type="button"
                onClick={() => setHideSize((v) => !v)}
                className={`px-3 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                  hideSize
                    ? 'bg-neutral-900 text-white border-neutral-900'
                    : 'bg-white text-neutral-700 border-neutral-300 hover:border-neutral-900'
                }`}
              >
                {hideSize ? '✓ Produk Tanpa Size (Aktif)' : 'Sembunyikan Size (Non-Baju)'}
              </button>
            </div>

            <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-3 space-y-2.5">
              <span className="block text-[11px] font-semibold text-neutral-700">
                Varian Warna (Opsional — tambah manual meski foto cuma 1)
              </span>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={colorInput}
                  onChange={(e) => setColorInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addManualColors();
                    }
                  }}
                  placeholder="Ketik warna (misal: Maroon, Cream, Pink, Hitam)"
                  className="flex-1 px-3 py-1.5 text-xs bg-white border border-neutral-300 rounded-lg focus:outline-none focus:border-neutral-900"
                />
                <button
                  type="button"
                  onClick={addManualColors}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-neutral-900 text-white hover:bg-neutral-800 shrink-0"
                >
                  + Tambah
                </button>
              </div>

              {hasColors && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] font-semibold text-neutral-500 mr-1">
                    Pilih warna untuk atur stok:
                  </span>
                  {detectedColors.map((col) => {
                    const active = activeCol === col;
                    const isManual =
                      manualColors.includes(col) &&
                      !photoDetectedColors.includes(col);
                    return (
                      <div
                        key={col}
                        className={`inline-flex items-center rounded-full border text-xs transition ${
                          active
                            ? 'bg-neutral-900 text-white border-neutral-900'
                            : 'bg-white text-neutral-700 border-neutral-300 hover:border-neutral-500'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedColor(col)}
                          className="px-3 py-1 font-medium"
                        >
                          {col}
                        </button>
                        {isManual && (
                          <button
                            type="button"
                            onClick={() => removeManualColor(col)}
                            title="Hapus warna"
                            className={`pr-2.5 pl-0.5 text-xs font-bold ${
                              active
                                ? 'text-neutral-300 hover:text-white'
                                : 'text-neutral-400 hover:text-red-600'
                            }`}
                          >
                            ×
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {hideSize ? (
              <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3.5 space-y-2.5">
                <p className="text-xs font-semibold text-neutral-800">
                  Stok Produk (Tanpa Size)
                </p>
                {hasColors ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {detectedColors.map((col) => (
                      <div
                        key={col}
                        className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-lg border border-neutral-200"
                      >
                        <span className="text-xs font-medium text-neutral-800 truncate">{col}</span>
                        <input
                          type="number"
                          min={0}
                          required
                          value={noSizeColorStocks[col] ?? 0}
                          onChange={(e) =>
                            setNoSizeColorStocks((prev) => ({
                              ...prev,
                              [col]: Math.max(0, Number(e.target.value) || 0),
                            }))
                          }
                          className="w-20 px-2 py-1 text-xs font-bold text-right border border-neutral-300 rounded-md"
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3 bg-white px-3 py-2.5 rounded-lg border border-neutral-200">
                    <span className="text-xs font-medium text-neutral-800">Stok Total</span>
                    <input
                      type="number"
                      min={0}
                      required
                      value={noSizeDefaultStock}
                      onChange={(e) => setNoSizeDefaultStock(Math.max(0, Number(e.target.value) || 0))}
                      className="w-24 px-2.5 py-1 text-xs font-bold text-right border border-neutral-300 rounded-md"
                    />
                  </div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {SIZES.map((sz: SizeKey) => {
                  const isShown = activeStockMap[sz] >= 0;
                  const updateVal = (nextVal: number) => {
                    if (hasColors && activeCol) {
                      setColorStocks((prev) => ({
                        ...prev,
                        [activeCol]: {
                          ...(prev[activeCol] || { ...flatStock }),
                          [sz]: nextVal,
                        },
                      }));
                    } else {
                      setFlatStock((prev) => ({ ...prev, [sz]: nextVal }));
                    }
                  };

                  return (
                    <div
                      key={sz}
                      className={`border rounded-xl p-2.5 transition ${
                        isShown
                          ? 'bg-neutral-50 border-neutral-200'
                          : 'bg-neutral-100/60 border-dashed border-neutral-300 opacity-75'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-black text-neutral-900">
                          Size {sz}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateVal(isShown ? -1 : 5)}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                            isShown
                              ? 'bg-neutral-900 text-white'
                              : 'bg-white border border-neutral-300 text-neutral-600'
                          }`}
                        >
                          {isShown ? 'Tampil' : 'Sembunyi'}
                        </button>
                      </div>
                      <input
                        type="number"
                        min={0}
                        disabled={!isShown}
                        required={isShown}
                        value={isShown ? activeStockMap[sz] : 0}
                        onChange={(e) =>
                          updateVal(Math.max(0, Number(e.target.value) || 0))
                        }
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-neutral-300 rounded-lg disabled:bg-neutral-100 disabled:text-neutral-400"
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Deskripsi Bahan & Ukuran */}
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              Deskripsi Bahan & Ukuran
            </label>
            <textarea
              rows={6}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-xl focus:outline-none focus:border-neutral-900 leading-relaxed"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200 sticky bottom-0 bg-white">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-xl border border-neutral-300 text-neutral-700 hover:bg-neutral-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-neutral-900 text-white hover:bg-neutral-800 disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
