import Tesseract from 'tesseract.js';
import React, { useState, useEffect, useMemo } from 'react';
import { ShoppingBag, Search, X, Plus, Minus, Phone, Lock, Trash2, Upload, LogOut, Image as ImageIcon, QrCode, Copy, Check, CheckCircle2, Package, Download, Pencil, SearchX, RotateCcw } from 'lucide-react';
import { createClient } from '@supabase/supabase-js';
import {
  ProductDetailModal,
  type Product,
  type SizeKey,
  SIZES,
  type StockMap,
  isSizeVisible,
  isPerColorStock,
  getStockForColor,
  DEFAULT_FLAT_STOCK,
  isNoSizeProduct,
  getNoSizeStockCount,
  isManualSoldOut, isColorManualSoldOut,
} from './components/ProductDetailModal';
import { OrderTrackingModal } from './components/OrderTrackingModal';
import { AdminOrdersSection } from './components/AdminOrdersSection';
import { EditProductModal } from './components/EditProductModal';


const STORE_NAME_FIRST = 'WS';
const STORE_NAME_SECOND = 'STORE';
const WHATSAPP_NUMBER = '6281295108858';

const SUPABASE_URL = 'https://pymfcglqwejqfixmhnlf.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_QqUkadWoEnWcCZMhLxfhjA_NcFS8yr-';

const isSupabaseConfigured =
  SUPABASE_URL.startsWith('http') && SUPABASE_ANON_KEY.length > 20;

const supabase = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

interface CartItem extends Product {
  size: SizeKey;
  color?: string;
  quantity: number;
  selected?: boolean;
}

const CATEGORY_OPTIONS = [
  { key: 'tops', label: 'Kaos & Atasan' },
  { key: 'outerwear', label: 'Outerwear' },
  { key: 'pants', label: 'Celana' },
  { key: 'accessories', label: 'Aksesori' },
];


const FALLBACK_PRODUCTS: Product[] = [
  {
    id: 'demo-1',
    name: 'Heavyweight Boxy Tee',
    category: 'tops',
    categoryLabel: 'Kaos & Atasan',
    price: 189000,
    originalPrice: 229000,
    tag: 'BESTSELLER',
    image:
      'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800&auto=format&fit=crop&q=80',
    images: [
      'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=800&auto=format&fit=crop&q=80',
    ],
    description:
      'Cotton Combed 16s Heavyweight 235 GSM. Potongan boxy modern, kerah rib tebal anti melar.',
    stock: { XS: -1, S: 5, M: 8, L: 4, XL: 2, XXL: -1 },
  },
];

const formatRupiah = (amount: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);

const parseStockVal = (val: any, def: number): number => {
  if (val === undefined || val === null || val === '') return def;
  const n = Number(val);
  if (Number.isNaN(n)) return def;
  return n < 0 ? -1 : Math.floor(n);
};

const normalizeFlatStock = (raw: any): StockMap => ({
  XS: parseStockVal(raw?.XS, -1),
  S: parseStockVal(raw?.S, 0),
  M: parseStockVal(raw?.M, 0),
  L: parseStockVal(raw?.L, 0),
  XL: parseStockVal(raw?.XL, 0),
  XXL: parseStockVal(raw?.XXL, -1),
});

const normalizeStock = (raw: any): any => {
  if (isPerColorStock(raw)) {
    const out: Record<string, StockMap> = {};
    Object.entries(raw).forEach(([col, val]) => {
      out[col] = normalizeFlatStock(val);
    });
    return out;
  }
  return normalizeFlatStock(raw);
};

const JABODETABEK_PRESETS: Array<{ id: number; label: string; city_name: string; district_name: string; subdistrict_name: string; province_name: string; zip_code: string }> = [
  // Jakarta
  { id: -101, label: 'Menteng / Tanah Abang / Gambir / Kemayoran, Jakarta Pusat', city_name: 'Jakarta Pusat', district_name: 'Jakarta Pusat', subdistrict_name: '', province_name: 'DKI Jakarta', zip_code: '10110' },
  { id: -102, label: 'Kebayoran Baru / Tebet / Setiabudi / Cilandak / Pasar Minggu, Jakarta Selatan', city_name: 'Jakarta Selatan', district_name: 'Jakarta Selatan', subdistrict_name: '', province_name: 'DKI Jakarta', zip_code: '12110' },
  { id: -103, label: 'Jagakarsa / Kebayoran Lama / Pesanggrahan / Mampang / Pancoran, Jakarta Selatan', city_name: 'Jakarta Selatan', district_name: 'Jakarta Selatan', subdistrict_name: '', province_name: 'DKI Jakarta', zip_code: '12620' },
  { id: -104, label: 'Cengkareng / Grogol Petamburan / Kebon Jeruk / Kembangan / Palmerah / Kalideres, Jakarta Barat', city_name: 'Jakarta Barat', district_name: 'Jakarta Barat', subdistrict_name: '', province_name: 'DKI Jakarta', zip_code: '11470' },
  { id: -105, label: 'Cakung / Duren Sawit / Jatinegara / Kramat Jati / Matraman / Pasar Rebo / Ciracas / Cipayung, Jakarta Timur', city_name: 'Jakarta Timur', district_name: 'Jakarta Timur', subdistrict_name: '', province_name: 'DKI Jakarta', zip_code: '13440' },
  { id: -106, label: 'Kelapa Gading / Tanjung Priok / Penjaringan / Pademangan / Koja / Cilincing, Jakarta Utara', city_name: 'Jakarta Utara', district_name: 'Jakarta Utara', subdistrict_name: '', province_name: 'DKI Jakarta', zip_code: '14240' },
  // Bogor
  { id: -201, label: 'Cibinong / Sukaraja / Bojonggede / Tajurhalang, Kab. Bogor', city_name: 'Kab. Bogor', district_name: 'Cibinong', subdistrict_name: '', province_name: 'Jawa Barat', zip_code: '16911' },
  { id: -202, label: 'Citeureup / Gunung Putri / Cileungsi / Jonggol / Klapanunggal / Sentul Babakan Madang, Kab. Bogor', city_name: 'Kab. Bogor', district_name: 'Gunung Putri', subdistrict_name: '', province_name: 'Jawa Barat', zip_code: '16961' },
  { id: -203, label: 'Parung / Kemang / Dramaga / Ciomas / Ciawi / Cisarua / Megamendung / Leuwiliang, Kab. Bogor', city_name: 'Kab. Bogor', district_name: 'Parung', subdistrict_name: '', province_name: 'Jawa Barat', zip_code: '16330' },
  { id: -204, label: 'Bogor Tengah / Bogor Utara / Bogor Selatan / Bogor Timur / Bogor Barat / Tanah Sareal, Kota Bogor', city_name: 'Kota Bogor', district_name: 'Bogor Tengah', subdistrict_name: '', province_name: 'Jawa Barat', zip_code: '16111' },
  // Depok
  { id: -301, label: 'Beji / Pancoran Mas / Sukmajaya / Cilodong / Cipayung / Margonda, Kota Depok', city_name: 'Kota Depok', district_name: 'Beji', subdistrict_name: '', province_name: 'Jawa Barat', zip_code: '16421' },
  { id: -302, label: 'Cimanggis / Tapos / Cinere / Limo / Sawangan / Bojongsari, Kota Depok', city_name: 'Kota Depok', district_name: 'Cimanggis', subdistrict_name: '', province_name: 'Jawa Barat', zip_code: '16451' },
  // Tangerang & Tangsel
  { id: -401, label: 'Karawaci / Ciledug / Cipondoh / Pinang / Cibodas / Periuk / Batuceper / Benda / Neglasari, Kota Tangerang', city_name: 'Kota Tangerang', district_name: 'Karawaci', subdistrict_name: '', province_name: 'Banten', zip_code: '15115' },
  { id: -402, label: 'Serpong / BSD / Pondok Aren / Ciputat / Ciputat Timur / Pamulang / Setu, Tangerang Selatan', city_name: 'Tangerang Selatan', district_name: 'Serpong', subdistrict_name: '', province_name: 'Banten', zip_code: '15310' },
  { id: -403, label: 'Cikupa / Curug / Kelapa Dua / Gading Serpong / Cisauk / Pagedangan / Legok / Panongan / Tigaraksa / Balaraja / Pasar Kemis / Kosambi, Kab. Tangerang', city_name: 'Kab. Tangerang', district_name: 'Kelapa Dua', subdistrict_name: '', province_name: 'Banten', zip_code: '15810' },
  // Bekasi
  { id: -501, label: 'Bekasi Barat / Bekasi Timur / Bekasi Utara / Bekasi Selatan / Rawalumbu / Medan Satria, Kota Bekasi', city_name: 'Kota Bekasi', district_name: 'Bekasi Barat', subdistrict_name: '', province_name: 'Jawa Barat', zip_code: '17134' },
  { id: -502, label: 'Pondok Gede / Jatiasih / Jatisampurna / Mustikajaya / Bantargebang / Pondok Melati, Kota Bekasi', city_name: 'Kota Bekasi', district_name: 'Jatiasih', subdistrict_name: '', province_name: 'Jawa Barat', zip_code: '17423' },
  { id: -503, label: 'Cikarang Barat / Cikarang Pusat / Cikarang Selatan / Cikarang Timur / Cikarang Utara / Tambun Selatan / Tambun Utara / Cibitung / Babelan / Setu, Kab. Bekasi', city_name: 'Kab. Bekasi', district_name: 'Tambun Selatan', subdistrict_name: '', province_name: 'Jawa Barat', zip_code: '17510' },
];

export default function App() {
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(
    () =>
      window.location.hash === '#admin' ||
      window.location.pathname === '/admin'
  );
  useEffect(() => {
    const onAdminShortcut = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || !e.shiftKey) return;
      const k = e.key.toLowerCase();

      // 1. Cmd+Shift+P: buka page #admin saja (tetap terkunci form login)
      if (k === "p") {
        e.preventDefault();
        if (window.location.hash !== "#admin") {
          window.location.hash = "#admin";
        }
        return;
      }

      // 2. Cmd+Shift+L: khusus di #admin -> verifikasi password sekali per device, lalu langsung masuk tanpa klik
      if (k === "l") {
        if (window.location.hash !== "#admin") return;
        e.preventDefault();

        let savedPass = "";
        let savedUser = "";
        try {
          savedPass = localStorage.getItem("ws_quick_vault_key") || "";
          savedUser = localStorage.getItem("ws_quick_vault_user") || "";
        } catch {}

        const hasLoginErr = Array.from(document.querySelectorAll("p, div, span")).some(
          (el) => el.children.length === 0 && /salah|gagal|invalid/i.test(el.textContent || "")
        );
        if (hasLoginErr || e.altKey) {
          savedPass = "";
          try {
            localStorage.removeItem("ws_quick_vault_key");
          } catch {}
        }

        if (!savedPass) {
          const entered = window.prompt(
            "Verifikasi Device: Masukkan password Admin sekali (tersimpan otomatis di browser ini):"
          );
          if (!entered || !entered.trim()) return;
          savedPass = entered.trim();
          try {
            localStorage.setItem("ws_quick_vault_key", savedPass);
          } catch {}
        }

        if (savedUser) setAdminEmailInput(savedUser);
        setPasswordInput(savedPass);

        window.setTimeout(() => {
          const btn = Array.from(document.querySelectorAll("button")).find((b) =>
            (b.textContent || "").includes("Masuk Dashboard")
          );
          if (btn) {
            btn.click();
          } else {
            const form = document.querySelector("form");
            if (form) form.requestSubmit();
          }
        }, 150);
      }
    };

    window.addEventListener("keydown", onAdminShortcut);
    return () => window.removeEventListener("keydown", onAdminShortcut);
  }, []);

  useEffect(() => {
    try {
      Object.keys(localStorage).forEach((k) => { if (/admin|auth-token/i.test(k)) localStorage.removeItem(k); });
      Object.keys(sessionStorage).forEach((k) => { if (/admin|auth-token/i.test(k)) sessionStorage.removeItem(k); });
    } catch {}
    if (!isAdminRoute) {
      setIsAdminLoggedIn(false); setPasswordInput(''); setAdminEmailInput('');
    }
    const handleLeaveAdmin = () => {
      setIsAdminLoggedIn(false); setPasswordInput(''); setAdminEmailInput('');
    };
    window.addEventListener('beforeunload', handleLeaveAdmin);
    window.addEventListener('pagehide', handleLeaveAdmin);
    return () => {
      window.removeEventListener('beforeunload', handleLeaveAdmin);
      window.removeEventListener('pagehide', handleLeaveAdmin);
    };
  }, [isAdminRoute]);

  const [products, setProducts] = useState<Product[]>(FALLBACK_PRODUCTS);
  const [isLoadingProducts, setIsLoadingProducts] = useState<boolean>(true);

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'default' | 'price-asc' | 'price-desc'>('default');
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('ws_store_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [cartToast, setCartToast] = useState<string>('');

  useEffect(() => {
    try {
      localStorage.setItem('ws_store_cart', JSON.stringify(cart));
    } catch {}
  }, [cart]);
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);
  const [selectedSizes, setSelectedSizes] = useState<Record<string, SizeKey>>(
    {}
  );
  const [selectedProductModal, setSelectedProductModal] =
    useState<Product | null>(null);

  const [promoInput, setPromoInput] = useState<string>('');
  const [promoApplied, setPromoApplied] = useState<boolean>(false);
  useEffect(() => {
    if (!isCartOpen) {
      setPromoInput('');
      setPromoApplied(false);
    }
  }, [isCartOpen]);
  const [customerName, setCustomerName] = useState<string>('');
  const [customerAddress, setCustomerAddress] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'qris' | 'bca' | null>(null);
  const [copiedRek, setCopiedRek] = useState(false);
  const [destQuery, setDestQuery] = useState('');
  const [destResults, setDestResults] = useState<Array<{ id: number; label: string; city_name: string; district_name: string; subdistrict_name: string; province_name: string; zip_code: string }>>([]);
  const [selectedDest, setSelectedDest] = useState<{ id: number; label: string; city_name: string; district_name: string; subdistrict_name: string; province_name: string; zip_code: string } | null>(null);
  const [isSearchingDest, setIsSearchingDest] = useState(false);
  const [shippingOptions, setShippingOptions] = useState<Array<{ courier: string; service: string; description: string; cost: number; etd: string; isJabodetabek?: boolean }>>([]);
  const [selectedShipping, setSelectedShipping] = useState<{ courier: string; service: string; description: string; cost: number; etd: string; isJabodetabek?: boolean } | null>(null);
  const [isLoadingShipping, setIsLoadingShipping] = useState(false);
  const [shippingError, setShippingError] = useState('');
  const [isOngkirQuotaExhausted, setIsOngkirQuotaExhausted] = useState(false);

  const [forceRemoteSearch, setForceRemoteSearch] = useState(false);

  useEffect(() => {
    const q = destQuery.trim();
    if (selectedDest || q.length < 3) {
      setDestResults([]);
      setForceRemoteSearch(false);
      return;
    }

    const ql = q.toLowerCase();
    const localJabo = JABODETABEK_PRESETS.filter(
      (p) => p.label.toLowerCase().includes(ql) || p.city_name.toLowerCase().includes(ql)
    );

    if (localJabo.length > 0 && !forceRemoteSearch) {
      setDestResults(localJabo);
      setIsSearchingDest(false);
      return;
    }

    // Check browser localStorage cache first (0 API hits)
    try {
      const cachedSearches = JSON.parse(localStorage.getItem('ws_dest_search_v2') || '{}');
      if (Array.isArray(cachedSearches[ql]) && cachedSearches[ql].length > 0) {
        setDestResults(cachedSearches[ql]);
        setIsSearchingDest(false);
        return;
      }
    } catch {}

    const timer = setTimeout(async () => {
      setIsSearchingDest(true);
      try {
        const res = await fetch(`/api/ongkir?action=search&q=${encodeURIComponent(q)}`);
        const json = await res.json();
        if (!res.ok || json?.error) setIsOngkirQuotaExhausted(true);
        const remote = Array.isArray(json.data) ? json.data : [];
        if (remote.length > 0) {
          setDestResults(remote);
          try {
            const cachedSearches = JSON.parse(localStorage.getItem('ws_dest_search_v2') || '{}');
            cachedSearches[ql] = remote;
            const trimmedSearches = Array.isArray(cachedSearches) ? cachedSearches.slice(0, 25) : Object.fromEntries(Object.entries(cachedSearches || {}).slice(-25)); localStorage.setItem('ws_dest_search_v2', JSON.stringify(trimmedSearches));
          } catch {}
        } else {
          // Anti-limit fallback option so customer is never stuck
          setDestResults([{
            id: -999,
            label: `${q} (Luar Jabodetabek — Tarif Estimasi)`,
            city_name: q,
            district_name: q,
            subdistrict_name: '',
            province_name: 'Indonesia',
            zip_code: ''
          }]);
        }
      } catch {
        setDestResults([{
          id: -999,
          label: `${q} (Luar Jabodetabek — Tarif Estimasi)`,
          city_name: q,
          district_name: q,
          subdistrict_name: '',
          province_name: 'Indonesia',
          zip_code: ''
        }]);
      } finally {
        setIsSearchingDest(false);
      }
    }, 550);
    return () => clearTimeout(timer);
  }, [destQuery, selectedDest, forceRemoteSearch]);
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [selectedColors, setSelectedColors] = useState<Record<string, string>>({});
  const [adminSelectedColors, setAdminSelectedColors] = useState<Record<string, string>>({});
  const [newPhotoColors, setNewPhotoColors] = useState<Record<number, string>>({});
  const [isQrisOpen, setIsQrisOpen] = useState<boolean>(false);
  useEffect(() => { if (isQrisOpen) setPaymentMethod(null); }, [isQrisOpen]);
  const [proofPreview, setProofPreview] = useState<string>('');
  const [isScanningProof, setIsScanningProof] = useState(false);
  const [verifiedProofTotal, setVerifiedProofTotal] = useState<number | null>(null);
  const [isConfirmingOrder, setIsConfirmingOrder] = useState<boolean>(false);
  const [orderSuccess, setOrderSuccess] = useState<{ id: string; total: number } | null>(null);
  const [copiedNominal, setCopiedNominal] = useState<boolean>(false);
  const [isOrdersOpen, setIsOrdersOpen] = useState<boolean>(false);
  const [adminTab, setAdminTab] = useState<'products' | 'orders' | 'revenue' | 'store_settings'>('products');
  const [pendingOrdersCount, setPendingOrdersCount] = useState<number>(0);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [myOrderCodes, setMyOrderCodes] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('ws_my_order_codes');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState<boolean>(false);
  const [adminEmailInput, setAdminEmailInput] = useState<string>('');
  const [authLoading, setAuthLoading] = useState<boolean>(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setIsAdminLoggedIn(!!data.session);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAdminLoggedIn(!!session);
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);
  const [revenueOrders, setRevenueOrders] = useState<any[]>([]);
  useEffect(() => {
    if (!isAdminRoute || !isAdminLoggedIn || adminTab !== "revenue" || !supabase) return;
    supabase
      .from("orders")
      .select("id, order_code, customer_name, items, total, status, created_at")
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (data) setRevenueOrders(data);
      });
  }, [isAdminRoute, isAdminLoggedIn, adminTab]);


  useEffect(() => {
    if (!isAdminRoute || !isAdminLoggedIn || !supabase) return;
    supabase
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'pending')
      .then(({ count }: any) => {
        if (typeof count === 'number') setPendingOrdersCount(count);
      });
  }, [isAdminRoute, isAdminLoggedIn, adminTab]);
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [loginError, setLoginError] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('tops');
  const [newPrice, setNewPrice] = useState('');
  const [newOriginalPrice, setNewOriginalPrice] = useState('');
  const [newTag, setNewTag] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newStock, setNewStock] = useState<StockMap>({ XS: -1, S: 5, M: 10, L: 10, XL: 5, XXL: -1 });
  const [newColorStocks, setNewColorStocks] = useState<Record<string, StockMap>>({});
  const [newHideSize, setNewHideSize] = useState<boolean>(false);
  const [newNoSizeStock, setNewNoSizeStock] = useState<number>(10);
  const [newNoSizeColorStocks, setNewNoSizeColorStocks] = useState<Record<string, number>>({});
  const [customNewColors, setCustomNewColors] = useState<string[]>([]);
  const [customColorInput, setCustomColorInput] = useState('');
  const [selectedNewColor, setSelectedNewColor] = useState<string>('');
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);

  const [editingStocks, setEditingStocks] = useState<Record<string, any>>({});
  const [editingNoSizeStocks, setEditingNoSizeStocks] = useState<Record<string, Record<string, any>>>({});
  const [savingStockId, setSavingStockId] = useState<string | null>(null);
  const [autoSavedStockId, setAutoSavedStockId] = useState<string | null>(null);
  const [adminSearchQuery, setAdminSearchQuery] = useState('');
  const [flashSaleSearchQuery, setFlashSaleSearchQuery] = useState('');
  const [storePauseDraftMsg, setStorePauseDraftMsg] = useState('');
  const [savingStorePause, setSavingStorePause] = useState(false);
  const [adminBypassPause, setAdminBypassPause] = useState<boolean>(
    () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('preview') === '1'
  );

  const storePauseState = useMemo(() => {
    for (const p of products) {
      const cfg =
        p.no_size_stock && typeof p.no_size_stock === 'object'
          ? (p.no_size_stock as any)._store_paused
          : null;
      if (cfg && cfg.paused) {
        return {
          paused: true,
          message:
            typeof cfg.message === 'string' && cfg.message.trim()
              ? cfg.message.trim()
              : 'Toko sedang update katalog & stok sebentar. Silakan kembali beberapa saat lagi!',
        };
      }
    }
    const existingMsgProduct = products.find(
      (p) =>
        p.no_size_stock &&
        typeof p.no_size_stock === 'object' &&
        typeof (p.no_size_stock as any)._store_paused?.message === 'string'
    );
    const savedMsg = existingMsgProduct
      ? (existingMsgProduct.no_size_stock as any)._store_paused.message
      : 'Toko sedang update katalog & stok sebentar. Silakan kembali beberapa saat lagi!';
    return { paused: false, message: savedMsg };
  }, [products]);

  useEffect(() => {
    if (storePauseState.message && !storePauseDraftMsg) {
      setStorePauseDraftMsg(storePauseState.message);
    }
  }, [storePauseState.message]);
  const [flashSaleEndsAtInput, setFlashSaleEndsAtInput] = useState('');
  const [flashSaleDraftPrices, setFlashSaleDraftPrices] = useState<Record<string, string>>({});
  const [flashSaleDraftDiscounts, setFlashSaleDraftDiscounts] = useState<Record<string, string>>({});
  const [bulkFlashDiscount, setBulkFlashDiscount] = useState('20');
  const [savingBulkDiscount, setSavingBulkDiscount] = useState(false);
  const [savingFlashSaleId, setSavingFlashSaleId] = useState<string | null>(null);
  const [savingFlashTimer, setSavingFlashTimer] = useState(false);
  const [flashNow, setFlashNow] = useState(() => Date.now());
  const flashScrollRef = React.useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setFlashNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const flashSaleItems = useMemo(() => {
    return products
      .map((p) => {
        const fsData =
          p.no_size_stock && typeof p.no_size_stock === 'object'
            ? (p.no_size_stock as any)._flash_sale
            : null;
        if (!fsData || !fsData.active) return null;
        const explicitFakeOrig = Number(fsData.fake_original_price) || 0;
        const explicitPct = Number(fsData.discount_pct) || 0;
        const fakeOriginalPrice =
          explicitFakeOrig > p.price
            ? explicitFakeOrig
            : explicitPct > 0 && explicitPct < 96
            ? Math.max(p.price + 1000, Math.round(p.price / (1 - explicitPct / 100) / 1000) * 1000)
            : Math.max(p.price + 1000, Math.round(p.price / 0.8 / 1000) * 1000);
        return {
          ...p,
          flashPrice: p.price,
          fakeOriginalPrice,
          flashEndsAt: typeof fsData.ends_at === 'string' ? fsData.ends_at : '',
        };
      })
      .filter(
        (x): x is Product & { flashPrice: number; fakeOriginalPrice: number; flashEndsAt: string } =>
          x !== null
      );
  }, [products]);

  const activeFlashEndsAt = useMemo(() => {
    const validDates = flashSaleItems
      .map((i) => i.flashEndsAt)
      .filter((d) => d && !Number.isNaN(Date.parse(d)))
      .sort((a, b) => Date.parse(b) - Date.parse(a));
    return validDates[0] || '';
  }, [flashSaleItems]);

  useEffect(() => {
    if (activeFlashEndsAt && !flashSaleEndsAtInput) {
      const dt = new Date(activeFlashEndsAt);
      if (!Number.isNaN(dt.getTime())) {
        const pad = (n: number) => String(n).padStart(2, '0');
        const localStr = `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
        setFlashSaleEndsAtInput(localStr);
      }
    }
  }, [activeFlashEndsAt]);

  const flashCountdown = useMemo(() => {
    const targetMs = activeFlashEndsAt
      ? Date.parse(activeFlashEndsAt)
      : (() => {
          const endOfDay = new Date(flashNow);
          endOfDay.setHours(23, 59, 59, 999);
          return endOfDay.getTime();
        })();
    const diff = targetMs - flashNow;
    if (activeFlashEndsAt && diff <= 0) {
      return { expired: true, days: '00', hours: '00', minutes: '00', seconds: '00' };
    }
    const safeDiff = Math.max(0, diff);
    const totalSec = Math.floor(safeDiff / 1000);
    const d = Math.floor(totalSec / 86400);
    const h = Math.floor((totalSec % 86400) / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    const pad = (n: number) => String(n).padStart(2, '0');
    return {
      expired: false,
      days: pad(d),
      hours: pad(h),
      minutes: pad(m),
      seconds: pad(s),
    };
  }, [activeFlashEndsAt, flashNow]);
  const stockSaveTimersRef = React.useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const productsRef = React.useRef<Product[]>([]);
  productsRef.current = products;

  useEffect(() => {
    const handleHashChange = () => {
      setIsAdminRoute(
        window.location.hash === '#admin' ||
          window.location.pathname === '/admin'
      );
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const fetchProducts = async () => {
    if (!supabase) {
      setIsLoadingProducts(false);
      return;
    }
    if (products.length === 0) setIsLoadingProducts(true);
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      if (data.length > 0) {
        const mapped: Product[] = data.map((item: any) => ({
          id: item.id,
          name: item.name,
          category: item.category,
          categoryLabel: item.category_label,
          price: Number(item.price),
          originalPrice: item.original_price
            ? Number(item.original_price)
            : undefined,
          tag: item.tag || undefined,
          image: item.image,
          images: Array.isArray(item.images) ? item.images : [item.image],
          description: item.description || '',
          stock: normalizeStock(item.stock),
          no_size_stock: item.no_size_stock && typeof item.no_size_stock === 'object' ? item.no_size_stock : {},
          colors: Array.isArray(item.colors) ? item.colors : [],
          color_images: item.color_images && typeof item.color_images === 'object' ? item.color_images : {},
        }));
        setProducts(mapped);

        const stockMap: Record<string, StockMap> = {};
        const noSizeMap: Record<string, Record<string, any>> = {};
        mapped.forEach((p) => {
          stockMap[p.id] = { ...p.stock };
          noSizeMap[p.id] = { ...(p.no_size_stock || {}) };
        });
        setEditingStocks(stockMap);
        setEditingNoSizeStocks(noSizeMap);
      } else {
        setProducts([]);
      }
    }
    setIsLoadingProducts(false);
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const [dragOffsetX, setDragOffsetX] = useState<number>(0);
  const dragStartXRef = React.useRef<number>(0);
  const currentDragIdxRef = React.useRef<number | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setImageFiles((prev) => [...prev, ...files]);
    setImagePreviews((prev) => [
      ...prev,
      ...files.map((file) => URL.createObjectURL(file)),
    ]);
    e.target.value = "";
  };

  const movePhoto = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= imageFiles.length || fromIdx === toIdx) return;
    setImageFiles((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
    setImagePreviews((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
  };

  const removePhoto = (idx: number) => {
    setImageFiles((prev) => prev.filter((_, i) => i !== idx));
    setImagePreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) {
      alert('Publishable Key Supabase belum diisi di dalam file App.tsx!');
      return;
    }
    if (imageFiles.length === 0) {
      alert('Pilih minimal 1 foto produk terlebih dahulu!');
      return;
    }

    setIsSubmitting(true);
    try {
      const uploadedUrls: string[] = [];

      const compressImage = (rawFile: File): Promise<Blob | File> =>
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
              ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
              canvas.toBlob((blob) => resolve(blob || rawFile), 'image/jpeg', 0.8);
            };
            img.onerror = () => resolve(rawFile);
            img.src = ev.target?.result as string;
          };
          reader.onerror = () => resolve(rawFile);
          reader.readAsDataURL(rawFile);
        });

      for (const file of imageFiles) {
        const compressed = await compressImage(file);
        const fileName = `${Date.now()}-${Math.random()
          .toString(36)
          .substring(2)}.jpg`;

        const { error: uploadError } = await supabase.storage
          .from('product-images')
          .upload(fileName, compressed, { contentType: 'image/jpeg' });

        if (uploadError) throw uploadError;

        const { data: urlData } = supabase.storage
          .from('product-images')
          .getPublicUrl(fileName);

        uploadedUrls.push(urlData.publicUrl);
      }

      const categoryObj =
        CATEGORY_OPTIONS.find((c) => c.key === newCategory) ||
        CATEGORY_OPTIONS[0];

      const { error: insertError } = await supabase.from('products').insert([
        {
          name: newName,
          category: newCategory,
          category_label: categoryObj.label,
          price: Number(newPrice),
          original_price: newOriginalPrice ? Number(newOriginalPrice) : null,
          tag: newTag.trim() || null,
          image: uploadedUrls[0],
          images: uploadedUrls,
          description: newDescription,
          stock: (() => {
          const photoCols = Object.values(newPhotoColors)
            .map((c) => c.trim())
            .filter((c) => c && c.toLowerCase() !== 'utama');
          const cols = Array.from(new Set([...photoCols, ...customNewColors.map((c) => c.trim()).filter(Boolean)]));
          if (cols.length > 0) {
            const perCol: Record<string, StockMap> = {};
            cols.forEach((c) => {
              perCol[c] = newColorStocks[c] || { ...DEFAULT_FLAT_STOCK };
            });
            return perCol;
          }
          return newStock;
        })(),
        colors: Array.from(
          new Set([
            ...Object.values(newPhotoColors)
              .map((c) => c.trim())
              .filter((c) => c && c.toLowerCase() !== 'utama'),
            ...customNewColors.map((c) => c.trim()).filter(Boolean),
          ])
        ),
        no_size_stock: (() => {
          if (!newHideSize) return { _enabled: false };
          const photoCols = Object.values(newPhotoColors)
            .map((c) => c.trim())
            .filter((c) => c && c.toLowerCase() !== 'utama');
          const cols = Array.from(new Set([...photoCols, ...customNewColors.map((c) => c.trim()).filter(Boolean)]));
          if (cols.length > 0) {
            return cols.reduce(
              (acc, c) => ({ ...acc, [c]: Math.max(0, Number(newNoSizeColorStocks[c] ?? 0)) }),
              { _enabled: true } as Record<string, any>
            );
          }
          return { _enabled: true, default: Math.max(0, Number(newNoSizeStock) || 0) };
        })(),
        color_images: Object.entries(newPhotoColors).reduce((acc, [idxStr, col]) => {
          const url = uploadedUrls[Number(idxStr)];
          const cleanCol = col.trim();
          if (cleanCol && url) acc[cleanCol] = url;
          return acc;
        }, {} as Record<string, string>),
        },
      ]);

      if (insertError) throw insertError;

      setNewName('');
      setNewPrice('');
      setNewOriginalPrice('');
      setNewTag('');
      setNewDescription('');
      setNewPhotoColors({});
      setNewStock({ XS: -1, S: 5, M: 10, L: 10, XL: 5, XXL: -1 });
      setNewColorStocks({});
      setNewHideSize(false);
      setNewNoSizeStock(10);
      setNewNoSizeColorStocks({});
      setSelectedNewColor('');
      setCustomNewColors([]);
      setCustomColorInput('');
      setImageFiles([]);
      setImagePreviews([]);
      await fetchProducts();
      alert(
        `Produk & ${uploadedUrls.length} foto slide berhasil ditambahkan!`
      );
    } catch (err: any) {
      alert('Gagal upload produk: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const persistStockAuto = async (productId: string, payload: { stock?: any; no_size_stock?: any }) => {
    if (!supabase) return;
    setSavingStockId(productId);
    const { error } = await supabase
      .from('products')
      .update(payload)
      .eq('id', productId);
    setSavingStockId(null);
    if (error) {
      alert('Gagal auto-save stok: ' + error.message);
    } else {
      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? { ...p, ...payload } : p))
      );
      setAutoSavedStockId(productId);
      setTimeout(() => {
        setAutoSavedStockId((cur) => (cur === productId ? null : cur));
      }, 1800);
    }
  };

  const triggerAutoSaveNoSize = (productId: string, draftNoSize: any) => {
    if (stockSaveTimersRef.current[productId]) {
      clearTimeout(stockSaveTimersRef.current[productId]);
    }
    stockSaveTimersRef.current[productId] = setTimeout(() => {
      const latestProd = productsRef.current.find((p) => p.id === productId);
      const latestNss =
        latestProd?.no_size_stock && typeof latestProd.no_size_stock === 'object'
          ? latestProd.no_size_stock
          : {};
      const mergedNoSize = {
        ...latestNss,
        ...draftNoSize,
        _enabled: true,
        _sold_out: Boolean((latestNss as any)._sold_out),
        ...(latestNss && (latestNss as any)._sold_out_colors
          ? { _sold_out_colors: (latestNss as any)._sold_out_colors }
          : {}),
      };
      persistStockAuto(productId, { no_size_stock: mergedNoSize });
    }, 450);
  };

  const triggerAutoSaveSized = (productId: string, nextStock: any) => {
    if (stockSaveTimersRef.current[productId]) {
      clearTimeout(stockSaveTimersRef.current[productId]);
    }
    stockSaveTimersRef.current[productId] = setTimeout(() => {
      persistStockAuto(productId, { stock: nextStock });
    }, 450);
  };

  const getResolvedFlashEndIso = () => {
    if (flashSaleEndsAtInput) {
      const parsed = new Date(flashSaleEndsAtInput);
      if (!Number.isNaN(parsed.getTime())) return parsed.toISOString();
    }
    if (activeFlashEndsAt) return activeFlashEndsAt;
    return new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  };

  const calcFakeOriginalFromDiscount = (normalPrice: number, pctRaw: number) => {
    const pct = Math.min(95, Math.max(0, pctRaw));
    if (pct <= 0) return normalPrice;
    const raw = normalPrice / (1 - pct / 100);
    const rounded = Math.round(raw / 1000) * 1000;
    return rounded > normalPrice ? rounded : normalPrice + 1000;
  };

  const handleToggleFlashSaleItem = async (item: Product, enable: boolean) => {
    if (!supabase) return;
    const baseNss =
      item.no_size_stock && typeof item.no_size_stock === 'object'
        ? { ...item.no_size_stock }
        : {};
    const draftRaw = flashSaleDraftPrices[item.id];
    const parsedDraft = draftRaw !== undefined ? Number(draftRaw) : 0;
    const existingFakeOrig = Number((baseNss as any)._flash_sale?.fake_original_price) || 0;
    const defaultPct = Math.min(95, Math.max(1, Number(bulkFlashDiscount) || 20));
    const fakeOriginalPrice =
      parsedDraft > item.price
        ? parsedDraft
        : existingFakeOrig > item.price
        ? existingFakeOrig
        : calcFakeOriginalFromDiscount(item.price, defaultPct);
    const discountPct =
      fakeOriginalPrice > item.price
        ? Math.round(((fakeOriginalPrice - item.price) / fakeOriginalPrice) * 100)
        : 0;

    const nextNss = {
      ...baseNss,
      _flash_sale: {
        active: enable,
        price: item.price,
        fake_original_price: fakeOriginalPrice,
        discount_pct: discountPct,
        ends_at: getResolvedFlashEndIso(),
      },
    };

    setSavingFlashSaleId(item.id);
    const { error } = await supabase
      .from('products')
      .update({ no_size_stock: nextNss })
      .eq('id', item.id);
    setSavingFlashSaleId(null);

    if (error) {
      alert('Gagal update Flash Sale: ' + error.message);
    } else {
      setProducts((prev) =>
        prev.map((p) => (p.id === item.id ? { ...p, no_size_stock: nextNss } : p))
      );
      if (enable) {
        setFlashSaleDraftPrices((prev) => ({ ...prev, [item.id]: String(fakeOriginalPrice) }));
        setFlashSaleDraftDiscounts((prev) => ({ ...prev, [item.id]: String(discountPct) }));
      }
    }
  };

  const handleSaveFlashSalePrice = async (item: Product) => {
    if (!supabase) return;
    const rawVal = flashSaleDraftPrices[item.id];
    const fakeOriginalPrice = Number(rawVal);
    if (!fakeOriginalPrice || fakeOriginalPrice <= item.price) {
      alert('Harga coret harus lebih besar dari harga jual (' + formatRupiah(item.price) + ').');
      return;
    }
    const discountPct = Math.round(((fakeOriginalPrice - item.price) / fakeOriginalPrice) * 100);
    const baseNss =
      item.no_size_stock && typeof item.no_size_stock === 'object'
        ? { ...item.no_size_stock }
        : {};
    const nextNss = {
      ...baseNss,
      _flash_sale: {
        active: true,
        price: item.price,
        fake_original_price: fakeOriginalPrice,
        discount_pct: discountPct,
        ends_at: getResolvedFlashEndIso(),
      },
    };

    setSavingFlashSaleId(item.id);
    const { error } = await supabase
      .from('products')
      .update({ no_size_stock: nextNss })
      .eq('id', item.id);
    setSavingFlashSaleId(null);

    if (error) {
      alert('Gagal menyimpan diskon tampilan: ' + error.message);
    } else {
      setProducts((prev) =>
        prev.map((p) => (p.id === item.id ? { ...p, no_size_stock: nextNss } : p))
      );
    }
  };

  const handleSaveFlashSaleTimer = async (overrideIso?: string) => {
    if (!supabase) return;
    const endIso = overrideIso || getResolvedFlashEndIso();
    if (overrideIso) {
      const dt = new Date(overrideIso);
      const pad = (n: number) => String(n).padStart(2, '0');
      setFlashSaleEndsAtInput(
        `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`
      );
    }
    if (flashSaleItems.length === 0) {
      alert('Timer siap! Centang minimal 1 produk di bawah untuk mengaktifkan strip Flash Sale.');
      return;
    }
    setSavingFlashTimer(true);
    const updates = await Promise.all(
      flashSaleItems.map(async (item) => {
        const baseNss =
          item.no_size_stock && typeof item.no_size_stock === 'object'
            ? { ...item.no_size_stock }
            : {};
        const pct =
          item.fakeOriginalPrice > item.price
            ? Math.round(((item.fakeOriginalPrice - item.price) / item.fakeOriginalPrice) * 100)
            : 0;
        const nextNss = {
          ...baseNss,
          _flash_sale: {
            active: true,
            price: item.price,
            fake_original_price: item.fakeOriginalPrice,
            discount_pct: pct,
            ends_at: endIso,
          },
        };
        const { error } = await supabase
          .from('products')
          .update({ no_size_stock: nextNss })
          .eq('id', item.id);
        return { id: item.id, nextNss, error };
      })
    );
    setSavingFlashTimer(false);
    const failed = updates.find((u) => u.error);
    if (failed?.error) {
      alert('Gagal update timer: ' + failed.error.message);
    } else {
      setProducts((prev) =>
        prev.map((p) => {
          const found = updates.find((u) => u.id === p.id);
          return found ? { ...p, no_size_stock: found.nextNss } : p;
        })
      );
    }
  };

  const handleToggleStorePause = async (nextPaused: boolean) => {
    if (!supabase) return;
    if (products.length === 0) {
      alert('Minimal harus ada 1 produk di database untuk menyimpan status website.');
      return;
    }
    const finalMsg =
      storePauseDraftMsg.trim() ||
      'Toko sedang update katalog & stok sebentar. Silakan kembali beberapa saat lagi!';

    setSavingStorePause(true);
    if (nextPaused) {
      const target =
        products.find(
          (p) =>
            p.no_size_stock &&
            typeof p.no_size_stock === 'object' &&
            (p.no_size_stock as any)._store_paused
        ) || products[0];
      const baseNss =
        target.no_size_stock && typeof target.no_size_stock === 'object'
          ? { ...target.no_size_stock }
          : {};
      const nextNss = {
        ...baseNss,
        _store_paused: {
          paused: true,
          message: finalMsg,
        },
      };
      const { error } = await supabase
        .from('products')
        .update({ no_size_stock: nextNss })
        .eq('id', target.id);
      setSavingStorePause(false);
      if (error) {
        alert('Gagal pause website: ' + error.message);
      } else {
        setProducts((prev) =>
          prev.map((p) => (p.id === target.id ? { ...p, no_size_stock: nextNss } : p))
        );
      }
    } else {
      const flagged = products.filter(
        (p) =>
          p.no_size_stock &&
          typeof p.no_size_stock === 'object' &&
          (p.no_size_stock as any)._store_paused
      );
      const targets = flagged.length > 0 ? flagged : [products[0]];
      const updates = await Promise.all(
        targets.map(async (target) => {
          const baseNss =
            target.no_size_stock && typeof target.no_size_stock === 'object'
              ? { ...target.no_size_stock }
              : {};
          const nextNss = {
            ...baseNss,
            _store_paused: {
              paused: false,
              message: finalMsg,
            },
          };
          const { error } = await supabase
            .from('products')
            .update({ no_size_stock: nextNss })
            .eq('id', target.id);
          return { id: target.id, nextNss, error };
        })
      );
      setSavingStorePause(false);
      const failed = updates.find((u) => u.error);
      if (failed?.error) {
        alert('Gagal mengaktifkan website: ' + failed.error.message);
      } else {
        setProducts((prev) =>
          prev.map((p) => {
            const found = updates.find((u) => u.id === p.id);
            return found ? { ...p, no_size_stock: found.nextNss } : p;
          })
        );
      }
    }
  };

  const handleApplyBulkFlashDiscount = async () => {
    const pct = Math.min(95, Math.max(1, Number(bulkFlashDiscount) || 0));
    if (!pct) {
      alert('Masukkan persentase diskon 1% - 95%.');
      return;
    }
    const nextFakePrices: Record<string, string> = {};
    const nextDiscounts: Record<string, string> = {};
    products.forEach((p) => {
      nextDiscounts[p.id] = String(pct);
      nextFakePrices[p.id] = String(calcFakeOriginalFromDiscount(p.price, pct));
    });
    setFlashSaleDraftDiscounts((prev) => ({ ...prev, ...nextDiscounts }));
    setFlashSaleDraftPrices((prev) => ({ ...prev, ...nextFakePrices }));

    if (!supabase || flashSaleItems.length === 0) return;
    setSavingBulkDiscount(true);
    const endIso = getResolvedFlashEndIso();
    const updates = await Promise.all(
      flashSaleItems.map(async (item) => {
        const fakeOriginalPrice = calcFakeOriginalFromDiscount(item.price, pct);
        const baseNss =
          item.no_size_stock && typeof item.no_size_stock === 'object'
            ? { ...item.no_size_stock }
            : {};
        const nextNss = {
          ...baseNss,
          _flash_sale: {
            active: true,
            price: item.price,
            fake_original_price: fakeOriginalPrice,
            discount_pct: pct,
            ends_at: endIso,
          },
        };
        const { error } = await supabase
          .from('products')
          .update({ no_size_stock: nextNss })
          .eq('id', item.id);
        return { id: item.id, nextNss, error };
      })
    );
    setSavingBulkDiscount(false);
    const failed = updates.find((u) => u.error);
    if (failed?.error) {
      alert('Gagal menerapkan diskon massal: ' + failed.error.message);
    } else {
      setProducts((prev) =>
        prev.map((p) => {
          const found = updates.find((u) => u.id === p.id);
          return found ? { ...p, no_size_stock: found.nextNss } : p;
        })
      );
    }
  };

  const handleToggleSoldOut = async (item: Product) => {
    if (!supabase) return;
    const nextSoldOut = !isManualSoldOut(item);
    const nextNoSize = {
      ...(item.no_size_stock && typeof item.no_size_stock === 'object' ? item.no_size_stock : {}),
      _sold_out: nextSoldOut,
    };
    setSavingStockId(item.id);
    const { error } = await supabase
      .from('products')
      .update({ no_size_stock: nextNoSize })
      .eq('id', item.id);
    setSavingStockId(null);
    if (error) {
      alert('Gagal mengubah status Sold Out: ' + error.message);
    } else {
      setProducts((prev) =>
        prev.map((p) => (p.id === item.id ? { ...p, no_size_stock: nextNoSize } : p))
      );
      setEditingNoSizeStocks((prev) => ({ ...prev, [item.id]: nextNoSize }));
    }
  };

  const handleToggleColorSoldOut = async (item: Product, color: string) => {
    if (!supabase || !color) return;
    const baseNss =
      item.no_size_stock && typeof item.no_size_stock === 'object' ? item.no_size_stock : {};
    const prevMap =
      (baseNss as any)._sold_out_colors && typeof (baseNss as any)._sold_out_colors === 'object'
        ? { ...(baseNss as any)._sold_out_colors }
        : {};
    const nextVal = !isColorManualSoldOut(item, color);
    prevMap[color] = nextVal;
    const nextNoSize = {
      ...baseNss,
      _sold_out_colors: prevMap,
    };
    setSavingStockId(item.id);
    const { error } = await supabase
      .from('products')
      .update({ no_size_stock: nextNoSize })
      .eq('id', item.id);
    setSavingStockId(null);
    if (error) {
      alert('Gagal mengubah status Sold Out warna: ' + error.message);
    } else {
      setProducts((prev) =>
        prev.map((p) => (p.id === item.id ? { ...p, no_size_stock: nextNoSize } : p))
      );
      setEditingNoSizeStocks((prev) => ({ ...prev, [item.id]: nextNoSize }));
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!supabase) return;
    const confirmDelete = window.confirm(`Yakin mau hapus "${name}"?`);
    if (!confirmDelete) return;

    const target = products.find((p) => p.id === id);
    if (target) {
      const urls = [
      target.image,
      ...(target.images || []),
      ...Object.values((target as any).color_images || {}),
    ].filter(Boolean) as string[];
    const paths = Array.from(
      new Set(
        urls
          .map((u) => u.split('/product-images/')[1]?.split('?')[0])
          .filter(Boolean)
      )
    );

    const prevProducts = products;
    setProducts((prev) => prev.filter((p) => p.id !== id));
    setCart((prev) => prev.filter((c) => c.id !== id));

    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) {
      setProducts(prevProducts);
      alert('Gagal menghapus: ' + error.message);
    } else if (paths.length) {
      void supabase.storage.from('product-images').remove(paths);
    }
  };
  };

  const baseFilteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchCategory =
        selectedCategory === 'all' || product.category === selectedCategory;
      const matchSearch =
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCategory && matchSearch;
    });
  }, [products, selectedCategory, searchQuery]);

  const isItemSoldOutForSort = (product: Product): boolean => {
    if (isManualSoldOut(product)) return true;
    const colors = Array.isArray(product.colors) ? product.colors.filter(Boolean) : [];
    if (isNoSizeProduct(product)) {
      if (colors.length > 0) {
        return colors.every(
          (c) => isColorManualSoldOut(product, c) || getNoSizeStockCount(product, c) <= 0
        );
      }
      return getNoSizeStockCount(product) <= 0;
    }
    if (colors.length > 0) {
      return colors.every((c) => {
        if (isColorManualSoldOut(product, c)) return true;
        const cs = getStockForColor(product.stock, c);
        const vis = SIZES.filter((sz) => isSizeVisible(cs, sz));
        const total = vis.reduce((sum, sz) => sum + Math.max(0, Number(cs[sz]) || 0), 0);
        return total <= 0;
      });
    }
    const cs = getStockForColor(product.stock);
    const vis = SIZES.filter((sz) => isSizeVisible(cs, sz));
    const total = vis.reduce((sum, sz) => sum + Math.max(0, Number(cs[sz]) || 0), 0);
    return total <= 0;
  };

  const filteredProducts = useMemo(() => {
    const list =
      flashSaleItems.length === 0 || flashCountdown.expired
        ? baseFilteredProducts
        : (() => {
            const activeFlashIds = new Set(flashSaleItems.map((item) => item.id));
            return baseFilteredProducts.filter((p) => !activeFlashIds.has(p.id));
          })();
    return [...list].sort(
      (a, b) => Number(isItemSoldOutForSort(a)) - Number(isItemSoldOutForSort(b))
    );
  }, [baseFilteredProducts, flashSaleItems, flashCountdown.expired]);

  const getActiveSizeForProduct = (product: Product): SizeKey => {
    const cStock = getStockForColor(product.stock, selectedColors[product.id]);
    const vis = SIZES.filter((sz) => isSizeVisible(cStock, sz));
    const chosen = selectedSizes[product.id];
    if (chosen && vis.includes(chosen) && (cStock[chosen] ?? 0) > 0) return chosen;
    const firstAvailable = vis.find((sz) => (cStock[sz] ?? 0) > 0);
    return (chosen && vis.includes(chosen) ? chosen : undefined) || firstAvailable || vis[0] || 'M';
  };

  const selectedCart = cart.filter((item) => item.selected !== false);
  const selectedCount = selectedCart.reduce((sum, item) => sum + item.quantity, 0);
  const allCartSelected = cart.length > 0 && cart.every((item) => item.selected !== false);

  const addToCart = (product: Product, customSize?: SizeKey, customColor?: string, openDrawer = false, customQty: number = 1) => {
    if (isManualSoldOut(product)) {
      alert(`Maaf, ${product.name} sedang Sold Out.`);
      return;
    }
    const noSize = isNoSizeProduct(product);
    const size = noSize ? ('' as SizeKey) : (customSize || getActiveSizeForProduct(product));
    const color = customColor !== undefined ? customColor : (selectedColors[product.id] || product.colors?.[0] || '');
    if ((product.colors?.length ?? 0) > 0 && !color) {
      alert('Silakan pilih varian / warna terlebih dahulu.');
      return;
    }
    const availableStock = noSize
      ? getNoSizeStockCount(product, color)
      : (getStockForColor(product.stock, color)[size] ?? 0);
    const addQty = Math.max(1, Math.floor(customQty || 1));
    if (availableStock <= 0) {
      alert(`Maaf, stok ${product.name}${noSize ? '' : ' ukuran ' + size} sedang habis.`);
      return;
    }
    setCart((prev) => {
      const existing = prev.find((i) => i.id === product.id && i.size === size && (i.color || '') === color);
      const currentQty = existing ? existing.quantity : 0;
      if (currentQty + addQty > availableStock) {
        alert(`Stok hanya tersisa ${availableStock} pcs.`);
        return prev;
      }
      if (existing) {
        return prev.map((i) =>
          i.id === product.id && i.size === size && (i.color || '') === color
            ? { ...i, quantity: i.quantity + addQty, selected: true }
            : i
        );
      }
      return [...prev, { ...product, size, color, quantity: addQty, selected: true }];
    });
    const variantLabel = [size, color].filter(Boolean).join(', ');
    if (openDrawer) {
      setIsCartOpen(true);
    } else {
      setCartToast(`${product.name}${variantLabel ? ` (${variantLabel})` : ''} masuk keranjang`);
      setTimeout(() => setCartToast(''), 2500);
    }
  };

  const buyNow = (product: Product, customSize?: SizeKey, customColor?: string, customQty: number = 1) => {
    addToCart(product, customSize, customColor, true, customQty);
  };

  const toggleCartItem = (id: string, size: SizeKey, color = '') => {
    setCart((prev) =>
      prev.map((item) =>
        item.id === id && item.size === size && (item.color || '') === color
          ? { ...item, selected: item.selected === false ? true : false }
          : item
      )
    );
  };

  const toggleSelectAllCart = () => {
    const nextState = !allCartSelected;
    setCart((prev) => prev.map((item) => ({ ...item, selected: nextState })));
  };

  const updateQuantity = (id: string, size: SizeKey, delta: number, color = '') => {
    const targetProduct = products.find((p) => p.id === id);
    const maxStock = targetProduct
      ? isNoSizeProduct(targetProduct)
        ? getNoSizeStockCount(targetProduct, color)
        : (getStockForColor(targetProduct.stock, color)[size] ?? 99)
      : 99;
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id === id && item.size === size && (item.color || '') === color) {
            const nextQty = item.quantity + delta;
          if (nextQty <= 0) {
            return { ...item, quantity: 0 };
          }
          if (delta > 0) {
            const colorSoldOut = Boolean(
              targetProduct &&
                (isManualSoldOut(targetProduct) || isColorManualSoldOut(targetProduct, color))
            );
            const safeMax = colorSoldOut ? 0 : Math.max(0, maxStock);
            if (nextQty > safeMax) {
              alert(`Stok tersisa ${safeMax} pcs.`);
              return item;
            }
          }
          return { ...item, quantity: nextQty };
          }
          return item;
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const handleProofFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('File harus berupa gambar screenshot bukti transfer.');
      e.target.value = '';
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      alert('Ukuran file gambar maksimal 4 MB.');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = async () => {
        if (img.width < 220 || img.height < 220) {
          alert('Resolusi gambar terlalu kecil. Upload screenshot bukti pembayaran asli yang jelas.');
          setProofPreview('');
          setVerifiedProofTotal(null);
          return;
        }
        if (img.width > img.height * 1.35) {
          alert('Format gambar tidak valid. Upload screenshot bukti transfer vertikal (portrait) dari aplikasi m-banking/e-wallet.');
          setProofPreview('');
          setVerifiedProofTotal(null);
          return;
        }
        let dataUrl = String(reader.result || '');
        if (['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
          const maxW = 1000;
          const scale = img.width > maxW ? maxW / img.width : 1;
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
          dataUrl = canvas.toDataURL(file.type, 0.75);
        }

        setIsScanningProof(true);
        setProofPreview('');
        setVerifiedProofTotal(null);
        try {
          const result = await Tesseract.recognize(dataUrl, 'eng');
          const rawText = result.data.text || '';
          const cleaned = rawText
            .replace(/([.,]00)(?!\d)/g, '')
            .replace(/(?<=\d)[Oo](?=\d)/g, '0')
            .replace(/(?<=\d)[Il|](?=\d)/g, '1')
            .replace(/(\d)[.,\s]+(?=\d)/g, '$1');
          const numbers = cleaned.match(/\d+/g) || [];
          const expected = String(Math.round(total));
          const isMatch = numbers.some(
            (n) => n === expected || (n.length <= expected.length + 2 && n.endsWith(expected))
          );
          if (!isMatch) {
            alert('Bukti pembayaran tidak dapat diverifikasi. Pastikan gambar yang diupload jelas dan tidak terpotong, lalu coba lagi.');
            setProofPreview('');
            setVerifiedProofTotal(null);
            return;
          }
          const lowerRaw = rawText.toLowerCase();
          const receiptKeywords = [
            'berhasil', 'sukses', 'lunas', 'selesai', 'success', 'completed', 'paid',
            'qris', 'pembayaran', 'transaksi', 'transfer', 'payment', 'merchant',
            'penerima', 'referensi', 'rrn', 'nns', 'nominal', 'total bayar', 'total pembayaran',
            'gopay', 'ovo', 'dana', 'shopeepay', 'linkaja', 'bca', 'bri', 'bni',
            'mandiri', 'bsi', 'cimb', 'seabank', 'jago', 'blu', 'livin', 'brimo', 'permata'
          ];
          const matchedKeywords = receiptKeywords.filter((kw) => lowerRaw.includes(kw));
          if (matchedKeywords.length < 2) {
            alert('Bukti pembayaran tidak dapat diverifikasi. Pastikan gambar yang diupload jelas dan tidak terpotong, lalu coba lagi.');
            setProofPreview('');
            setVerifiedProofTotal(null);
            return;
          }
          const proofCanvas = document.createElement('canvas');
      const maxProofDim = 900;
      const proofScale = Math.min(1, maxProofDim / Math.max(img.width, img.height));
      proofCanvas.width = Math.round(img.width * proofScale);
      proofCanvas.height = Math.round(img.height * proofScale);
      const proofCtx = proofCanvas.getContext('2d');
      if (proofCtx) {
        proofCtx.fillStyle = '#FFFFFF';
        proofCtx.fillRect(0, 0, proofCanvas.width, proofCanvas.height);
        proofCtx.drawImage(img, 0, 0, proofCanvas.width, proofCanvas.height);
        setProofPreview(proofCanvas.toDataURL('image/jpeg', 0.72));
      } else {
        setProofPreview(dataUrl);
      }
          setVerifiedProofTotal(total);
        } catch {
          alert('Gagal membaca gambar bukti transfer. Coba upload ulang screenshot yang lebih jelas.');
          setProofPreview('');
          setVerifiedProofTotal(null);
        } finally {
          setIsScanningProof(false);
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const handleOpenQris = () => {
    if (!selectedDest || !selectedShipping) { alert('Pilih kecamatan / kelurahan tujuan pengiriman terlebih dahulu.'); return; }
    if (!customerAddress.trim() || customerAddress.trim().length < 8) {
      alert('Isi detail alamat lengkap pengiriman (nama jalan, nomor rumah / RT RW / patokan) minimal 8 karakter.');
      return;
    }
    const isJaboDest = /(JAKARTA|BOGOR|DEPOK|TANGERANG|BEKASI)/i.test(`${selectedDest.city_name} ${selectedDest.label}`);
    const nonJaboCities = /\b(BANDUNG|CIMAHI|SUMEDANG|GARUT|TASIKMALAYA|CIREBON|SUKABUMI|CIANJUR|KARAWANG|PURWAKARTA|SUBANG|INDRAMAYU|MAJALENGKA|KUNINGAN|SERANG|CILEGON|PANDEGLANG|LEBAK|SEMARANG|SOLO|SURAKARTA|YOGYAKARTA|JOGJA|SLEMAN|BANTUL|MAGELANG|TEGAL|PEKALONGAN|PURWOKERTO|CILACAP|SURABAYA|MALANG|SIDOARJO|GRESIK|MOJOKERTO|KEDIRI|BLITAR|JEMBER|BANYUWANGI|MADIUN|PASURUAN|PROBOLINGGO|DENPASAR|BALI|BADUNG|GIANYAR|MATARAM|LOMBOK|MEDAN|BINJAI|DELI SERDANG|PEMATANGSIANTAR|PADANG|BUKITTINGGI|PEKANBARU|DUMAI|BATAM|TANJUNGPINANG|PALEMBANG|JAMBI|BENGKULU|LAMPUNG|BANDAR LAMPUNG|PONTIANAK|SINGKAWANG|BANJARMASIN|BANJARBARU|BALIKPAPAN|SAMARINDA|PALANGKARAYA|TARAKAN|MAKASSAR|GOWA|MANADO|BITUNG|PALU|KENDARI|GORONTALO|AMBON|TERNATE|JAYAPURA|SORONG|MANOKWARI)\b/i;
    if (isJaboDest && nonJaboCities.test(customerAddress)) {
      alert('Detail alamat lengkap tidak sesuai dengan wilayah tujuan Jabodetabek. Silakan klik "Ganti Wilayah" dan pilih kota/kecamatan tujuan yang sesuai.');
      return;
    }
    if (selectedCart.length === 0) {
      alert('Pilih minimal 1 barang di keranjang untuk di-checkout.');
      return;
    }
    if (!customerName.trim() || !customerPhone.trim() || !customerAddress.trim()) {
      alert('Mohon lengkapi Nama, No. HP/WhatsApp, dan Alamat pengiriman terlebih dahulu.');
      return;
    }
    setOrderSuccess(null);
    setProofPreview('');
    setIsQrisOpen(true);
  };

  const handleConfirmQrisOrder = async () => {
    if (verifiedProofTotal !== total) {
      alert('Total tagihan berubah. Silakan upload ulang bukti transfer sesuai total terbaru.');
      setProofPreview('');
      setVerifiedProofTotal(null);
      return;
    }
    if (selectedCart.length === 0) {
      alert('Pilih minimal 1 barang untuk dibayar.');
      return;
    }
    if (!proofPreview) {
      alert('Mohon upload foto bukti transfer terlebih dahulu.');
      return;
    }
    setIsConfirmingOrder(true);
    const orderCode = 'WS-' + Date.now().toString().slice(-6);
    const orderItems = selectedCart.map((i) => ({
      id: i.id, name: i.name, size: i.size, color: i.color || '', quantity: i.quantity, price: i.price
    }));
    const finalTotal = total;

    try {
      if (supabase) {
        const lastOrderTs = Number(localStorage.getItem('ws_last_order_ts') || '0');
      if (Date.now() - lastOrderTs < 15000) {
        alert('Tunggu 15 detik sebelum membuat pesanan baru.');
        return;
      }
      localStorage.setItem('ws_last_order_ts', String(Date.now()));
      await supabase.from('orders').insert([{
          order_code: orderCode,
          shipping_estimate: selectedShipping ? `${selectedShipping.courier} ${selectedShipping.service} (${formatRupiah(selectedShipping.cost)} • Est. ${selectedShipping.etd})` : 'Estimasi dikirim dalam 1x24 jam setelah konfirmasi',
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim(),
          customer_address: selectedDest ? `${customerAddress.trim()} — ${selectedDest.label}` : customerAddress.trim(),
          items: orderItems,
          subtotal,
          discount: promoApplied ? discount : 0,
          total: finalTotal,
          promo_code: promoApplied ? 'OFFICIALWS' : null,
          proof_url: proofPreview,
          status: 'pending',
        }]);
        const latestStockById: Record<string, any> = {};
    const latestNoSizeById: Record<string, any> = {};
    if (supabase && selectedCart.length > 0) {
      const uniqueIds = Array.from(new Set(selectedCart.map((i) => i.id)));
      const { data: freshRows, error: freshErr } = await supabase
        .from('products')
        .select('id, stock, no_size_stock')
        .in('id', uniqueIds);
      if (!freshErr && freshRows) {
        freshRows.forEach((row: any) => {
          latestStockById[row.id] = normalizeStock(row.stock);
          latestNoSizeById[row.id] = row.no_size_stock && typeof row.no_size_stock === 'object' ? row.no_size_stock : {};
        });
      }
    }

    const stockChanges: Record<string, any> = {};
    const noSizeChanges: Record<string, any> = {};
    for (const item of selectedCart) {
      const prod = products.find((p) => p.id === item.id);
      if (!prod) continue;
      if (isNoSizeProduct(prod)) {
        const baseNoSize = latestNoSizeById[item.id] ?? prod.no_size_stock ?? { _enabled: true, default: 0 };
        if (!noSizeChanges[item.id]) {
          noSizeChanges[item.id] = JSON.parse(JSON.stringify(baseNoSize));
        }
        const cols = Array.isArray(prod.colors) ? prod.colors.filter(Boolean) : [];
        if (cols.length > 0 && item.color) {
          const cKey =
            Object.keys(noSizeChanges[item.id]).find(
              (k) => k !== '_enabled' && k !== 'default' && k.trim().toLowerCase() === item.color!.trim().toLowerCase()
            ) || item.color;
          const cur = Number(noSizeChanges[item.id][cKey]) || 0;
          if (cur < item.quantity) {
            alert(cur <= 0 ? `Maaf, stok ${item.name} (${item.color}) baru saja habis!` : `Maaf, sisa stok ${item.name} (${item.color}) tinggal ${cur} pcs.`);
            await fetchProducts();
            return;
          }
          noSizeChanges[item.id][cKey] = Math.max(0, cur - item.quantity);
        } else {
          const cur = Number(noSizeChanges[item.id].default) || 0;
          if (cur < item.quantity) {
            alert(cur <= 0 ? `Maaf, stok ${item.name} baru saja habis!` : `Maaf, sisa stok ${item.name} tinggal ${cur} pcs.`);
            await fetchProducts();
            return;
          }
          noSizeChanges[item.id].default = Math.max(0, cur - item.quantity);
        }
        continue;
      }

      const baseStock = latestStockById[item.id] ?? prod.stock ?? {};
      if (!stockChanges[item.id]) {
        stockChanges[item.id] = JSON.parse(JSON.stringify(baseStock));
      }
      if (isPerColorStock(stockChanges[item.id]) && item.color) {
        const cKey =
          Object.keys(stockChanges[item.id]).find(
            (k) => k.trim().toLowerCase() === item.color!.trim().toLowerCase()
          ) || item.color;
        if (!stockChanges[item.id][cKey]) {
          stockChanges[item.id][cKey] = { XS: -1, S: 0, M: 0, L: 0, XL: 0, XXL: -1 };
        }
        const cur = stockChanges[item.id][cKey][item.size] ?? 0;
        if (cur < item.quantity) {
          alert(
            cur <= 0
              ? `Maaf, stok ${item.name} (${item.color} - ${item.size}) baru saja habis dibeli orang lain!`
              : `Maaf, sisa stok ${item.name} (${item.color} - ${item.size}) tinggal ${cur} pcs.`
          );
          await fetchProducts();
          return;
        }
        stockChanges[item.id][cKey][item.size] = Math.max(0, cur - item.quantity);
      } else {
        const cur = stockChanges[item.id][item.size] ?? 0;
        if (cur < item.quantity) {
          alert(
            cur <= 0
              ? `Maaf, stok ${item.name} (${item.size}) baru saja habis dibeli orang lain!`
              : `Maaf, sisa stok ${item.name} (${item.size}) tinggal ${cur} pcs.`
          );
          await fetchProducts();
          return;
        }
        stockChanges[item.id][item.size] = Math.max(0, cur - item.quantity);
      }
    }
        for (const [prodId, nextStock] of Object.entries(stockChanges)) {
          await supabase.from('products').update({ stock: nextStock }).eq('id', prodId);
        }
        for (const [prodId, nextNoSize] of Object.entries(noSizeChanges)) {
          await supabase.from('products').update({ no_size_stock: nextNoSize }).eq('id', prodId);
        }
        setProducts((prev) =>
          prev.map((p) => ({
            ...p,
            ...(stockChanges[p.id] ? { stock: stockChanges[p.id] } : {}),
            ...(noSizeChanges[p.id] ? { no_size_stock: noSizeChanges[p.id] } : {}),
          }))
        );
      }

      await fetch('/api/notify-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: orderCode,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerAddress: customerAddress.trim(),
          items: orderItems,
          subtotal,
          discount: promoApplied ? discount : 0,
          total: finalTotal,
          promoCode: promoApplied ? 'OFFICIALWS' : '',
          proofBase64: proofPreview,
        }),
      });

      setOrderSuccess({ id: orderCode, total: finalTotal });
      setMyOrderCodes((prev) => {
        const next = [orderCode, ...prev.filter((c) => c !== orderCode)];
        try { localStorage.setItem('ws_my_order_codes', JSON.stringify(next)); } catch {}
        return next;
      });
      setCart((prev) => prev.filter((item) => item.selected === false));
      setPromoInput('');
      setPromoApplied(false);
      setIsCartOpen(false);
    } catch (err) {
      console.error(err);
      alert('Terjadi kendala saat mengirim pesanan. Coba klik lagi ya.');
    } finally {
      setIsConfirmingOrder(false);
    }
  };

  const subtotal = selectedCart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const discount = promoApplied ? Math.round(subtotal * 0.05) : 0;
  const totalCartWeight = Math.max(1000, Math.ceil((selectedCart.reduce((sum, item) => sum + item.quantity, 0) * 300) / 1000) * 1000);
  const shippingCost = selectedShipping ? selectedShipping.cost : 0;
  const total = (subtotal - discount) + shippingCost;

  useEffect(() => {
    if (!selectedDest) {
      setShippingOptions([]);
      setSelectedShipping(null);
      setShippingError('');
      return;
    }
    const isJabo = /(JAKARTA|BOGOR|DEPOK|TANGERANG|BEKASI)/i.test(`${selectedDest.city_name} ${selectedDest.label}`);
    if (isJabo) {
      const flatOpt = [{
        courier: 'JABODETABEK',
        service: 'Flat Rate',
        description: 'Reguler Jabodetabek (JNE / J&T / SiCepat)',
        cost: 10000,
        etd: '1-2 hari',
        isJabodetabek: true,
      }];
      setShippingOptions(flatOpt);
      setSelectedShipping(flatOpt[0]);
      setShippingError('');
      return;
    }
    if (selectedDest.id === -999) {
      const fallbackOpt = [{
        courier: 'REGULER',
        service: 'Estimasi (Konfirmasi Admin)',
        description: 'Tarif standar luar Jabodetabek',
        cost: 20000,
        etd: '2-5 hari',
      }];
      setShippingOptions(fallbackOpt);
      setSelectedShipping(fallbackOpt[0]);
      setShippingError('Tarif estimasi luar Jabodetabek (detail kurir dikonfirmasi admin).');
      return;
    }
    const cacheKey = `${selectedDest.id}_${totalCartWeight}`;
    try {
      const saved = JSON.parse(localStorage.getItem('ws_ongkir_cache_v2') || '{}');
      if (Array.isArray(saved[cacheKey]) && saved[cacheKey].length > 0) {
        setShippingOptions(saved[cacheKey]);
        setSelectedShipping(saved[cacheKey][0]);
        setShippingError('');
        return;
      }
    } catch {}

    let cancelled = false;
    setIsLoadingShipping(true);
    setShippingError('');
    fetch(`/api/ongkir?action=cost&destination=${selectedDest.id}&weight=${totalCartWeight}&city=${encodeURIComponent(selectedDest.city_name || selectedDest.label)}`)
      .then((r) => r.json())
      .then((json) => {
        if (cancelled) return;
        const opts = Array.isArray(json.data) ? json.data : [];
        if (opts.length === 0) {
          const fallbackOpt = [{
            courier: 'REGULER',
            service: 'Estimasi (Konfirmasi Admin)',
            description: 'Tarif standar luar Jabodetabek',
            cost: 20000,
            etd: '2-5 hari',
          }];
          setShippingOptions(fallbackOpt);
          setSelectedShipping(fallbackOpt[0]);
          setIsOngkirQuotaExhausted(true);
            setShippingError('Kuota cek ongkir otomatis hari ini penuh. Silakan lanjut pemesanan via WhatsApp admin.');
        } else {
          setShippingOptions(opts);
          setSelectedShipping(opts[0]);
          try {
            const saved = JSON.parse(localStorage.getItem('ws_ongkir_cache_v2') || '{}');
            saved[cacheKey] = opts;
            localStorage.setItem('ws_ongkir_cache_v2', JSON.stringify(saved));
          } catch {}
        }
      })
      .catch(() => {
        if (!cancelled) {
          const fallbackOpt = [{
            courier: 'REGULER',
            service: 'Estimasi (Konfirmasi Admin)',
            description: 'Tarif standar luar Jabodetabek',
            cost: 20000,
            etd: '2-5 hari',
          }];
          setShippingOptions(fallbackOpt);
          setSelectedShipping(fallbackOpt[0]);
          setShippingError('Menggunakan tarif estimasi luar Jabodetabek.');
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingShipping(false);
      });
    return () => { cancelled = true; };
  }, [selectedDest, totalCartWeight]);
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleCheckoutWhatsApp = async () => {
    if (cart.length === 0) return;

    if (supabase) {
      for (const item of cart) {
        const prod = products.find((p) => p.id === item.id);
        if (prod) {
          if (isNoSizeProduct(prod)) {
            const ns = JSON.parse(JSON.stringify(prod.no_size_stock || { _enabled: true, default: 0 }));
            const cols = Array.isArray(prod.colors) ? prod.colors.filter(Boolean) : [];
            if (cols.length > 0 && item.color) {
              const cKey = Object.keys(ns).find((k) => k !== '_enabled' && k !== 'default' && k.trim().toLowerCase() === item.color!.trim().toLowerCase()) || item.color;
              ns[cKey] = Math.max(0, (Number(ns[cKey]) || 0) - item.quantity);
            } else {
              ns.default = Math.max(0, (Number(ns.default) || 0) - item.quantity);
            }
            await supabase.from('products').update({ no_size_stock: ns }).eq('id', item.id);
          } else {
            const updatedStock: StockMap = {
              ...prod.stock,
              [item.size]: Math.max(
                0,
                (prod.stock[item.size] ?? 0) - item.quantity
              ),
            };
            await supabase
              .from('products')
              .update({ stock: updatedStock })
              .eq('id', item.id);
          }
        }
      }
      await fetchProducts();
    }

    const itemLines = cart
      .map((item, idx) => {
        const meta = [item.size ? `Size ${item.size}` : '', item.color || ''].filter(Boolean).join(', ');
        return `${idx + 1}. ${item.name}${meta ? ` (${meta})` : ''} x${item.quantity} - ${formatRupiah(item.price * item.quantity)}`;
      })
      .join('%0A');

    const message =
      `Halo%20kak%2C%20Aku%20mau%20minta%20tolong%20dong%20%F0%9F%98%8A%0A%0A` +
      `${itemLines}%0A%0A` +
      `Subtotal: ${formatRupiah(subtotal)}%0A` +
      (promoApplied
        ? `Diskon Promo OFFICIALWS (5%): -${formatRupiah(discount)}%0A`
        : '') +
      `Ongkir: ${formatRupiah(Math.max(0, total - (subtotal - (promoApplied ? discount : 0))))}%0A` +
      `*Total Bayar: ${formatRupiah(total)}*%0A%0A` +
      `Nama: ${(customerName || '').trim() || '(isi nama)'}%0A` +
      `Alamat Pengiriman: ${(customerAddress || '').trim() || '(isi alamat lengkap + kecamatan/kota)'}`;

    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${message}`, '_blank');
  setPromoInput('');
  setPromoApplied(false);
  };

  if (isAdminRoute) {
    if (!isAdminLoggedIn) {
      return (
        <div className="min-h-screen bg-neutral-950 text-white flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-neutral-900 border border-neutral-800 rounded-2xl p-6 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white text-black flex items-center justify-center">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h1 className="font-bold text-lg">Admin Dashboard</h1>
                <p className="text-xs text-neutral-400">
                  {STORE_NAME_FIRST}.{STORE_NAME_SECOND}
                </p>
              </div>
            </div>

            <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!supabase) {
                setLoginError('Koneksi database belum siap.');
                return;
              }
              setAuthLoading(true);
              setLoginError('');
              const rawUser = adminEmailInput.trim() || 'admin';
              const loginEmail = rawUser.includes('@') ? rawUser : `${rawUser}@wsstore.id`;
              const { error: authErr } = await supabase.auth.signInWithPassword({
                email: loginEmail,
                password: passwordInput,
              });
              setAuthLoading(false);
              if (authErr) {
                setLoginError('Username/email atau password admin salah.');
              } else {
                if (passwordInput) { try { localStorage.setItem("ws_quick_vault_key", passwordInput); if (adminEmailInput.trim()) localStorage.setItem("ws_quick_vault_user", adminEmailInput.trim()); } catch {} } setIsAdminLoggedIn(true); setPasswordInput(''); setAdminEmailInput('');
                setPasswordInput(''); setAdminEmailInput('');
                setLoginError('');
              }
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1.5">
                Username / Email Admin
              </label>
              <input
                type="text"
                name="ws_admin_user"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                value={adminEmailInput}
                onChange={(e) => setAdminEmailInput(e.target.value)}
                placeholder="Username / Email admin..."
                className="w-full bg-zinc-50 border border-zinc-200 focus:border-zinc-900 rounded-xl px-3.5 py-2.5 text-xs text-zinc-950 placeholder:text-zinc-400 focus:outline-none"
              />
              <input
                type="text"
                name="ws_verify_code"
                autoComplete="one-time-code"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                data-lpignore="true"
                data-1p-ignore="true"
                style={{ WebkitTextSecurity: 'disc' } as React.CSSProperties}
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Masukkan password admin..."
                className="w-full bg-zinc-50 border border-zinc-200 focus:border-zinc-900 rounded-xl px-3.5 py-2.5 text-xs text-zinc-950 placeholder:text-zinc-400 focus:outline-none"
              />
              {loginError && (
                <p className="text-xs text-red-400 mt-1.5">{loginError}</p>
              )}
            </div>
            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-2.5 bg-white text-black font-semibold rounded-xl text-sm hover:bg-neutral-200 disabled:opacity-50 transition cursor-pointer"
            >
              {authLoading ? 'Memverifikasi...' : 'Masuk Dashboard'}
            </button>
          </form>

            <button
              onClick={() => {
                window.location.hash = '';
                setIsAdminRoute(false);
              }}
              className="w-full text-center text-xs text-neutral-500 hover:text-white"
            >
              ← Kembali ke Halaman Toko
            </button>
          </div>
        </div>
      );
    }

    if (adminTab === 'revenue') {
      const validOrders = (revenueOrders || []).filter((o: any) => {
        const st = String(o.status || '').toLowerCase();
        return st !== 'cancelled' && st !== 'dibatalkan' && st !== 'batal';
      });
      const completedOrders = validOrders.filter((o: any) => {
        const st = String(o.status || '').toLowerCase();
        return st === 'completed' || st === 'selesai';
      });
      const inProgressOrders = validOrders.filter((o: any) => {
        const st = String(o.status || '').toLowerCase();
        return st !== 'completed' && st !== 'selesai';
      });
      const cancelledCount = (revenueOrders || []).length - validOrders.length;

      const totalRevenue = validOrders.reduce((sum: number, o: any) => sum + (Number(o.total) || 0), 0);
      const completedRevenue = completedOrders.reduce((sum: number, o: any) => sum + (Number(o.total) || 0), 0);
      const inProgressRevenue = inProgressOrders.reduce((sum: number, o: any) => sum + (Number(o.total) || 0), 0);
      const totalPcs = validOrders.reduce((sum: number, o: any) => {
        const items = Array.isArray(o.items) ? o.items : [];
        return sum + items.reduce((s: number, it: any) => s + (Number(it.quantity) || 1), 0);
      }, 0);

      const monthlyMap: Record<string, { label: string; total: number; count: number }> = {};
      validOrders.forEach((o: any) => {
        const d = o.created_at ? new Date(o.created_at) : new Date();
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const label = d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
        if (!monthlyMap[key]) monthlyMap[key] = { label, total: 0, count: 0 };
        monthlyMap[key].total += Number(o.total) || 0;
        monthlyMap[key].count += 1;
      });
      const monthlyList = Object.entries(monthlyMap).sort((a, b) => b[0].localeCompare(a[0]));

      return (
        <div className="min-h-screen bg-[#fafafa] text-zinc-950">
          <header className="bg-white border-b border-neutral-200 sticky top-0 z-20">
          <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-black tracking-tight text-lg">
                {STORE_NAME_FIRST}
                <span className="text-neutral-400">.</span>
                {STORE_NAME_SECOND}
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 bg-black text-white rounded-full">
                ADMIN
              </span>
            </div>
        <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setAdminTab('products')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${(adminTab as string) === 'products' ? 'bg-zinc-950 text-white border-zinc-950' : 'bg-white hover:bg-zinc-50 text-zinc-700 border-zinc-200'}`}
              >
                Kelola Produk
              </button>
              <button type="button" onClick={() => setAdminTab('orders')} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${(adminTab as string) === 'orders' ? 'bg-zinc-950 text-white border-zinc-950' : 'bg-white hover:bg-zinc-50 text-zinc-700 border-zinc-200'}`}>
              <Package className="w-3.5 h-3.5" /> Pesanan Masuk {pendingOrdersCount > 0 && <span className="ml-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-400 text-black text-[10px] font-bold inline-flex items-center justify-center">{pendingOrdersCount}</span>}
            </button>
              <button
                type="button"
                onClick={() => setAdminTab('revenue')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${(adminTab as string) === 'revenue' ? 'bg-zinc-950 text-white border-zinc-950' : 'bg-white hover:bg-zinc-50 text-zinc-700 border-zinc-200'}`}
              >
                <span className="inline-flex items-center justify-center w-4 h-4 rounded text-[10px] font-bold ${(adminTab as string) === 'revenue' ? 'bg-white text-zinc-950' : 'bg-zinc-950 text-white'}">Rp</span>
                <span>Pemasukan</span>
              </button>
                <button
                  type="button"
                  onClick={() => setAdminTab('store_settings')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${(adminTab as string) === 'store_settings' ? 'bg-zinc-950 text-white border-zinc-950' : 'bg-white hover:bg-zinc-50 text-zinc-700 border-zinc-200'}`}
                >
                  <span>⚙️ Toko & Flash Sale</span>
                  {storePauseState.paused && (
                    <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-zinc-950 text-[9px] font-extrabold leading-none">
                      PAUSED
                    </span>
                  )}
                </button>
            <button
                onClick={() => {
                  window.location.hash = '';
                  setIsAdminRoute(false);
                }}
                className="text-xs font-medium px-3 py-1.5 border border-neutral-300 rounded-lg hover:bg-neutral-100"
              >
                Lihat Toko
              </button>
              <button
                onClick={() => setIsAdminLoggedIn(false)}
                className="p-2 text-neutral-500 hover:text-red-600"
                title="Keluar"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

          <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl bg-zinc-950 text-white p-5 shadow-sm">
                <p className="text-xs text-zinc-400 font-medium">Total Pemasukan (Valid)</p>
                <p className="font-display text-2xl sm:text-3xl font-bold mt-1.5">{formatRupiah(totalRevenue)}</p>
                <p className="text-[11px] text-zinc-400 mt-2">{validOrders.length} transaksi • {cancelledCount} dibatalkan</p>
              </div>

              <div className="rounded-2xl bg-white border border-zinc-200 p-5 shadow-xs">
                <p className="text-xs text-zinc-500 font-medium">Pesanan Selesai</p>
                <p className="font-display text-xl sm:text-2xl font-bold text-emerald-700 mt-1.5">{formatRupiah(completedRevenue)}</p>
                <p className="text-[11px] text-zinc-500 mt-2">{completedOrders.length} pesanan beres</p>
              </div>

              <div className="rounded-2xl bg-white border border-zinc-200 p-5 shadow-xs">
                <p className="text-xs text-zinc-500 font-medium">Sedang Diproses</p>
                <p className="font-display text-xl sm:text-2xl font-bold text-zinc-950 mt-1.5">{formatRupiah(inProgressRevenue)}</p>
                <p className="text-[11px] text-zinc-500 mt-2">{inProgressOrders.length} menunggu / dikemas / dikirim</p>
              </div>

              <div className="rounded-2xl bg-white border border-zinc-200 p-5 shadow-xs">
                <p className="text-xs text-zinc-500 font-medium">Total Produk Terjual</p>
                <p className="font-display text-xl sm:text-2xl font-bold text-zinc-950 mt-1.5">{totalPcs} pcs</p>
                <p className="text-[11px] text-zinc-500 mt-2">
                  Rata-rata {validOrders.length ? formatRupiah(Math.round(totalRevenue / validOrders.length)) : 'Rp 0'} / order
                </p>
              </div>
            </div>

            {monthlyList.length > 0 && (
              <div className="rounded-2xl bg-white border border-zinc-200 p-5 shadow-xs">
                <h3 className="font-display font-bold text-base text-zinc-950 mb-3">Rekap Pemasukan per Bulan</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {monthlyList.map(([k, m]) => (
                    <div key={k} className="rounded-xl bg-zinc-50 border border-zinc-200 p-3.5 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-semibold text-zinc-900">{m.label}</p>
                        <p className="text-[11px] text-zinc-500">{m.count} pesanan</p>
                      </div>
                      <p className="font-display font-bold text-sm text-zinc-950">{formatRupiah(m.total)}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-2xl bg-white border border-zinc-200 overflow-hidden shadow-xs">
              <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between">
                <h3 className="font-display font-bold text-base text-zinc-950">Rincian Pemasukan</h3>
                <span className="text-xs text-zinc-500">{validOrders.length} transaksi</span>
              </div>
              {validOrders.length === 0 ? (
                <div className="p-10 text-center text-xs text-zinc-500">Belum ada pemasukan yang tercatat.</div>
              ) : (
                <div className="divide-y divide-zinc-100">
                  {validOrders.map((o: any) => {
                    const st = String(o.status || 'pending').toLowerCase();
                    const isDone = st === 'completed' || st === 'selesai';
                    const tgl = o.created_at
                      ? new Date(o.created_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
                      : '-';
                    const itemsSummary = Array.isArray(o.items)
                      ? o.items.map((it: any) => `${it.name} (${it.size}) x${it.quantity}`).join(', ')
                      : '';
                    return (
                      <div key={o.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-zinc-950">{o.order_code}</span>
                            <span className="text-[11px] text-zinc-400">• {tgl}</span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${isDone ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-zinc-100 text-zinc-700 border border-zinc-200'}`}>
                              {isDone ? 'Selesai' : 'Proses'}
                            </span>
                          </div>
                          <p className="text-xs text-zinc-800 font-medium mt-0.5">{o.customer_name}</p>
                          {itemsSummary && <p className="text-[11px] text-zinc-500 truncate">{itemsSummary}</p>}
                        </div>
                        <div className="font-display font-bold text-sm text-zinc-950 shrink-0">
                          +{formatRupiah(Number(o.total) || 0)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </main>
        </div>
      );
    }

    if (adminTab === 'store_settings') {

      return (
        <div className="min-h-screen bg-[#fafafa] text-zinc-950">
          <header className="bg-white border-b border-neutral-200 sticky top-0 z-20">
          <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-black tracking-tight text-lg">
                {STORE_NAME_FIRST}
                <span className="text-neutral-400">.</span>
                {STORE_NAME_SECOND}
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 bg-black text-white rounded-full">
                ADMIN
              </span>
            </div>
        <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setAdminTab('products')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${(adminTab as string) === 'products' ? 'bg-zinc-950 text-white border-zinc-950' : 'bg-white hover:bg-zinc-50 text-zinc-700 border-zinc-200'}`}
              >
                Kelola Produk
              </button>
              <button type="button" onClick={() => setAdminTab('orders')} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${(adminTab as string) === 'orders' ? 'bg-zinc-950 text-white border-zinc-950' : 'bg-white hover:bg-zinc-50 text-zinc-700 border-zinc-200'}`}>
              <Package className="w-3.5 h-3.5" /> Pesanan Masuk {pendingOrdersCount > 0 && <span className="ml-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-400 text-black text-[10px] font-bold inline-flex items-center justify-center">{pendingOrdersCount}</span>}
            </button>
              <button
                type="button"
                onClick={() => setAdminTab('revenue')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${(adminTab as string) === 'revenue' ? 'bg-zinc-950 text-white border-zinc-950' : 'bg-white hover:bg-zinc-50 text-zinc-700 border-zinc-200'}`}
              >
                <span className="inline-flex items-center justify-center w-4 h-4 rounded text-[10px] font-bold ${(adminTab as string) === 'revenue' ? 'bg-white text-zinc-950' : 'bg-zinc-950 text-white'}">Rp</span>
                <span>Pemasukan</span>
              </button>
                <button
                  type="button"
                  onClick={() => setAdminTab('store_settings')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${(adminTab as string) === 'store_settings' ? 'bg-zinc-950 text-white border-zinc-950' : 'bg-white hover:bg-zinc-50 text-zinc-700 border-zinc-200'}`}
                >
                  <span>⚙️ Toko & Flash Sale</span>
                  {storePauseState.paused && (
                    <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-zinc-950 text-[9px] font-extrabold leading-none">
                      PAUSED
                    </span>
                  )}
                </button>
            <button
                onClick={() => {
                  window.location.hash = '';
                  setIsAdminRoute(false);
                }}
                className="text-xs font-medium px-3 py-1.5 border border-neutral-300 rounded-lg hover:bg-neutral-100"
              >
                Lihat Toko
              </button>
              <button
                onClick={() => setIsAdminLoggedIn(false)}
                className="p-2 text-neutral-500 hover:text-red-600"
                title="Keluar"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

          <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
            {/* Kontrol Status & Pause Website */}
            <section
              className={`rounded-2xl p-5 sm:p-6 shadow-sm border transition ${
                storePauseState.paused
                  ? 'bg-amber-50/80 border-amber-300'
                  : 'bg-white border-neutral-200'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-bold text-base text-neutral-900">
                      Status Website (Maintenance Mode)
                    </h2>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                        storePauseState.paused
                          ? 'bg-amber-200 text-amber-950'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          storePauseState.paused ? 'bg-amber-600 animate-pulse' : 'bg-emerald-600'
                        }`}
                      />
                      {storePauseState.paused ? 'DI-PAUSE' : 'AKTIF (LIVE)'}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-600 mt-1">
                    {storePauseState.paused
                      ? 'Customer saat ini melihat layar Maintenance dan tidak bisa melihat katalog atau checkout.'
                      : 'Website sedang live. Aktifkan Pause kalau mau edit-edit katalog tanpa dilihat customer.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {storePauseState.paused && (
                    <button
                      type="button"
                      onClick={() => {
                        setAdminBypassPause(true);
                        window.history.replaceState(null, '', '/?preview=1');
                        setIsAdminRoute(false);
                      }}
                      className="h-9 px-3.5 rounded-xl bg-white hover:bg-neutral-100 border border-neutral-300 text-neutral-900 text-xs font-semibold transition cursor-pointer"
                    >
                      👁️ Preview Toko (Admin)
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={savingStorePause}
                    onClick={() => handleToggleStorePause(!storePauseState.paused)}
                    className={`h-9 px-4 rounded-xl text-xs font-bold transition cursor-pointer disabled:opacity-50 ${
                      storePauseState.paused
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
                        : 'bg-amber-500 hover:bg-amber-600 text-zinc-950 shadow-sm'
                    }`}
                  >
                    {savingStorePause
                      ? 'Memproses...'
                      : storePauseState.paused
                      ? '▶️ Aktifkan Kembali Website'
                      : '⏸️ Pause Website'}
                  </button>
                </div>
              </div>

              <div className="mt-3.5 pt-3.5 border-t border-neutral-200/80 flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={storePauseDraftMsg}
                  onChange={(e) => setStorePauseDraftMsg(e.target.value)}
                  placeholder="Pesan yang tampil ke customer saat website di-pause..."
                  className="flex-1 h-9 px-3 rounded-xl border border-neutral-300 bg-white text-xs text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-900"
                />
                <button
                  type="button"
                  disabled={savingStorePause}
                  onClick={() => handleToggleStorePause(storePauseState.paused)}
                  className="h-9 px-3.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 disabled:opacity-50 text-white text-xs font-semibold transition cursor-pointer shrink-0"
                >
                  Simpan Pesan
                </button>
              </div>
            </section>

            {/* Kelola Xmas Flash Sale */}
            <section className="bg-white border border-red-200 rounded-2xl p-5 sm:p-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-4 border-b border-neutral-200">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-bold text-base text-neutral-900">
                      🎄 Kelola Xmas Flash Sale
                    </h2>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-800">
                      {flashSaleItems.length} Aktif
                    </span>
                  </div>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Harga jual tetap harga asli (tidak turun) — diskon % & harga coret tampil sebagai tulisan promo.
                  </p>
                </div>

                {/* Diskon Massal % */}
                <div className="flex items-center gap-1.5 bg-neutral-50 border border-neutral-200 rounded-xl px-2.5 py-1.5 self-start sm:self-auto">
                  <span className="text-[11px] font-semibold text-neutral-600">Diskon Massal:</span>
                  <input
                    type="number"
                    min={1}
                    max={95}
                    value={bulkFlashDiscount}
                    onChange={(e) => setBulkFlashDiscount(e.target.value)}
                    className="w-12 h-7 px-1.5 rounded-lg border border-neutral-300 bg-white text-xs font-bold text-center text-neutral-900 focus:outline-none focus:border-red-700"
                  />
                  <span className="text-xs font-bold text-neutral-600">%</span>
                  <button
                    type="button"
                    disabled={savingBulkDiscount}
                    onClick={handleApplyBulkFlashDiscount}
                    className="h-7 px-2.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:opacity-50 text-white text-[11px] font-semibold transition cursor-pointer"
                  >
                    {savingBulkDiscount ? '...' : 'Terapkan'}
                  </button>
                </div>
              </div>

              {/* Atur Waktu Berakhir Countdown */}
              <div className="bg-red-50/60 border border-red-200/80 rounded-xl p-3.5 mb-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div>
                    <p className="text-xs font-bold text-red-950">Batas Waktu Countdown</p>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {[
                        { label: '+6 Jam', ms: 6 * 3600 * 1000 },
                        { label: '+12 Jam', ms: 12 * 3600 * 1000 },
                        { label: '+24 Jam', ms: 24 * 3600 * 1000 },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() =>
                            handleSaveFlashSaleTimer(new Date(Date.now() + preset.ms).toISOString())
                          }
                          className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-white border border-red-200 text-red-800 hover:bg-red-100 transition cursor-pointer"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="datetime-local"
                      value={flashSaleEndsAtInput}
                      onChange={(e) => setFlashSaleEndsAtInput(e.target.value)}
                      className="h-9 px-2.5 rounded-xl border border-red-200 bg-white text-xs text-neutral-900 focus:outline-none focus:border-red-700"
                    />
                    <button
                      type="button"
                      disabled={savingFlashTimer}
                      onClick={() => handleSaveFlashSaleTimer()}
                      className="h-9 px-3.5 rounded-xl bg-[#881B24] hover:bg-[#6B0F1A] disabled:opacity-50 text-white text-xs font-semibold transition cursor-pointer shrink-0"
                    >
                      {savingFlashTimer ? 'Menyimpan...' : 'Simpan Timer'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Cari & Pilih Barang Flash Sale */}
              <div className="relative mb-3">
                <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={flashSaleSearchQuery}
                  onChange={(e) => setFlashSaleSearchQuery(e.target.value)}
                  placeholder="Cari barang untuk dimasukkan ke Xmas Flash Sale..."
                  className="w-full h-9 pl-8 pr-8 rounded-xl border border-neutral-300 bg-neutral-50 focus:bg-white focus:border-neutral-900 text-xs text-neutral-900 placeholder:text-neutral-400 focus:outline-none transition"
                />
                {flashSaleSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setFlashSaleSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-neutral-100 border border-neutral-200 rounded-xl">
                {(() => {
                  const q = flashSaleSearchQuery.trim().toLowerCase();
                  const sortedList = [...products]
                    .filter((p) => {
                      if (!q) return true;
                      return [p.name, p.category, p.categoryLabel]
                        .filter(Boolean)
                        .join(' ')
                        .toLowerCase()
                        .includes(q);
                    })
                    .sort((a, b) => {
                      const aOn = Boolean((a.no_size_stock as any)?._flash_sale?.active);
                      const bOn = Boolean((b.no_size_stock as any)?._flash_sale?.active);
                      return Number(bOn) - Number(aOn);
                    });

                  if (sortedList.length === 0) {
                    return (
                      <p className="text-xs text-neutral-500 text-center py-5">
                        Produk tidak ditemukan.
                      </p>
                    );
                  }

                  return sortedList.map((item) => {
                    const fsMeta =
                      item.no_size_stock && typeof item.no_size_stock === 'object'
                        ? (item.no_size_stock as any)._flash_sale
                        : null;
                    const isChecked = Boolean(fsMeta?.active);
                    const storedFake = Number(fsMeta?.fake_original_price) || 0;
                    const defaultFakeOrig =
                      storedFake > item.price
                        ? storedFake
                        : calcFakeOriginalFromDiscount(item.price, Number(bulkFlashDiscount) || 20);
                    const currentFakeInputVal =
                      flashSaleDraftPrices[item.id] !== undefined
                        ? flashSaleDraftPrices[item.id]
                        : String(defaultFakeOrig);
                    const numericFakeOrig = Number(currentFakeInputVal) || 0;
                    const derivedPct =
                      numericFakeOrig > item.price
                        ? Math.round(((numericFakeOrig - item.price) / numericFakeOrig) * 100)
                        : 0;
                    const currentPctVal =
                      flashSaleDraftDiscounts[item.id] !== undefined
                        ? flashSaleDraftDiscounts[item.id]
                        : String(derivedPct);

                    const applyDiscountPct = (rawPctStr: string) => {
                      const pctNum = Math.min(95, Math.max(0, Number(rawPctStr) || 0));
                      const nextFakeOrig = calcFakeOriginalFromDiscount(item.price, pctNum);
                      setFlashSaleDraftDiscounts((prev) => ({ ...prev, [item.id]: rawPctStr }));
                      setFlashSaleDraftPrices((prev) => ({
                        ...prev,
                        [item.id]: String(nextFakeOrig),
                      }));
                    };

                    return (
                      <div
                        key={item.id}
                        className={`p-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 ${
                          isChecked ? 'bg-red-50/40' : 'bg-white'
                        }`}
                      >
                        <label className="flex items-center gap-2.5 cursor-pointer min-w-0 flex-1">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            disabled={savingFlashSaleId === item.id}
                            onChange={(e) => handleToggleFlashSaleItem(item, e.target.checked)}
                            className="w-4 h-4 rounded accent-[#881B24] cursor-pointer shrink-0"
                          />
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-9 h-9 rounded-lg object-cover bg-neutral-100 border border-neutral-200 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-neutral-900 truncate">
                              {item.name}
                            </p>
                            <p className="text-[11px] text-neutral-500">
                              Jual: <span className="font-semibold text-neutral-700">{formatRupiah(item.price)}</span>
                              {numericFakeOrig > item.price && (
                                <span className="ml-1.5 text-neutral-400">
                                  · Coret: <span className="line-through">{formatRupiah(numericFakeOrig)}</span>{' '}
                                  <span className="text-red-700 font-bold">(-{derivedPct}%)</span>
                                </span>
                              )}
                            </p>
                          </div>
                        </label>

                        <div className="flex flex-wrap items-center gap-1.5 pl-6 lg:pl-0 shrink-0">
                          {/* Preset Cepat % */}
                          <div className="flex items-center gap-1 mr-1">
                            {[10, 20, 30, 50].map((pctPreset) => (
                              <button
                                key={pctPreset}
                                type="button"
                                onClick={() => applyDiscountPct(String(pctPreset))}
                                className={`px-1.5 h-7 rounded-md text-[10px] font-bold border transition cursor-pointer ${
                                  Number(currentPctVal) === pctPreset
                                    ? 'bg-[#881B24] text-white border-[#881B24]'
                                    : 'bg-neutral-50 text-neutral-600 border-neutral-200 hover:bg-red-50 hover:text-red-800'
                                }`}
                              >
                                {pctPreset}%
                              </button>
                            ))}
                          </div>

                          {/* Input Diskon % */}
                          <div className="flex items-center border border-neutral-300 rounded-lg bg-white overflow-hidden h-8">
                            <input
                              type="number"
                              min={1}
                              max={95}
                              value={currentPctVal}
                              onChange={(e) => applyDiscountPct(e.target.value)}
                              className="w-11 h-full px-1.5 text-xs font-bold text-center text-red-800 focus:outline-none"
                              title="Persentase diskon tampilan"
                            />
                            <span className="pr-1.5 text-[11px] font-bold text-neutral-500">%</span>
                          </div>

                          {/* Input Harga Coret Rp */}
                          <div
                            className="flex items-center border border-neutral-300 rounded-lg bg-white overflow-hidden h-8"
                            title="Harga coret tampilan (sebelum diskon)"
                          >
                            <span className="pl-2 text-[10px] text-neutral-400 font-medium">Coret</span>
                            <input
                              type="number"
                              min={0}
                              value={currentFakeInputVal}
                              onChange={(e) => {
                                const val = e.target.value;
                                const num = Number(val) || 0;
                                const pct =
                                  num > item.price
                                    ? Math.round(((num - item.price) / num) * 100)
                                    : 0;
                                setFlashSaleDraftPrices((prev) => ({ ...prev, [item.id]: val }));
                                setFlashSaleDraftDiscounts((prev) => ({
                                  ...prev,
                                  [item.id]: String(pct),
                                }));
                              }}
                              placeholder="Harga coret"
                              className="w-24 h-full px-1.5 text-xs font-bold text-neutral-600 line-through focus:no-underline focus:text-neutral-900 focus:outline-none"
                            />
                          </div>

                          <button
                            type="button"
                            disabled={savingFlashSaleId === item.id}
                            onClick={() => handleSaveFlashSalePrice(item)}
                            className="h-8 px-2.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:opacity-50 text-white text-[11px] font-semibold transition cursor-pointer"
                          >
                            {savingFlashSaleId === item.id ? '...' : isChecked ? 'Update' : 'Pasang'}
                          </button>
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </section>
        </main>
        </div>
      );
    }

    if (adminTab === 'orders') {
      return (
        <div className="min-h-screen bg-neutral-50 text-neutral-900">
          <header className="bg-white border-b border-neutral-200 sticky top-0 z-20">
          <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-black tracking-tight text-lg">
                {STORE_NAME_FIRST}
                <span className="text-neutral-400">.</span>
                {STORE_NAME_SECOND}
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 bg-black text-white rounded-full">
                ADMIN
              </span>
            </div>
        <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setAdminTab('products')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${(adminTab as string) === 'products' ? 'bg-zinc-950 text-white border-zinc-950' : 'bg-white hover:bg-zinc-50 text-zinc-700 border-zinc-200'}`}
              >
                Kelola Produk
              </button>
              <button type="button" onClick={() => setAdminTab('orders')} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${(adminTab as string) === 'orders' ? 'bg-zinc-950 text-white border-zinc-950' : 'bg-white hover:bg-zinc-50 text-zinc-700 border-zinc-200'}`}>
              <Package className="w-3.5 h-3.5" /> Pesanan Masuk {pendingOrdersCount > 0 && <span className="ml-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-400 text-black text-[10px] font-bold inline-flex items-center justify-center">{pendingOrdersCount}</span>}
            </button>
              <button
                type="button"
                onClick={() => setAdminTab('revenue')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${(adminTab as string) === 'revenue' ? 'bg-zinc-950 text-white border-zinc-950' : 'bg-white hover:bg-zinc-50 text-zinc-700 border-zinc-200'}`}
              >
                <span className="inline-flex items-center justify-center w-4 h-4 rounded text-[10px] font-bold ${(adminTab as string) === 'revenue' ? 'bg-white text-zinc-950' : 'bg-zinc-950 text-white'}">Rp</span>
                <span>Pemasukan</span>
              </button>
                <button
                  type="button"
                  onClick={() => setAdminTab('store_settings')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${(adminTab as string) === 'store_settings' ? 'bg-zinc-950 text-white border-zinc-950' : 'bg-white hover:bg-zinc-50 text-zinc-700 border-zinc-200'}`}
                >
                  <span>⚙️ Toko & Flash Sale</span>
                  {storePauseState.paused && (
                    <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-zinc-950 text-[9px] font-extrabold leading-none">
                      PAUSED
                    </span>
                  )}
                </button>
            <button
                onClick={() => {
                  window.location.hash = '';
                  setIsAdminRoute(false);
                }}
                className="text-xs font-medium px-3 py-1.5 border border-neutral-300 rounded-lg hover:bg-neutral-100"
              >
                Lihat Toko
              </button>
              <button
                onClick={() => setIsAdminLoggedIn(false)}
                className="p-2 text-neutral-500 hover:text-red-600"
                title="Keluar"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>
          <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
            <AdminOrdersSection supabase={supabase} formatRupiah={formatRupiah} onPendingCountChange={setPendingOrdersCount} />
          </main>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-neutral-50 text-neutral-900 pb-20">
        <header className="bg-white border-b border-neutral-200 sticky top-0 z-20">
          <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-black tracking-tight text-lg">
                {STORE_NAME_FIRST}
                <span className="text-neutral-400">.</span>
                {STORE_NAME_SECOND}
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 bg-black text-white rounded-full">
                ADMIN
              </span>
            </div>
        <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setAdminTab('products')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${(adminTab as string) === 'products' ? 'bg-zinc-950 text-white border-zinc-950' : 'bg-white hover:bg-zinc-50 text-zinc-700 border-zinc-200'}`}
              >
                Kelola Produk
              </button>
              <button type="button" onClick={() => setAdminTab('orders')} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${(adminTab as string) === 'orders' ? 'bg-zinc-950 text-white border-zinc-950' : 'bg-white hover:bg-zinc-50 text-zinc-700 border-zinc-200'}`}>
              <Package className="w-3.5 h-3.5" /> Pesanan Masuk {pendingOrdersCount > 0 && <span className="ml-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-400 text-black text-[10px] font-bold inline-flex items-center justify-center">{pendingOrdersCount}</span>}
            </button>
              <button
                type="button"
                onClick={() => setAdminTab('revenue')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${(adminTab as string) === 'revenue' ? 'bg-zinc-950 text-white border-zinc-950' : 'bg-white hover:bg-zinc-50 text-zinc-700 border-zinc-200'}`}
              >
                <span className="inline-flex items-center justify-center w-4 h-4 rounded text-[10px] font-bold ${(adminTab as string) === 'revenue' ? 'bg-white text-zinc-950' : 'bg-zinc-950 text-white'}">Rp</span>
                <span>Pemasukan</span>
              </button>
                <button
                  type="button"
                  onClick={() => setAdminTab('store_settings')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${(adminTab as string) === 'store_settings' ? 'bg-zinc-950 text-white border-zinc-950' : 'bg-white hover:bg-zinc-50 text-zinc-700 border-zinc-200'}`}
                >
                  <span>⚙️ Toko & Flash Sale</span>
                  {storePauseState.paused && (
                    <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-zinc-950 text-[9px] font-extrabold leading-none">
                      PAUSED
                    </span>
                  )}
                </button>
            <button
                onClick={() => {
                  window.location.hash = '';
                  setIsAdminRoute(false);
                }}
                className="text-xs font-medium px-3 py-1.5 border border-neutral-300 rounded-lg hover:bg-neutral-100"
              >
                Lihat Toko
              </button>
              <button
                onClick={() => setIsAdminLoggedIn(false)}
                className="p-2 text-neutral-500 hover:text-red-600"
                title="Keluar"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>
        <EditProductModal product={editingProduct} onClose={() => setEditingProduct(null)} supabase={supabase} onUpdated={(updated) => {
          setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
          if (updated?.stock) {
            setEditingStocks((prev) => ({ ...prev, [updated.id]: updated.stock }));
          }
          const nextNss = updated?.no_size_stock;
          if (nextNss) {
            setEditingNoSizeStocks((prev) => ({ ...prev, [updated.id]: nextNss }));
          }
        }} />

        <main className="max-w-4xl mx-auto px-4 pt-6 space-y-8">
          <section className="bg-white border border-neutral-200 rounded-2xl p-5 sm:p-6 shadow-sm">
            <h2 className="font-bold text-base mb-4 flex items-center gap-2">
              <Plus className="w-4 h-4" /> Tambah Produk Baru
            </h2>

            <form onSubmit={handleAddProduct} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                  Foto Produk (Bisa pilih lebih dari 1 foto buat slide) *
                </label>
                <div className="flex flex-col items-center justify-center border-2 border-dashed border-neutral-300 rounded-xl p-4 hover:border-black transition bg-neutral-50">
                  {imagePreviews.length > 0 ? (
                    <div className="w-full space-y-2.5">
                      <div className="flex gap-3 overflow-x-auto pb-1 justify-center">
                        {imagePreviews.map((src, idx) => (
                          <div
                            key={idx}
                            onPointerDown={(e) => {
                              if ((e.target as HTMLElement).closest("button")) return;
                              e.preventDefault();
                              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                              dragStartXRef.current = e.clientX;
                              currentDragIdxRef.current = idx;
                              setDraggingIdx(idx);
                              setDragOffsetX(0);
                            }}
                            onPointerMove={(e) => {
                              const cur = currentDragIdxRef.current;
                              if (cur === null) return;
                              const deltaX = e.clientX - dragStartXRef.current;
                              const slotWidth = 124;
                              if (deltaX > slotWidth / 2 && cur < imagePreviews.length - 1) {
                                movePhoto(cur, cur + 1);
                                dragStartXRef.current += slotWidth;
                                currentDragIdxRef.current = cur + 1;
                                setDraggingIdx(cur + 1);
                                setDragOffsetX(e.clientX - dragStartXRef.current);
                              } else if (deltaX < -slotWidth / 2 && cur > 0) {
                                movePhoto(cur, cur - 1);
                                dragStartXRef.current -= slotWidth;
                                currentDragIdxRef.current = cur - 1;
                                setDraggingIdx(cur - 1);
                                setDragOffsetX(e.clientX - dragStartXRef.current);
                              } else {
                                setDragOffsetX(deltaX);
                              }
                            }}
                            onPointerUp={() => {
                              currentDragIdxRef.current = null;
                              setDraggingIdx(null);
                              setDragOffsetX(0);
                            }}
                            onPointerCancel={() => {
                              currentDragIdxRef.current = null;
                              setDraggingIdx(null);
                              setDragOffsetX(0);
                            }}
                            style={
                              draggingIdx === idx
                                ? { transform: `translateX(${dragOffsetX}px) scale(1.04)`, zIndex: 30 }
                                : undefined
                            }
                            className={`relative shrink-0 touch-none select-none cursor-grab active:cursor-grabbing rounded-lg ${
                              draggingIdx === idx ? "shadow-xl ring-2 ring-black" : "transition-transform"
                            }`}
                          >
                            <img loading="lazy" decoding="async"
                              src={src}
                              alt={`Preview ${idx + 1}`}
                              draggable={false}
                              className="h-36 w-28 object-cover rounded-lg border border-neutral-200 pointer-events-none select-none"
                            />
                            <input
                          type="text"
                          value={newPhotoColors[idx] || ''}
                          onChange={(e) => setNewPhotoColors((prev) => ({ ...prev, [idx]: e.target.value }))}
                          onPointerDown={(e) => e.stopPropagation()}
                          onMouseDown={(e) => e.stopPropagation()}
                          onTouchStart={(e) => e.stopPropagation()}
                          onClick={(e) => e.stopPropagation()}
                          placeholder={idx === 0 ? 'Utama / Warna' : 'Warna...'}
                          className="absolute top-1.5 left-1.5 w-20 bg-black/85 focus:bg-black text-white placeholder-white/70 text-[10px] font-medium px-2 py-0.5 rounded-md border border-white/20 focus:border-white focus:outline-none"
                        />
                            <button
                              type="button"
                              onClick={() => removePhoto(idx)}
                              title="Hapus foto"
                              className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-red-600 text-white text-xs font-bold flex items-center justify-center hover:bg-red-700"
                            >
                              ×
                            </button>
                            <div className="absolute bottom-1.5 inset-x-1.5 flex justify-between">
                              <button
                                type="button"
                                onClick={() => movePhoto(idx, idx - 1)}
                                disabled={idx === 0}
                                className="px-1.5 py-0.5 rounded bg-black/70 text-white text-[10px] disabled:opacity-25"
                              >
                                ←
                              </button>
                              <button
                                type="button"
                                onClick={() => movePhoto(idx, idx + 1)}
                                disabled={idx === imagePreviews.length - 1}
                                className="px-1.5 py-0.5 rounded bg-black/70 text-white text-[10px] disabled:opacity-25"
                              >
                                →
                              </button>
                            </div>
                          </div>
                        ))}
                        <label
                          htmlFor="product-photo-input"
                          className="h-36 w-28 shrink-0 rounded-lg border-2 border-dashed border-neutral-300 hover:border-black flex flex-col items-center justify-center cursor-pointer text-neutral-500 hover:text-black transition bg-white"
                        >
                          <span className="text-xl font-semibold leading-none">+</span>
                          <span className="text-[11px] font-medium mt-1">Tambah Foto</span>
                        </label>
                      </div>
                      <p className="text-[11px] text-center text-neutral-500">
                        {imagePreviews.length} foto dipilih • Geser (drag) foto untuk atur urutan slide
                      </p>
                    </div>
                  ) : (
                    <label htmlFor="product-photo-input" className="w-full text-center py-4 cursor-pointer">
                      <ImageIcon className="w-8 h-8 text-neutral-400 mx-auto mb-2" />
                      <p className="text-xs font-medium text-neutral-700">
                        Klik untuk pilih 1 atau banyak foto baju
                      </p>
                      <p className="text-[11px] text-neutral-400 mt-0.5">
                        JPG, PNG, atau WEBP (Foto pertama jadi sampul utama)
                      </p>
                    </label>
                  )}
                  <input
                    id="product-photo-input"
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Nama Produk *
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Contoh: Boxy Oversized Tee"
                    className="w-full px-3.5 py-2 border border-neutral-300 rounded-xl text-sm focus:outline-none focus:border-black"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Kategori *
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full px-3.5 py-2 border border-neutral-300 rounded-xl text-sm bg-white focus:outline-none focus:border-black"
                  >
                    {CATEGORY_OPTIONS.map((cat) => (
                      <option key={cat.key} value={cat.key}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Harga Jual (Angka saja) *
                  </label>
                  <input
                    type="number"
                    required
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    placeholder="Contoh: 189000"
                    className="w-full px-3.5 py-2 border border-neutral-300 rounded-xl text-sm focus:outline-none focus:border-black"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Harga Coret / Sebelum Diskon (Opsional)
                  </label>
                  <input
                    type="number"
                    value={newOriginalPrice}
                    onChange={(e) => setNewOriginalPrice(e.target.value)}
                    placeholder="Contoh: 229000"
                    className="w-full px-3.5 py-2 border border-neutral-300 rounded-xl text-sm focus:outline-none focus:border-black"
                  />
                </div>
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label className="block text-xs font-medium text-neutral-700">
                    Varian & Stok Produk *
                  </label>
                  <button
                    type="button"
                    onClick={() => setNewHideSize((v) => !v)}
                    className={`px-3 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                      newHideSize
                        ? 'bg-neutral-900 text-white border-neutral-900'
                        : 'bg-white text-neutral-700 border-neutral-300 hover:border-neutral-900'
                    }`}
                  >
                    {newHideSize ? '✓ Produk Tanpa Size (Aktif)' : 'Sembunyikan Size (Non-Baju)'}
                  </button>
                </div>
                {(() => {
                  const photoDetectedColors = Array.from(
              new Set(
                Object.values(newPhotoColors)
                  .map((c) => c.trim())
                  .filter((c) => c && c.toLowerCase() !== 'utama')
              )
            );
            const detectedNewColors = Array.from(
              new Set([...photoDetectedColors, ...customNewColors.map((c) => c.trim()).filter(Boolean)])
            );
            const addManualColors = () => {
              const parts = customColorInput
                .split(',')
                .map((s) => s.trim())
                .filter((s) => s && s.toLowerCase() !== 'utama');
              if (parts.length === 0) return;
              setCustomNewColors((prev) => Array.from(new Set([...prev, ...parts])));
              setSelectedNewColor(parts[0]);
              setCustomColorInput('');
            };
            const removeManualColor = (targetCol: string) => {
              setCustomNewColors((prev) => prev.filter((c) => c !== targetCol));
              setNewColorStocks((prev) => {
                const copy = { ...prev };
                delete copy[targetCol];
                return copy;
              });
              if (selectedNewColor === targetCol) {
                setSelectedNewColor('');
              }
            };
            const hasColors = detectedNewColors.length > 0;
            const activeNewCol =
              hasColors && detectedNewColors.includes(selectedNewColor)
                ? selectedNewColor
                : detectedNewColors[0] || '';
            const activeMap: StockMap = hasColors
              ? (activeNewCol ? newColorStocks[activeNewCol] || newStock : newStock)
              : newStock;

            return (
              <div className="space-y-3">
                <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-neutral-700">
                      Varian Warna (Opsional — tambah manual meski foto cuma 1)
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={customColorInput}
                      onChange={(e) => setCustomColorInput(e.target.value)}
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
                      {detectedNewColors.map((col) => {
                        const active = activeNewCol === col;
                        const isManual = customNewColors.includes(col) && !photoDetectedColors.includes(col);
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
                              onClick={() => setSelectedNewColor(col)}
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
                                  active ? 'text-neutral-300 hover:text-white' : 'text-neutral-400 hover:text-red-600'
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

                {newHideSize ? (
                  <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3.5 space-y-2.5">
                    <p className="text-xs font-semibold text-neutral-800">
                      Stok Produk (Tanpa Size)
                    </p>
                    {hasColors ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {detectedNewColors.map((col) => (
                          <div
                            key={col}
                            className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-lg border border-neutral-200"
                          >
                            <span className="text-xs font-medium text-neutral-800 truncate">{col}</span>
                            <input
                              type="number"
                              min={0}
                              required
                              value={newNoSizeColorStocks[col] ?? 0}
                              onChange={(e) =>
                                setNewNoSizeColorStocks((prev) => ({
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
                          value={newNoSizeStock}
                          onChange={(e) => setNewNoSizeStock(Math.max(0, Number(e.target.value) || 0))}
                          className="w-24 px-2.5 py-1 text-xs font-bold text-right border border-neutral-300 rounded-md"
                        />
                      </div>
                    )}
                  </div>
                ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                          {SIZES.map((sz) => {
                            const isShown = activeMap[sz] >= 0;
                            const updateVal = (nextVal: number) => {
                              if (hasColors && activeNewCol) {
                                setNewColorStocks((prev) => ({
                                  ...prev,
                                  [activeNewCol]: {
                                    ...(prev[activeNewCol] || { ...DEFAULT_FLAT_STOCK }),
                                    [sz]: nextVal,
                                  },
                                }));
                              } else {
                                setNewStock((prev) => ({ ...prev, [sz]: nextVal }));
                              }
                            };
                            return (
                              <div
                                key={sz}
                                className={`border rounded-xl p-2.5 transition ${
                                  isShown
                                    ? 'bg-neutral-50 border-neutral-200'
                                    : 'bg-neutral-100/60 border-dashed border-neutral-200 opacity-65'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1 mb-1.5">
                                  <span className="text-xs font-black text-neutral-800">Size {sz}</span>
                                  <button
                                    type="button"
                                    onClick={() => updateVal(isShown ? -1 : 5)}
                                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition ${
                                      isShown
                                        ? 'bg-neutral-900 text-white hover:bg-neutral-700'
                                        : 'bg-white border border-neutral-300 text-neutral-500 hover:text-neutral-800'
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
                                  value={isShown ? activeMap[sz] : 0}
                                  onChange={(e) => updateVal(Math.max(0, Number(e.target.value)))}
                                  className="w-full px-2 py-1.5 text-center text-sm font-bold bg-white border border-neutral-200 rounded-lg disabled:bg-neutral-100 disabled:text-neutral-400"
                                />
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Label / Tag (Opsional)
                </label>
                <input
                  type="text"
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  placeholder="Contoh: BESTSELLER atau NEW ARRIVAL"
                  className="w-full px-3.5 py-2 border border-neutral-300 rounded-xl text-sm focus:outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Deskripsi Bahan & Ukuran *
                </label>
                <textarea
                  required
                  rows={4}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Contoh: Cotton Combed 16s 235 GSM, cutting boxy..."
                  className="w-full px-3.5 py-2 border border-neutral-300 rounded-xl text-sm focus:outline-none focus:border-black"
                />
              </div>
                  <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 bg-black text-white font-semibold rounded-xl text-sm flex items-center justify-center gap-2 hover:bg-neutral-800 disabled:opacity-50"
              >
                <Upload className="w-4 h-4" />
                {isSubmitting
                  ? `Sedang Mengupload ${imageFiles.length} Foto...`
                  : 'Upload & Tampilkan di Toko'}
              </button>
            </form>
          </section>



          <section className="bg-white border border-neutral-200 rounded-2xl p-5 sm:p-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <h2 className="font-bold text-base">
                  Daftar Produk & Kelola Stok ({products.length})
                </h2>
                <div className="relative w-full sm:w-72">
                  <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={adminSearchQuery}
                    onChange={(e) => setAdminSearchQuery(e.target.value)}
                    placeholder="Cari nama produk, kategori, warna..."
                    className="w-full h-9 pl-8 pr-8 rounded-xl border border-neutral-300 bg-neutral-50 focus:bg-white focus:border-neutral-900 text-xs text-neutral-900 placeholder:text-neutral-400 focus:outline-none transition"
                  />
                  {adminSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setAdminSearchQuery('')}
                      title="Hapus pencarian"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

            {products.length === 0 ? (
              <p className="text-sm text-neutral-500 text-center py-6">
                Belum ada produk di database. Silakan tambah produk di atas.
              </p>
            ) : (
              <div className="divide-y divide-neutral-200">
                  {(() => {
                    const q = adminSearchQuery.trim().toLowerCase();
                    const filteredAdminProducts = q
                      ? products.filter((p) => {
                          const hay = [
                            p.name,
                            p.category,
                            p.categoryLabel,
                            p.tag,
                            ...(Array.isArray(p.colors) ? p.colors : []),
                          ]
                            .filter(Boolean)
                            .join(' ')
                            .toLowerCase();
                          return q.split(/\s+/).every((w) => hay.includes(w));
                        })
                      : products;
                    if (filteredAdminProducts.length === 0) {
                      return (
                        <p className="text-sm text-neutral-500 text-center py-6">
                          Tidak ada produk yang cocok dengan "{adminSearchQuery}".
                        </p>
                      );
                    }
                    return filteredAdminProducts.map((item) => {
                  const currentEdit = editingStocks[item.id] || item.stock;
                  return (
                    <div key={item.id} className="py-4 space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <img loading="lazy" decoding="async"
                            src={item.image}
                            alt={item.name}
                            className="w-12 h-14 object-cover rounded-lg bg-neutral-100 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-sm truncate">
                              {item.name}
                            </p>
                            <p className="text-xs text-neutral-500">
                              {item.categoryLabel} • {formatRupiah(item.price)}
                              {item.images && item.images.length > 1
                                ? ` • ${item.images.length} slide`
                                : ''}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => handleDeleteProduct(item.id, item.name)}
                          className="p-2 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                          title="Hapus Produk"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 bg-neutral-50 p-2.5 rounded-xl border border-neutral-100">
                        {isNoSizeProduct(item) ? (
                          (() => {
                            const itemColors = (item.colors || []).filter(Boolean);
                            const currentNoSize = (editingNoSizeStocks[item.id] && Object.keys(editingNoSizeStocks[item.id]).length > 0 ? editingNoSizeStocks[item.id] : item.no_size_stock) || { _enabled: true, default: 0 };
                            return (
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-neutral-200 text-neutral-700">
                                  Tanpa Size
                                </span>
                                {itemColors.length > 0 ? (
                                  itemColors.map((col) => (
                                    <div key={col} className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-lg border border-neutral-200">
                                      <span className="text-[11px] font-medium text-neutral-700">{col}:</span>
                                      <input
                                        type="number"
                                        min={0}
                                        value={currentNoSize[col] ?? 0}
                                        onChange={(e) =>
                                          {
                                        const nextVal = Math.max(0, Number(e.target.value) || 0);
                                        setEditingNoSizeStocks((prev) => {
                                          const nextObj = {
                                            ...(prev[item.id] || currentNoSize),
                                            _enabled: true,
                                            [col]: nextVal,
                                          };
                                          triggerAutoSaveNoSize(item.id, nextObj);
                                          return { ...prev, [item.id]: nextObj };
                                        });
                                      }
                                        }
                                        className="w-12 text-center text-xs font-bold py-0.5 bg-transparent"
                                      />
                                    </div>
                                  ))
                                ) : (
                                  <div className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-lg border border-neutral-200">
                                    <span className="text-[11px] font-medium text-neutral-700">Stok:</span>
                                    <input
                                      type="number"
                                      min={0}
                                      value={currentNoSize.default ?? 0}
                                      onChange={(e) =>
                                        {
                                    const nextVal = Math.max(0, Number(e.target.value) || 0);
                                    setEditingNoSizeStocks((prev) => {
                                      const nextObj = {
                                        ...(prev[item.id] || currentNoSize),
                                        _enabled: true,
                                        default: nextVal,
                                      };
                                      triggerAutoSaveNoSize(item.id, nextObj);
                                      return { ...prev, [item.id]: nextObj };
                                    });
                                  }
                                      }
                                      className="w-14 text-center text-xs font-bold py-0.5 bg-transparent"
                                    />
                                  </div>
                                )}
                              </div>
                            );
                          })()
                        ) : (() => {
                          const itemColors = (item.colors || []).filter(Boolean);
                          const hasColors = itemColors.length > 0;
                          const chosenAdminCol =
                            hasColors && itemColors.includes(adminSelectedColors[item.id] || '')
                              ? adminSelectedColors[item.id]
                              : '';
                          const activeColorStock = hasColors
                            ? getStockForColor(currentEdit, chosenAdminCol)
                            : getStockForColor(currentEdit);

                          const updateAdminStockCell = (sz: SizeKey, nextVal: number) => {
                          setEditingStocks((prev) => {
                            const updatedMap = (() => {
                              const base = prev[item.id] || item.stock;
                              if (hasColors && chosenAdminCol) {
                                const nextMap: Record<string, StockMap> = {};
                                itemColors.forEach((c) => {
                                  nextMap[c] = getStockForColor(base, c);
                                });
                                nextMap[chosenAdminCol] = {
                                  ...nextMap[chosenAdminCol],
                                  [sz]: nextVal,
                                };
                                return { ...prev, [item.id]: nextMap };
                              }
                              return {
                                ...prev,
                                [item.id]: {
                                  ...getStockForColor(base),
                                  [sz]: nextVal,
                                },
                              };
                            })();
                            if (updatedMap[item.id]) {
                              triggerAutoSaveSized(item.id, updatedMap[item.id]);
                            }
                            return updatedMap;
                          });
                          };

                          return (
                            <div className="space-y-2">
                              {hasColors && (
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-[11px] font-medium text-neutral-500">Warna:</span>
                                  {itemColors.map((col) => {
                                const active = chosenAdminCol === col;
                                const colSoldOut = isColorManualSoldOut(item, col);
                                    return (
                                      <button
                                        key={col}
                                        type="button"
                                        onClick={() =>
                                          setAdminSelectedColors((prev) => ({
                                            ...prev,
                                            [item.id]: col,
                                          }))
                                        }
                                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border transition ${
                                          active
                                            ? 'bg-neutral-900 text-white border-neutral-900'
                                            : colSoldOut ? 'bg-red-50 text-red-700 border-red-200 hover:border-red-400' : 'bg-neutral-50 text-neutral-700 border-neutral-300 hover:border-neutral-900'
                                        }`}
                                      >
                                        {col}{colSoldOut ? ' (Habis)' : ''}
                                      </button>
                                    );
                                  })}
                                </div>
                              )}

                              {hasColors && chosenAdminCol && (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleToggleColorSoldOut(item, chosenAdminCol)}
                                disabled={savingStockId === item.id}
                                className={`h-7 px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50 ${
                                  isColorManualSoldOut(item, chosenAdminCol)
                                    ? 'bg-red-600 hover:bg-red-700 text-white border-red-600'
                                    : 'bg-white hover:bg-red-50 text-red-600 border-red-200'
                                }`}
                              >
                                {isColorManualSoldOut(item, chosenAdminCol)
                                  ? `✓ ${chosenAdminCol} Sold Out (Klik untuk Aktifkan)`
                                  : `Set ${chosenAdminCol} Sold Out`}
                              </button>
                            </div>
                          )}

                          {hasColors && !chosenAdminCol ? (
                                <p className="text-[11px] text-neutral-500 italic">
                                  Pencet warna dulu untuk atur stok ukurannya.
                                </p>
                              ) : (
                                <div className="flex flex-wrap items-center gap-2">
                                  {SIZES.map((sz) => {
                                    const isShown = (activeColorStock[sz] ?? 0) >= 0;
                                    return (
                                      <div
                                        key={sz}
                                        className={`flex items-center gap-1 px-1.5 py-1 rounded-lg border ${
                                          isShown
                                            ? 'bg-white border-neutral-200'
                                            : 'bg-neutral-100 border-dashed border-neutral-200 opacity-65'
                                        }`}
                                      >
                                        <button
                                          type="button"
                                          title={isShown ? `Sembunyikan size ${sz}` : `Tampilkan size ${sz}`}
                                          onClick={() => updateAdminStockCell(sz, isShown ? -1 : 0)}
                                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition ${
                                            isShown
                                              ? 'bg-neutral-900 text-white'
                                              : 'bg-neutral-200 text-neutral-500'
                                          }`}
                                        >
                                          {sz}
                                        </button>
                                        <input
                                          type="number"
                                          min={0}
                                          disabled={!isShown}
                                          value={isShown ? activeColorStock[sz] : 0}
                                          onChange={(e) =>
                                            updateAdminStockCell(sz, Math.max(0, Number(e.target.value)))
                                          }
                                          className="w-11 text-center text-xs font-bold py-0.5 bg-transparent disabled:text-neutral-400"
                                        />
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })()}
                        <div className="flex items-center justify-end gap-2 ml-auto shrink-0">
                            <span
                              className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 border ${
                                savingStockId === item.id
                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                  : autoSavedStockId === item.id
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-neutral-50 text-neutral-500 border-neutral-200'
                              }`}
                            >
                              {savingStockId === item.id
                                ? 'Menyimpan...'
                                : autoSavedStockId === item.id
                                ? '✓ Tersimpan otomatis'
                                : 'Auto-save aktif'}
                            </span>
                          <button
                            type="button"
                            onClick={() => handleToggleSoldOut(item)}
                            disabled={savingStockId === item.id}
                            className={`h-8 px-3 rounded-lg border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50 ${
                              isManualSoldOut(item)
                                ? 'bg-red-600 hover:bg-red-700 text-white border-red-600'
                                : 'bg-white hover:bg-neutral-100 text-neutral-700 border-neutral-300'
                            }`}
                          >
                            {isManualSoldOut(item) ? '✓ Sold Out' : 'Sold Out'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingProduct(item)}
                            className="h-8 px-3 rounded-lg bg-white border border-neutral-300 hover:bg-neutral-100 text-xs font-semibold text-neutral-700 inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" /> Edit
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                  });
                  })()}
              </div>
            )}
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-zinc-950 antialiased selection:bg-zinc-950 selection:text-white flex flex-col relative">
      {/* Loading Guard sebelum cek status Pause */}
      {!isAdminRoute && isLoadingProducts && (
        <div className="fixed inset-0 z-[9998] bg-white flex flex-col items-center justify-center gap-3">
          <div className="flex items-center gap-2 text-sm font-black tracking-tight text-zinc-950">
            <span className="w-2 h-2 rounded-full bg-zinc-950" />
            WS.STORE
          </div>
          <div className="w-5 h-5 rounded-full border-2 border-zinc-200 border-t-zinc-900 animate-spin" />
        </div>
      )}

      {/* Layar Maintenance untuk Customer saat Website Di-Pause */}
      {!isAdminRoute && !isLoadingProducts && storePauseState.paused && !adminBypassPause && (
        <div className="fixed inset-0 z-[9999] bg-white text-zinc-950 flex flex-col items-center justify-center px-6 text-center">
          <div className="max-w-md w-full">
            <div className="inline-flex items-center gap-2 text-base font-black tracking-tight text-zinc-950 mb-6">
              <span className="w-2 h-2 rounded-full bg-zinc-950" />
              WS.STORE
            </div>

            <div className="bg-zinc-50 border border-zinc-200 rounded-3xl p-7 sm:p-8 shadow-sm">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 border border-amber-200 text-amber-900 text-[11px] font-extrabold tracking-wide mb-4">
                ⏸️ SEDANG MAINTENANCE
              </span>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-950">
                Toko Sedang Di-Pause Sebentar
              </h1>
              <p className="text-sm text-zinc-600 mt-3 leading-relaxed">
                {storePauseState.message}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                window.location.hash = '#admin';
                setIsAdminRoute(true);
              }}
              className="mt-6 text-[11px] text-zinc-400 hover:text-zinc-700 transition cursor-pointer"
            >
              Akses Admin
            </button>
          </div>
        </div>
      )}

      {/* Bar Khusus Admin saat Preview Toko dalam Mode Pause */}
      {!isAdminRoute && storePauseState.paused && adminBypassPause && (
        <div className="sticky top-0 z-[9999] bg-amber-400 text-zinc-950 px-4 py-2 text-xs font-bold flex flex-wrap items-center justify-between gap-2 shadow-sm">
          <span>
            ⏸️ MODE PREVIEW ADMIN — Website sedang di-pause (customer hanya melihat layar Maintenance)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                window.history.replaceState(null, '', '/#admin');
                setAdminTab('store_settings');
                setIsAdminRoute(true);
              }}
              className="px-2.5 py-1 rounded-lg bg-zinc-950 text-white text-[11px] font-semibold hover:bg-zinc-800 transition cursor-pointer"
            >
              Kembali ke Admin
            </button>
            <button
              type="button"
              disabled={savingStorePause}
              onClick={() => {
                setAdminBypassPause(false);
                window.history.replaceState(null, '', '/');
                handleToggleStorePause(false);
              }}
              className="px-2.5 py-1 rounded-lg bg-white text-zinc-950 border border-zinc-300 text-[11px] font-bold hover:bg-zinc-100 transition cursor-pointer"
            >
              ▶️ Aktifkan Website
            </button>
          </div>
        </div>
      )}

      {/* FIXED SOFT MESH + MARQUEE BACKGROUND (z-0, 200% Intensity) */}
      <div aria-hidden="true" className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none bg-white">
        <div className="absolute inset-0">
          <div
            className="absolute -top-24 -left-20 w-[46vw] h-[46vw] max-w-[620px] max-h-[620px] rounded-full blur-3xl"
            style={{ background: 'radial-gradient(circle, rgba(246, 232, 213, 0.92) 0%, rgba(246, 232, 213, 0) 70%)' }}
          />
          <div
            className="absolute top-[18%] -right-24 w-[44vw] h-[44vw] max-w-[580px] max-h-[580px] rounded-full blur-3xl"
            style={{ background: 'radial-gradient(circle, rgba(235, 228, 240, 0.88) 0%, rgba(235, 228, 240, 0) 70%)' }}
          />
          <div
            className="absolute -bottom-28 left-[28%] w-[52vw] h-[42vw] max-w-[680px] max-h-[520px] rounded-full blur-3xl"
            style={{ background: 'radial-gradient(circle, rgba(243, 238, 229, 0.95) 0%, rgba(243, 238, 229, 0) 72%)' }}
          />
        </div>

        <div className="absolute inset-0 flex flex-col justify-center gap-12 sm:gap-16 overflow-hidden">
          {[0, 1, 2, 3].map((row) => (
            <div key={row} className="w-full overflow-hidden">
              <div className={row % 2 === 0 ? 'marquee-track-left' : 'marquee-track-right'}>
                {[0, 1].map((dup) => (
                  <div key={dup} className="flex items-center" aria-hidden={dup === 1}>
                    {Array.from({ length: 8 }).map((_, i) => (
                      <span
                        key={i}
                        className="font-display font-bold text-5xl sm:text-6xl md:text-7xl tracking-[0.16em] uppercase mx-8 whitespace-nowrap text-zinc-950/[0.085]"
                      >
                        WS.STORE
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* FOREGROUND CONTENT (z-10) */}
      <div className="relative z-10 min-h-screen flex flex-col">
        {/* Sticky Frosted White Navbar */}
      
      {/* Holiday Snowfall & Flying Santa Overlay */}
      <style>{`
        @keyframes wsSnowA {
          0% { transform: translate3d(0, -24px, 0) rotate(0deg); opacity: 0; }
          10% { opacity: 0.95; }
          50% { transform: translate3d(18px, 50vh, 0) rotate(180deg); }
          90% { opacity: 0.9; }
          100% { transform: translate3d(-12px, 105vh, 0) rotate(360deg); opacity: 0; }
        }
        @keyframes wsSnowB {
          0% { transform: translate3d(0, -24px, 0) rotate(0deg); opacity: 0; }
          10% { opacity: 0.9; }
          50% { transform: translate3d(-20px, 50vh, 0) rotate(-180deg); }
          90% { opacity: 0.85; }
          100% { transform: translate3d(14px, 105vh, 0) rotate(-360deg); opacity: 0; }
        }
        @keyframes wsSantaFly {
          0% { transform: translate3d(-320px, 6px, 0); opacity: 0; }
          4% { opacity: 1; }
          25% { transform: translate3d(24vw, -6px, 0); }
          50% { transform: translate3d(54vw, 5px, 0); }
          75% { transform: translate3d(84vw, -5px, 0); opacity: 1; }
          88% { transform: translate3d(calc(100vw + 80px), 2px, 0); opacity: 0; }
          100% { transform: translate3d(calc(100vw + 80px), 2px, 0); opacity: 0; }
        }
      `}</style>
      <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden" aria-hidden="true">
        {Array.from({ length: 28 }).map((_, idx) => {
          const left = ((idx * 37 + 11) % 98) + 1;
          const dur = 8 + (idx % 7) * 1.4;
          const delay = -((idx * 1.7) % 12);
          const size = idx % 4 === 0 ? 7 : idx % 2 === 0 ? 5 : 4;
          const anim = idx % 2 === 0 ? "wsSnowA" : "wsSnowB";
          return idx % 5 === 0 ? (
            <span
              key={idx}
              style={{
                left: `${left}%`,
                top: "-20px",
                fontSize: "12px",
                animation: `${anim} ${dur}s linear ${delay}s infinite`,
              }}
              className="absolute text-sky-300/80 select-none drop-shadow-[0_1px_2px_rgba(15,23,42,0.15)]"
            >
              ❄
            </span>
          ) : (
            <span
              key={idx}
              style={{
                left: `${left}%`,
                top: "-16px",
                width: `${size}px`,
                height: `${size}px`,
                animation: `${anim} ${dur}s linear ${delay}s infinite`,
              }}
              className="absolute rounded-full bg-white border border-sky-200/90 shadow-[0_0_6px_rgba(148,163,184,0.5)]"
            />
          );
        })}

        {/* Flying Santa Claus & Reindeer Sleigh */}
        <div
          style={{ animation: "wsSantaFly 18s linear 1.2s infinite" }}
          className="absolute top-24 sm:top-28 left-0 drop-shadow-[0_4px_10px_rgba(15,23,42,0.14)]"
        >
          <svg width="265" height="74" viewBox="0 0 265 74" fill="none">
            {/* Sparkle trail */}
            <circle cx="10" cy="44" r="2.2" fill="#FBBF24" opacity="0.85" />
            <circle cx="24" cy="36" r="1.6" fill="#F59E0B" opacity="0.7" />
            <circle cx="34" cy="49" r="2.5" fill="#FCD34D" opacity="0.9" />
            <path d="M18 26L19.5 29.5L23 31L19.5 32.5L18 36L16.5 32.5L13 31L16.5 29.5L18 26Z" fill="#F59E0B" opacity="0.85" />

            {/* Gift boxes in sleigh */}
            <rect x="49" y="27" width="12" height="11" rx="1.5" fill="#15803D" />
            <rect x="54" y="27" width="2" height="11" fill="#FBBF24" />
            <rect x="60" y="24" width="11" height="13" rx="1.5" fill="#B91C1C" />
            <rect x="64.5" y="24" width="2" height="13" fill="#FFFFFF" />

            {/* Santa Claus */}
            <circle cx="81" cy="23" r="5.5" fill="#FDE68A" />
            <path d="M76 24C76 28 86 28 86 24C85 29 77 29 76 24Z" fill="#FFFFFF" />
            <path d="M75 19C77 13 84 12 88 16L75 19Z" fill="#DC2626" />
            <circle cx="89" cy="16.5" r="2" fill="#FFFFFF" />
            <rect x="74" y="27" width="14" height="12" rx="4" fill="#DC2626" />
            <path d="M87 29L95 22" stroke="#DC2626" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="96" cy="21" r="2.2" fill="#FFFFFF" />

            {/* Sleigh Body & Runners */}
            <path d="M44 36H96C101 36 104 40 102 45L97 53H49L44 36Z" fill="#991B1B" />
            <path d="M44 36H98" stroke="#FBBF24" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M40 57H103C108 57 111 53 111 49" stroke="#27272A" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M56 53V57M88 53V57" stroke="#27272A" strokeWidth="2.2" />

            {/* Gold Reins */}
            <path d="M96 34C122 39 148 39 175 34" stroke="#D97706" strokeWidth="1.3" strokeDasharray="3 2" />
            <path d="M96 36C140 43 185 41 226 33" stroke="#D97706" strokeWidth="1.3" />

            {/* Back Reindeer */}
            <g transform="translate(154, 14)">
              <ellipse cx="22" cy="24" rx="11" ry="6" fill="#92400E" />
              <path d="M30 21L35 12L41 14L38 19L32 24Z" fill="#92400E" />
              <path d="M35 12L33 5M35 12L38 6M37 9L40 8" stroke="#78350F" strokeWidth="1.4" strokeLinecap="round" />
              <path d="M14 28L10 38M19 29L18 39M28 28L32 38M31 27L37 36" stroke="#78350F" strokeWidth="2" strokeLinecap="round" />
            </g>

            {/* Lead Reindeer (Rudolph) */}
            <g transform="translate(206, 11)">
              <ellipse cx="22" cy="24" rx="11.5" ry="6.2" fill="#78350F" />
              <path d="M30 21L36 11L43 13.5L39 19L32 24Z" fill="#78350F" />
              <path d="M36 11L34 4M36 11L40 5M38 8L42 7" stroke="#451A03" strokeWidth="1.5" strokeLinecap="round" />
              <circle cx="43.5" cy="14" r="2.3" fill="#EF4444" />
              <path d="M14 28L9 39M19 29L17 40M28 28L33 39M31 27L38 36" stroke="#451A03" strokeWidth="2.1" strokeLinecap="round" />
            </g>
          </svg>
        </div>
      </div>
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/80 backdrop-blur-md">
        <div className="bg-red-900 text-white text-[11px] sm:text-xs py-1.5 px-3 text-center font-medium tracking-wide">
        🎄 Belanja diskon besar-besaran!
      </div>
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <a
              href="#top"
              onClick={() => { setSelectedCategory('all'); setSearchQuery(''); }}
              className="flex items-center gap-2.5 group"
            >
              <span className="w-2 h-2 rounded-full bg-zinc-950 group-hover:scale-125 transition-transform" />
              <span className="font-display font-bold text-lg sm:text-xl tracking-tight text-zinc-950">
                <span className="relative inline-block"><svg viewBox="0 0 32 24" className="w-5 h-4 -top-2.5 -left-2 absolute -rotate-12 pointer-events-none drop-shadow-sm" fill="none"><path d="M5 17C7 8 16 3 26 7C21 10 19 14 19 17H5Z" fill="#DC2626" /><rect x="3" y="15.5" width="18" height="4" rx="2" fill="#FFFFFF" stroke="#E4E4E7" strokeWidth="0.8" /><circle cx="27" cy="7.5" r="2.6" fill="#FFFFFF" stroke="#E4E4E7" strokeWidth="0.8" /></svg>{STORE_NAME_FIRST}</span>.{STORE_NAME_SECOND}
              </span>
            </a>

            {/* Keranjang FIRST, Pesanan at FAR RIGHT EDGE */}
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setIsCartOpen(true)}
                className="relative inline-flex items-center gap-2 px-3 sm:px-3.5 py-2 rounded-xl bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 text-xs sm:text-sm font-medium text-zinc-900 transition-colors cursor-pointer"
                aria-label="Keranjang Belanja"
              >
                <ShoppingBag className="w-4 h-4 text-zinc-800" />
                <span className="hidden sm:inline">Keranjang</span>
                {totalItems > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-zinc-950 text-white text-[11px] font-bold">
                    {totalItems}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsOrdersOpen(true)}
                className="relative inline-flex items-center gap-2 px-3 sm:px-3.5 py-2 rounded-xl bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 text-xs sm:text-sm font-medium text-zinc-900 transition-colors cursor-pointer"
                aria-label="Lacak Pesanan"
              >
                <Package className="w-4 h-4 text-zinc-800" />
                <span>Pesanan</span>
                {myOrderCodes.length > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-600 text-white text-[10px] font-bold">
                    {myOrderCodes.length}
                  </span>
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Main Container */}
        <main id="top" className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-6 lg:px-8 pt-10 sm:pt-14 pb-20">
          {/* Minimal Hero Section */}
          <section className="text-center max-w-4xl mx-auto pt-4 pb-8 sm:pt-6 sm:pb-10">
            <h1 className="font-display font-bold text-zinc-950 leading-none uppercase tracking-[0.06em] text-4xl sm:text-5xl md:text-6xl select-none">
              ESSENTIAL WEAR
            </h1>
          </section>

          {/* Centered Minimalist Smart Search Bar */}
          <section aria-label="Pencarian Produk" className="mb-9 sm:mb-11">
            <div className="relative w-full max-w-lg mx-auto">
              <Search className="w-4 h-4 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                autoComplete="off"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari baju, celana, jaket, topi, atau warna..."
                className="w-full pl-11 pr-11 py-3 rounded-2xl bg-white/95 backdrop-blur-md border border-zinc-200 focus:border-zinc-900 focus:outline-none text-xs sm:text-sm text-zinc-950 placeholder:text-zinc-400 shadow-[0_8px_30px_rgba(0,0,0,0.06)] transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer"
                  aria-label="Hapus pencarian"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </section>

        {/* Xmas Flash Sale — Crimson Velvet Compact Strip */}
        {flashSaleItems.length > 0 && !flashCountdown.expired && (
          <section
            aria-label="Xmas Flash Sale"
            className="mb-7 rounded-2xl p-3 sm:p-4 text-white shadow-lg border border-red-300/25 relative overflow-hidden"
            style={{
              background: 'linear-gradient(135deg, #6B0F1A 0%, #991B1B 50%, #450A0A 100%)',
            }}
          >
            <div
              className="pointer-events-none absolute -top-12 -right-12 w-44 h-44 rounded-full opacity-20"
              style={{ background: 'radial-gradient(circle, #FDE68A 0%, transparent 70%)' }}
            />
            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2.5 mb-3">
              <div className="flex items-center justify-between sm:justify-start gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold tracking-wide bg-white/15 border border-white/25 text-amber-200">
                    🎄 XMAS FLASH SALE
                  </span>
                  <span className="text-[11px] text-red-100/85 font-medium hidden md:inline">
                    Stok terbatas
                  </span>
                </div>
                <div className="flex sm:hidden items-center gap-1">
                  <button
                    type="button"
                    aria-label="Geser kiri"
                    onClick={() => flashScrollRef.current?.scrollBy({ left: -260, behavior: 'smooth' })}
                    className="w-6 h-6 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white text-xs font-bold cursor-pointer"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    aria-label="Geser kanan"
                    onClick={() => flashScrollRef.current?.scrollBy({ left: 260, behavior: 'smooth' })}
                    className="w-6 h-6 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white text-xs font-bold cursor-pointer"
                  >
                    ›
                  </button>
                </div>
              </div>

              <div className="flex flex-col items-center justify-center">
                <span className="text-[9px] uppercase tracking-[0.16em] text-amber-200/90 font-semibold mb-1">
                  Berakhir dalam
                </span>
                <div className="flex items-center gap-1.5 font-mono">
                  {Number(flashCountdown.days) > 0 && (
                    <>
                      <span className="min-w-[34px] h-8 px-1.5 rounded-lg bg-white text-[#7F1D1D] font-black text-[17px] leading-none flex items-center justify-center shadow-sm tabular-nums">
                        {flashCountdown.days}
                      </span>
                      <span className="text-amber-200 font-black text-sm">:</span>
                    </>
                  )}
                  <span className="min-w-[34px] h-8 px-1.5 rounded-lg bg-white text-[#7F1D1D] font-black text-[17px] leading-none flex items-center justify-center shadow-sm tabular-nums">
                    {flashCountdown.hours}
                  </span>
                  <span className="text-amber-200 font-black text-sm">:</span>
                  <span className="min-w-[34px] h-8 px-1.5 rounded-lg bg-white text-[#7F1D1D] font-black text-[17px] leading-none flex items-center justify-center shadow-sm tabular-nums">
                    {flashCountdown.minutes}
                  </span>
                  <span className="text-amber-200 font-black text-sm">:</span>
                  <span className="min-w-[34px] h-8 px-1.5 rounded-lg bg-amber-300 text-[#450A0A] font-black text-[17px] leading-none flex items-center justify-center shadow-sm tabular-nums">
                    {flashCountdown.seconds}
                  </span>
                </div>
              </div>

              <div className="hidden sm:flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  aria-label="Geser kiri"
                  onClick={() => flashScrollRef.current?.scrollBy({ left: -280, behavior: 'smooth' })}
                  className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 flex items-center justify-center text-white text-sm font-bold transition cursor-pointer"
                >
                  ‹
                </button>
                <button
                  type="button"
                  aria-label="Geser kanan"
                  onClick={() => flashScrollRef.current?.scrollBy({ left: 280, behavior: 'smooth' })}
                  className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 flex items-center justify-center text-white text-sm font-bold transition cursor-pointer"
                >
                  ›
                </button>
              </div>
            </div>

            <div
              ref={flashScrollRef}
              className="relative z-10 flex gap-2.5 overflow-x-auto pb-1 scroll-smooth"
            >
              {flashSaleItems.map((item) => {
                const discountPct =
                  item.fakeOriginalPrice > item.price
                    ? Math.round(((item.fakeOriginalPrice - item.price) / item.fakeOriginalPrice) * 100)
                    : 0;
                return (
                  <div
                    key={item.id}
                    onClick={() =>
                      setSelectedProductModal({
                        ...item,
                        price: item.price,
                        originalPrice:
                          item.fakeOriginalPrice > item.price
                            ? item.fakeOriginalPrice
                            : item.originalPrice,
                        tag: '⚡ XMAS FLASH',
                      })
                    }
                    className="w-[126px] sm:w-[138px] shrink-0 bg-white text-zinc-900 rounded-xl overflow-hidden shadow-sm hover:-translate-y-0.5 transition cursor-pointer group border border-white/40"
                  >
                    <div className="aspect-[4/4] bg-zinc-100 relative overflow-hidden">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        loading="lazy"
                      />
                      {discountPct > 0 && (
                        <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-[#881B24] text-amber-200 text-[10px] font-extrabold shadow-sm">
                          -{discountPct}%
                        </span>
                      )}
                    </div>
                    <div className="p-2">
                      <p className="text-[11px] font-semibold text-zinc-800 truncate leading-tight">
                        {item.name}
                      </p>
                      {item.fakeOriginalPrice > item.price && (
                        <p className="text-[10px] text-zinc-400 line-through mt-0.5 leading-tight">
                          {formatRupiah(item.fakeOriginalPrice)}
                        </p>
                      )}
                      <p className="text-xs font-extrabold text-[#881B24] mt-0.5 leading-tight">
                        {formatRupiah(item.price)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

          {/* Product Catalog Section */}
          <section id="katalog" className="scroll-mt-24">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6 border-b border-zinc-200 pb-4">
              <h2 className="font-display font-bold text-xl sm:text-2xl text-zinc-950">
                {searchQuery.trim() ? `Hasil untuk "${searchQuery.trim()}"` : 'Semua Produk'}
              </h2>
              <div className="flex items-center gap-3">
                <span className="text-xs text-zinc-500 font-medium">{filteredProducts.length} Item</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="bg-white/90 border border-zinc-200 rounded-xl px-3 py-1.5 text-xs text-zinc-800 focus:outline-none focus:border-zinc-900 cursor-pointer"
                >
                  <option value="default">Terbaru</option>
                  <option value="price-asc">Harga: Terendah</option>
                  <option value="price-desc">Harga: Tertinggi</option>
                </select>
              </div>
            </div>

            {isLoadingProducts ? (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="rounded-2xl bg-white/90 border border-zinc-200 overflow-hidden animate-pulse">
                    <div className="aspect-[4/5] bg-zinc-100" />
                    <div className="p-4 space-y-2">
                      <div className="h-3 bg-zinc-100 rounded w-1/3" />
                      <div className="h-4 bg-zinc-100 rounded w-3/4" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="rounded-2xl bg-white/95 backdrop-blur-md border border-zinc-200 shadow-xs py-14 px-6 text-center">
                <div className="w-11 h-11 rounded-2xl bg-zinc-100 border border-zinc-200 flex items-center justify-center mx-auto mb-3.5">
                  <SearchX className="w-5 h-5 text-zinc-500" />
                </div>
                <p className="font-display font-semibold text-base text-zinc-950 mb-1.5">
                  Produk tidak ditemukan.
                </p>
                <p className="text-xs text-zinc-500 mb-5">
                  Coba kata kunci lain seperti baju, celana, jaket, topi, atau warna.
                </p>
                <button
                  type="button"
                  onClick={() => { setSelectedCategory('all'); setSearchQuery(''); }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Pencarian</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
                {[...filteredProducts]
                  .sort((a, b) => sortBy === 'price-asc' ? a.price - b.price : sortBy === 'price-desc' ? b.price - a.price : 0)
                  .map((product) => {
                    void setSelectedSizes;
            void setSelectedColors;
                    const colors = (product.colors || []).filter(Boolean);
            const activeColor = selectedColors[product.id] || '';
            const cardHasColors = colors.length > 0;
            const noSizeCard = isNoSizeProduct(product);
            const cardColorStock = getStockForColor(product.stock, activeColor);
            const visibleCardSizes = noSizeCard ? [] : SIZES.filter((sz) => isSizeVisible(cardColorStock, sz));
            const isSoldOut = isManualSoldOut(product) || (noSizeCard
            ? cardHasColors
              ? colors.every((c) => isColorManualSoldOut(product, c) || getNoSizeStockCount(product, c) <= 0)
              : getNoSizeStockCount(product) <= 0
            : cardHasColors
            ? colors.every((c) => {
                if (isColorManualSoldOut(product, c)) return true;
                const cs = getStockForColor(product.stock, c);
                const vs = SIZES.filter((sz) => isSizeVisible(cs, sz));
                return vs.length === 0 || vs.every((sz) => (cs[sz] ?? 0) <= 0);
              })
            : visibleCardSizes.length === 0 || visibleCardSizes.every((sz) => (cardColorStock[sz] ?? 0) <= 0));
            const images = product.images?.length ? product.images : product.image ? [product.image] : [];
            const origPrice = product.originalPrice ?? (product as any).original_price;

                    return (
                      <article
                        key={product.id}
                        onClick={() => setSelectedProductModal(product)}
                        className="group rounded-2xl bg-white border border-zinc-200 hover:border-zinc-400 shadow-[0_4px_20px_rgba(0,0,0,0.04)] hover:shadow-[0_10px_30px_rgba(0,0,0,0.08)] transition-all duration-300 overflow-hidden flex flex-col justify-between cursor-pointer"
                      >
                        <div>
                          <div className="relative aspect-[4/5] bg-zinc-100 border-b border-zinc-200/80 overflow-hidden">
                            {images[0] ? (
                              <img loading="lazy" decoding="async"
                                src={images[0]}
                                alt={product.name}
                                className={`w-full h-full object-contain bg-zinc-100 transition duration-500 ${isSoldOut ? 'grayscale opacity-75' : images[1] ? 'group-hover:opacity-0' : 'group-hover:scale-105'}`}
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-xs text-zinc-400">No Image</div>
                            )}
                            {images[1] && (
                              <img loading="lazy" decoding="async"
                                src={images[1]}
                                alt={`${product.name} - 2`}
                                className={`absolute inset-0 w-full h-full object-contain bg-zinc-100 opacity-0 transition duration-500 ${isSoldOut ? 'hidden' : 'group-hover:opacity-100 group-hover:scale-105'}`}
                              />
                            )}
                            {isSoldOut && (
                              <div className="absolute inset-0 z-10 bg-zinc-950/25 backdrop-blur-[1.5px] flex items-center justify-center p-3">
                                <span className="px-3.5 py-1.5 rounded-full bg-zinc-950/90 text-white border border-white/15 font-display text-[11px] sm:text-xs font-bold tracking-[0.22em] uppercase shadow-lg">
                                  SOLD OUT
                                </span>
                              </div>
                            )}
                            <span className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3 z-20 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md bg-white/90 border border-zinc-200 text-[10px] font-display font-medium tracking-wide text-zinc-700 shadow-xs">
                              {product.category}
                            </span>
                            {!isSoldOut && origPrice && origPrice > product.price && (
                              <span className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 px-2 py-0.5 rounded-md bg-red-800 text-white text-[10px] font-bold uppercase">🎄 XMAS SALE</span>
                            )}
                            {images.length > 1 && (
                              <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-white/85 border border-zinc-200 text-[10px] text-zinc-700">
                                1/{images.length}
                              </span>
                            )}
                          </div>

                          <div className="p-3.5 sm:p-4">
                            <h3 className="font-semibold text-xs sm:text-[15px] text-zinc-900 leading-snug mb-1 group-hover:text-black transition-colors line-clamp-1">
                              {product.name}
                            </h3>
                            <div className="flex flex-col sm:flex-row sm:items-baseline gap-0.5 sm:gap-2">
                              <span className={`font-display font-bold text-[15px] sm:text-base ${isSoldOut ? 'text-zinc-400' : 'text-zinc-950'}`}>
                                {formatRupiah(product.price)}
                              </span>
                              {origPrice && origPrice > product.price && (
                                <span className="text-[11px] sm:text-xs text-zinc-600 font-medium line-through">
                                  {formatRupiah(origPrice)}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        </article>
                    );
                  })}
              </div>
            )}
          </section>

          {/* Minimal Footer */}
          <footer className="mt-16 pt-8 border-t border-zinc-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
            <span className="font-display tracking-wide">© 2026 {STORE_NAME_FIRST}.{STORE_NAME_SECOND} — Official Olshop</span>
            
          </footer>
        </main>
      </div>

      {/* TOAST NOTIFICATION */}
      {cartToast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-4 py-2.5 rounded-full bg-zinc-950 text-white text-xs shadow-xl">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="truncate max-w-[200px] sm:max-w-xs">{cartToast}</span>
          <button
            type="button"
            onClick={() => { setCartToast(''); setIsCartOpen(true); }}
            className="underline font-semibold hover:text-zinc-300 shrink-0 cursor-pointer"
          >
            Lihat
          </button>
        </div>
      )}

      {/* MODALS */}
      <OrderTrackingModal
        isOpen={isOrdersOpen}
        onClose={() => setIsOrdersOpen(false)}
        supabase={supabase}
        formatRupiah={formatRupiah}
        savedOrderCodes={myOrderCodes}
      />

      <ProductDetailModal
        product={selectedProductModal}
        onClose={() => setSelectedProductModal(null)}
        onAddToCart={(product, size, color, qty) => addToCart(product, size, color, false, qty)}
        onBuyNow={(product, size, color, qty) => buyNow(product, size, color, qty)}
        formatRupiah={formatRupiah}
      />

      {/* SLIDE-OVER CART DRAWER (Light Mode) */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-sm" onClick={() => setIsCartOpen(false)}>
          <div
            className="w-full max-w-md bg-white border-l border-zinc-200 h-full flex flex-col justify-between p-5 sm:p-6 overflow-y-auto text-zinc-950 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-zinc-200">
                <h2 className="font-display text-lg font-bold text-zinc-950">Keranjang ({totalItems})</h2>
                <button
                  type="button"
                  onClick={() => setIsCartOpen(false)}
                  className="w-8 h-8 rounded-full bg-zinc-100 text-zinc-600 hover:text-zinc-950 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {cart.length === 0 ? (
                <div className="py-16 text-center space-y-3">
                  <ShoppingBag className="w-10 h-10 text-zinc-300 mx-auto" />
                  <p className="text-sm text-zinc-500">Keranjang belanja masih kosong.</p>
                  <button
                    type="button"
                    onClick={() => setIsCartOpen(false)}
                    className="px-4 py-2 rounded-xl bg-zinc-950 text-white text-xs font-semibold cursor-pointer"
                  >
                    Mulai Belanja
                  </button>
                </div>
              ) : (
                <div className="mt-3">
                  <label className="flex items-center justify-between pb-2.5 mb-1 border-b border-zinc-200 cursor-pointer select-none">
                    <span className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700">
                      <input
                        type="checkbox"
                        checked={allCartSelected}
                        onChange={toggleSelectAllCart}
                        className="w-4 h-4 accent-zinc-950 rounded cursor-pointer"
                      />
                      Pilih Semua ({selectedCart.length}/{cart.length})
                    </span>
                    <span className="text-[11px] text-zinc-400">{selectedCount} pcs dipilih</span>
                  </label>
                  <div className="divide-y divide-zinc-100">
                    {cart.map((item) => {
                      const thumb = item.images?.length ? item.images[0] : item.image || '';
                      const isChecked = item.selected !== false;
                      return (
                        <div key={`${item.id}-${item.size}-${item.color || ''}`} className={`py-3.5 flex items-start gap-3 transition ${isChecked ? '' : 'opacity-50'}`}>
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleCartItem(item.id, item.size, item.color || '')}
                            className="mt-1.5 w-4 h-4 accent-zinc-950 rounded shrink-0 cursor-pointer"
                          />
                          <img loading="lazy" decoding="async" src={thumb} alt={item.name} className="w-16 h-20 rounded-xl object-cover bg-zinc-100 border border-zinc-200 shrink-0" />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="text-xs sm:text-sm font-semibold text-zinc-950 truncate">{item.name}</h4>
                              <button
                                type="button"
                                onClick={() => updateQuantity(item.id, item.size, -item.quantity, item.color || '')}
                                className="text-zinc-400 hover:text-red-600 transition cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            {(item.size || item.color) && (
                              <p className="text-[11px] text-zinc-500 mt-0.5">
                                {item.size && <>Size: <span className="text-zinc-800 font-medium">{item.size}</span></>}
                                {item.size && item.color && ' • '}
                                {item.color && <>Varian: <span className="text-zinc-800 font-medium">{item.color}</span></>}
                              </p>
                            )}
                            <p className="font-display text-xs sm:text-sm font-bold text-zinc-950 mt-1">{formatRupiah(item.price)}</p>
                            <div className="inline-flex items-center gap-2.5 mt-2 bg-zinc-50 border border-zinc-200 rounded-lg px-2 py-1">
                              <button type="button" onClick={() => updateQuantity(item.id, item.size, -1, item.color || '')} className="text-zinc-600 hover:text-zinc-950 cursor-pointer"><Minus className="w-3 h-3" /></button>
                              <span className="text-xs font-semibold w-4 text-center">{item.quantity}</span>
                              <button type="button" onClick={() => updateQuantity(item.id, item.size, 1, item.color || '')} className="text-zinc-600 hover:text-zinc-950 cursor-pointer"><Plus className="w-3 h-3" /></button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <div className="border-t border-zinc-200 pt-4 mt-4 space-y-2.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    autoComplete="off"
                    name="promo_code_entry"
                    value={promoInput}
                    onChange={(e) => { setPromoInput(e.target.value); if (promoApplied) setPromoApplied(false); }}
                    placeholder="Kode promo"
                    className="flex-1 bg-zinc-50 border border-zinc-200 focus:border-zinc-900 rounded-xl px-3 py-2 text-xs text-zinc-950 placeholder:text-zinc-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setPromoApplied(false);
                  if (promoInput.trim()) alert('Kode promo tidak valid!');
                    }}
                    className="px-4 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold transition cursor-pointer"
                  >
                    Pakai
                  </button>
                </div>
                <input type="text" value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Nama penerima..." className="w-full bg-zinc-50 border border-zinc-200 focus:border-zinc-900 rounded-xl px-3 py-2 text-xs text-zinc-950 placeholder:text-zinc-400 focus:outline-none" />
                <input type="tel" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="No. HP / WhatsApp penerima..." className="w-full bg-zinc-50 border border-zinc-200 focus:border-zinc-900 rounded-xl px-3 py-2 text-xs text-zinc-950 placeholder:text-zinc-400 focus:outline-none" />
                <div className="rounded-xl border border-zinc-200 bg-zinc-50/80 p-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-zinc-900">Alamat Pengiriman</span>
                    {selectedDest && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDest(null);
                          setDestQuery('');
                        }}
                        className="text-[11px] font-semibold text-red-600 hover:underline cursor-pointer"
                      >
                        Ganti Wilayah
                      </button>
                    )}
                  </div>

                  {!selectedDest ? (
                    <div className="relative">
                      <input
                        type="text"
                        value={destQuery}
                        onChange={(e) => setDestQuery(e.target.value)}
                        placeholder="1. Ketik Kecamatan / Kota / Kode Pos tujuan dulu..."
                        className="w-full bg-white border border-zinc-200 focus:border-zinc-900 rounded-xl px-3 py-2 text-xs text-zinc-950 placeholder:text-zinc-400 focus:outline-none"
                      />
                      {isSearchingDest && (
                        <span className="absolute right-3 top-2 text-[11px] text-zinc-400">Mencari...</span>
                      )}
                      {destResults.length > 0 && (
                        <div className="mt-1.5 max-h-44 overflow-y-auto rounded-xl border border-zinc-200 bg-white shadow-lg divide-y divide-zinc-100">
                          {destResults.some((x) => x.id <= -100 && x.id >= -600) && !forceRemoteSearch && (
                            <button
                              type="button"
                              onClick={() => setForceRemoteSearch(true)}
                              className="w-full text-left px-3 py-1.5 bg-zinc-50 hover:bg-zinc-100 text-[10px] font-semibold text-zinc-600 flex items-center justify-between cursor-pointer"
                            >
                              <span>Area Jabodetabek Flat Rp 10.000</span>
                              <span className="underline text-zinc-900">Cari luar Jabodetabek →</span>
                            </button>
                          )}
                          {destResults.map((d) => {
                            const jabo = /(JAKARTA|BOGOR|DEPOK|TANGERANG|BEKASI)/i.test(`${d.city_name} ${d.label}`);
                            return (
                              <button
                                key={d.id}
                                type="button"
                                onClick={() => {
                                  setSelectedDest(d);
                                  setDestQuery(d.label);
                                  setDestResults([]);
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-zinc-50 transition flex items-start justify-between gap-2 cursor-pointer"
                              >
                                <span className="text-[11px] text-zinc-800 leading-snug">{d.label}</span>
                                {jabo && (
                                  <span className="shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    Flat 10rb
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                      <p className="text-[10px] text-zinc-400 mt-1 px-0.5">Pilih wilayah tujuan terlebih dahulu untuk mengisi detail jalan & menghitung ongkir otomatis.</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="rounded-lg bg-white border border-zinc-200 px-2.5 py-1.5">
                        <p className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold">Wilayah Tujuan Terkunci</p>
                        <p className="text-[11px] font-semibold text-zinc-900 leading-snug">{selectedDest.label}</p>
                      </div>

                      <textarea
                        rows={2}
                        value={customerAddress}
                        onChange={(e) => setCustomerAddress(e.target.value)}
                        placeholder={`Detail jalan, no. rumah, RT/RW, patokan di ${selectedDest.district_name || selectedDest.city_name}...`}
                        className="w-full bg-white border border-zinc-200 focus:border-zinc-900 rounded-xl px-3 py-2 text-xs text-zinc-950 placeholder:text-zinc-400 focus:outline-none resize-none"
                      />

                      {isLoadingShipping && (
                        <p className="text-[11px] text-zinc-500">Menghitung ongkir dari Cibinong...</p>
                      )}
                      {shippingError && (
                        <p className="text-[11px] text-red-600">{shippingError}</p>
                      )}
                      {shippingOptions.length > 0 && (
                        <div className="grid grid-cols-1 gap-1.5 pt-0.5">
                          {shippingOptions.map((opt, idx) => {
                            const active = selectedShipping?.courier === opt.courier && selectedShipping?.service === opt.service;
                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => setSelectedShipping(opt)}
                                className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-left transition cursor-pointer ${active ? 'border-zinc-950 bg-white shadow-xs' : 'border-zinc-200 bg-zinc-100/70 hover:bg-white'}`}
                              >
                                <div>
                                  <p className="text-[11px] font-bold text-zinc-900">
                                    {opt.courier} {opt.service}
                                  </p>
                                  <p className="text-[10px] text-zinc-500">Est. {opt.etd}</p>
                                </div>
                                <span className="text-xs font-bold text-zinc-950">{formatRupiah(opt.cost)}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
                <div className="space-y-1.5 pt-1 text-xs">
                  <div className="flex justify-between text-zinc-500"><span>Subtotal</span><span className="text-zinc-900 font-medium">{formatRupiah(subtotal)}</span></div>
                  <div className="flex justify-between text-zinc-500">
                    <span>Ongkir {selectedShipping ? `(${selectedShipping.courier} ${selectedShipping.service})` : ''}</span>
                    <span className="text-zinc-900 font-medium">{selectedShipping ? formatRupiah(shippingCost) : 'Pilih tujuan'}</span>
                  </div>
{promoApplied && <div className="flex justify-between text-emerald-700 font-medium"><span>Diskon OFFICIALWS (5%)</span><span>-{formatRupiah(discount)}</span></div>}
                  <div className="flex justify-between text-sm font-bold text-zinc-950 pt-1.5 border-t border-zinc-200"><span>Total Bayar</span><span className="font-display text-base">{formatRupiah(total)}</span></div>
                </div>
                {isOngkirQuotaExhausted && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] leading-relaxed">
                    <p className="font-semibold">Cek ongkir otomatis sedang penuh hari ini.</p>
                    <p className="mt-0.5">Silakan klik tombol <strong>WhatsApp</strong> di bawah untuk konfirmasi ongkir &amp; pembayaran langsung dengan admin.</p>
                  </div>
                )}
                <button
                  type="button"
                  disabled={selectedCart.length === 0 || isOngkirQuotaExhausted}
                  onClick={handleOpenQris}
                  className="w-full py-3 rounded-xl bg-zinc-950 hover:bg-zinc-800 disabled:bg-zinc-200 disabled:text-zinc-400 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition cursor-pointer disabled:cursor-not-allowed shadow-md shadow-zinc-950/10"
                >
                  <ShoppingBag className="w-4 h-4" /> {selectedCart.length === 0 ? 'Pilih Barang Dulu' : isOngkirQuotaExhausted ? 'Lanjut via WhatsApp di Bawah' : `Lanjut ke Pembayaran (${selectedCount})`}
                </button>
                <button
                  type="button"
                  onClick={handleCheckoutWhatsApp}
                  className={`w-full py-2.5 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer ${isOngkirQuotaExhausted ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20' : 'bg-white hover:bg-zinc-50 border border-zinc-200 text-zinc-600 hover:text-zinc-950 text-[11px] font-medium'}`}
                >
                  <Phone className="w-3.5 h-3.5" /> Tanya / Pesan via WhatsApp jika ada kendala
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* PAYMENT POPUP MODAL (Light Mode + QRIS + Bukti TF) */}
      {isQrisOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm p-4" onClick={() => !isConfirmingOrder && setIsQrisOpen(false)}>
          <div className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl bg-white border border-zinc-200 p-5 sm:p-6 text-zinc-950 shadow-2xl space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
              <div className="flex items-center gap-2">
                <QrCode className="w-5 h-5 text-zinc-950" />
                <h3 className="font-display text-base sm:text-lg font-bold text-zinc-950">Selesaikan Pembayaran</h3>
              </div>
              <button type="button" onClick={() => setIsQrisOpen(false)} className="w-8 h-8 rounded-full bg-zinc-100 text-zinc-600 hover:text-zinc-950 flex items-center justify-center cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            {orderSuccess ? (
              <div className="py-6 text-center space-y-3">
                <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
                <h4 className="font-display text-xl font-bold text-zinc-950">Pesanan Diterima!</h4>
                <p className="text-xs text-zinc-500">Kode Order: <strong className="text-zinc-950 font-mono">{orderSuccess.id}</strong></p>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  Bukti transfer sebesar <strong className="text-zinc-950">{formatRupiah(orderSuccess.total)}</strong> sudah otomatis diterima admin. Kami akan segera memproses pesanan kamu.
                </p>
                <div className="space-y-2 pt-2">
                  <button type="button" onClick={() => { setIsQrisOpen(false); setIsOrdersOpen(true); }} className="w-full py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white font-bold text-xs transition cursor-pointer">
                    Lihat Status &amp; Jadwal Pengiriman
                  </button>
                  <button type="button" onClick={() => setIsQrisOpen(false)} className="w-full py-2.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-medium text-xs transition cursor-pointer">
                    Kembali ke Toko
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="rounded-xl bg-zinc-50 border border-zinc-200 p-3.5 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] text-zinc-500">Total yang harus dibayar</p>
                    <p className="font-display text-xl font-bold text-zinc-950">{formatRupiah(total)}</p>
                  </div>
                  <button type="button" onClick={() => { navigator.clipboard?.writeText(String(total)); setCopiedNominal(true); setTimeout(() => setCopiedNominal(false), 1800); }} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-zinc-200 hover:border-zinc-400 text-[11px] font-medium text-zinc-800 transition cursor-pointer">
                    {copiedNominal ? <><Check className="w-3.5 h-3.5 text-emerald-600" /> Tersalin</> : <><Copy className="w-3.5 h-3.5" /> Salin Nominal</>}
                  </button>
                </div>

                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod((prev) => (prev === 'qris' ? null : 'qris'))}
                      className={`px-3 py-2 rounded-xl border text-left transition cursor-pointer flex items-center justify-between ${paymentMethod === 'qris' ? 'border-zinc-950 bg-zinc-950 text-white' : 'border-zinc-200 bg-zinc-50 hover:border-zinc-400 text-zinc-900'}`}
                    >
                      <div>
                        <p className="text-xs font-bold leading-tight">QRIS</p>
                        <p className={`text-[10px] ${paymentMethod === 'qris' ? 'text-zinc-300' : 'text-zinc-500'}`}>All Bank / E-Wallet</p>
                      </div>
                      <span className="text-[10px] font-semibold">{paymentMethod === 'qris' ? 'Tutup' : 'Pilih'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentMethod((prev) => (prev === 'bca' ? null : 'bca'))}
                      className={`px-3 py-2 rounded-xl border text-left transition cursor-pointer flex items-center justify-between ${paymentMethod === 'bca' ? 'border-zinc-950 bg-zinc-950 text-white' : 'border-zinc-200 bg-zinc-50 hover:border-zinc-400 text-zinc-900'}`}
                    >
                      <div>
                        <p className="text-xs font-bold leading-tight">Transfer BCA</p>
                        <p className={`text-[10px] ${paymentMethod === 'bca' ? 'text-zinc-300' : 'text-zinc-500'}`}>a.n. Agnes Lestary</p>
                      </div>
                      <span className="text-[10px] font-semibold">{paymentMethod === 'bca' ? 'Tutup' : 'Pilih'}</span>
                    </button>
                  </div>

                  {!paymentMethod && (
                    <p className="text-[11px] text-zinc-400 text-center py-1">Ketuk QRIS atau Transfer BCA di atas untuk menampilkan detail pembayaran</p>
                  )}

                  {paymentMethod === 'qris' && (
                    <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-3 flex flex-col items-center">
                      <img loading="lazy" decoding="async" src="/qris.png" alt="QRIS WS.STORE" className="w-full max-w-[240px] rounded-lg object-contain bg-white p-2 border border-zinc-100" />
                      <p className="text-[11px] text-zinc-500 mt-2 text-center">Scan kode di atas pakai aplikasi bank atau e-wallet apa saja</p>
                      <a href="/qris.png" download="QRIS-WS-STORE.png" className="mt-2.5 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-[11px] font-semibold transition">
                        <Download className="w-3.5 h-3.5" /> Simpan Gambar QRIS
                      </a>
                    </div>
                  )}

                  {paymentMethod === 'bca' && (
                    <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">Bank Central Asia (BCA)</p>
                          <p className="font-display text-base font-bold tracking-wide text-zinc-950">4040622727</p>
                          <p className="text-xs font-medium text-zinc-700">a.n. Agnes Lestary</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText('4040622727');
                            setCopiedRek(true);
                            setTimeout(() => setCopiedRek(false), 1800);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-zinc-200 hover:border-zinc-400 text-[11px] font-semibold text-zinc-800 transition cursor-pointer shrink-0"
                        >
                          {copiedRek ? <><Check className="w-3.5 h-3.5 text-emerald-600" /> Tersalin</> : <><Copy className="w-3.5 h-3.5" /> Salin Rek</>}
                        </button>
                      </div>
                      <p className="text-[11px] text-zinc-500 border-t border-zinc-200/80 pt-1.5">Transfer sesuai nominal total di atas, lalu upload bukti transfer di bawah.</p>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-medium text-zinc-700">Upload Bukti Transfer (Wajib)</label>
                  <label className="flex flex-col items-center justify-center w-full border-2 border-dashed border-zinc-300 hover:border-zinc-900 rounded-xl p-4 cursor-pointer bg-zinc-50 transition">
                    {proofPreview ? (
                      <img loading="lazy" decoding="async" src={proofPreview} alt="Bukti Transfer" className="max-h-44 rounded-lg object-contain" />
                    ) : (
                      <div className="text-center space-y-1">
                        <Upload className="w-5 h-5 text-zinc-700 mx-auto" />
                        <p className="text-xs text-zinc-800 font-medium">Pilih foto / screenshot bukti bayar</p>
                        <p className="text-[10px] text-zinc-400">JPG / PNG</p>
                      </div>
                    )}
                    <input type="file" accept="image/*" onChange={handleProofFileChange} className="hidden" />
                  </label>
                </div>

                <button type="button" disabled={isConfirmingOrder || isScanningProof || !proofPreview} onClick={handleConfirmQrisOrder} className="w-full py-3 rounded-xl bg-zinc-950 hover:bg-zinc-800 disabled:bg-zinc-200 disabled:text-zinc-400 text-white font-bold text-xs sm:text-sm transition cursor-pointer disabled:cursor-not-allowed">
                  {isScanningProof ? 'Memverifikasi Bukti Transfer...' : isConfirmingOrder ? 'Mengirim Pesanan...' : 'Konfirmasi Pembayaran'}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    
      {/* Official Footer */}
      {!isAdminRoute && (
        <footer className="border-t border-zinc-200 bg-white/80 backdrop-blur-sm mt-12">
          <div className="max-w-6xl mx-auto px-4 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
            <div className="text-center sm:text-left">
              <p className="font-bold text-zinc-900 tracking-tight">WS.STORE</p>
              <p className="text-[11px] text-zinc-400">WS.STORE Official Support • Pengiriman dari Cibinong, Kab. Bogor</p>
            </div>
            <a
              href="https://wa.me/6281295108858?text=Halo%20kak%2C%20Aku%20mau%20minta%20tolong%20dong%20%F0%9F%98%8A"
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-2.5 px-4 py-2 rounded-full border border-zinc-200 bg-zinc-50/80 hover:bg-zinc-950 hover:text-white hover:border-zinc-950 text-zinc-900 text-[11px] tracking-wide transition-all duration-200 shadow-2xs"
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current shrink-0 text-emerald-600 group-hover:text-emerald-400 transition-colors" aria-hidden="true"><path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.15 1.6 5.95L0 24l6.33-1.66a11.87 11.87 0 0 0 5.73 1.46h.01c6.55 0 11.89-5.34 11.89-11.9 0-3.18-1.24-6.17-3.44-8.42ZM12.07 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.76.98 1-3.66-.24-.38a9.84 9.84 0 0 1-1.51-5.25c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.13 1.03 7 2.9a9.83 9.83 0 0 1 2.9 7c0 5.46-4.44 9.89-9.89 9.89Zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.47-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35Z"/></svg>
              <span className="font-medium">WhatsApp Official</span>
              <span className="text-zinc-300 group-hover:text-zinc-600">•</span>
              <span className="font-semibold">+62 812-9510-8858</span>
            </a>
          </div>
        </footer>
      )}
</div>
  );
}
