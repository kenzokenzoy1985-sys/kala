import { useState, useEffect } from 'react';
import { Package, RefreshCw, Save, Eye, X, Check, Phone, Search, Copy, Trash2 } from 'lucide-react';

interface AdminOrder {
  id: string;
  order_code?: string;
  created_at: string;
  customer_name: string;
  customer_phone?: string;
  customer_address: string;
  items: { name: string; size: string; color?: string; quantity: number; price: number }[];
  total: number;
  proof_url?: string;
  status: string;
  courier?: string;
  tracking_number?: string;
  shipping_estimate?: string;
}

interface AdminOrdersSectionProps {
  supabase: any;
  formatRupiah: (amount: number) => string;
  onPendingCountChange?: (count: number) => void;
}

const STATUS_LABEL: Record<string, string> = {
  pending: 'Menunggu Konfirmasi',
  packed: 'Sedang Dikemas',
  shipped: 'Dalam Pengiriman',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
};

const STATUS_BADGE: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800 border-amber-200',
  packed: 'bg-sky-100 text-sky-800 border-sky-200',
  shipped: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  completed: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  cancelled: 'bg-red-100 text-red-800 border-red-200',
};

export function AdminOrdersSection({ supabase, formatRupiah, onPendingCountChange }: AdminOrdersSectionProps) {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [drafts, setDrafts] = useState<Record<string, { status: string; courier: string; tracking_number: string; shipping_estimate: string }>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [previewProof, setPreviewProof] = useState<string | null>(null);

  const syncPendingCount = (list: AdminOrder[]) => {
    onPendingCountChange?.(list.filter((o) => o.status === 'pending').length);
  };

  const fetchOrders = async () => {
    if (!supabase) return;
    setLoading(true);
    try {
      const { data } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      const list = (data as AdminOrder[]) || [];
      setOrders(list);
      syncPendingCount(list);
      const initial: Record<string, { status: string; courier: string; tracking_number: string; shipping_estimate: string }> = {};
      list.forEach((o) => {
        initial[o.id] = {
          status: o.status || 'pending',
          courier: o.courier || '',
          tracking_number: o.tracking_number || '',
          shipping_estimate: o.shipping_estimate || 'Estimasi dikirim dalam 1x24 jam setelah konfirmasi',
        };
      });
      setDrafts(initial);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const isCancelStatus = (s?: string | null) => {
    const v = (s || '').toLowerCase();
    return v.includes('batal') || v.includes('cancel');
  };

  const adjustStockForOrder = async (order: AdminOrder, deltaSign: 1 | -1) => {
    if (!supabase || !Array.isArray(order.items) || order.items.length === 0) return;
    const qtyByProd: Record<string, Record<string, number>> = {};
    for (const rawItem of order.items as any[]) {
      const prodId = String(rawItem?.id || rawItem?.product_id || '').trim();
      const size = String(rawItem?.size || '').trim();
      const qty = Number(rawItem?.quantity) || 0;
      if (!prodId || !size || qty <= 0) continue;
      if (!qtyByProd[prodId]) qtyByProd[prodId] = {};
      qtyByProd[prodId][size] = (qtyByProd[prodId][size] || 0) + qty;
    }
    const prodIds = Object.keys(qtyByProd);
    if (prodIds.length === 0) return;
    const { data: prodRows, error: fetchProdErr } = await supabase
      .from('products')
      .select('id, stock')
      .in('id', prodIds);
    if (fetchProdErr || !prodRows) return;
    for (const row of prodRows as any[]) {
      const nextStock: Record<string, number> = { ...(row.stock || {}) };
      for (const [sz, q] of Object.entries(qtyByProd[row.id] || {})) {
        nextStock[sz] = Math.max(0, (Number(nextStock[sz]) || 0) + deltaSign * q);
      }
      await supabase.from('products').update({ stock: nextStock }).eq('id', row.id);
    }
  };

  const handleSave = async (orderId: string) => {
    if (!supabase || !drafts[orderId]) return;
    setSavingId(orderId);
    try {
      const d = drafts[orderId];
      const prevOrder = orders.find((o) => o.id === orderId);
      const wasCancelled = isCancelStatus(prevOrder?.status);
      const nowCancelled = isCancelStatus(d.status);
      const { error } = await supabase
        .from('orders')
        .update({
          status: d.status,
          courier: d.courier.trim() || null,
          tracking_number: d.tracking_number.trim() || null,
          shipping_estimate: d.shipping_estimate.trim() || null,
        })
        .eq('id', orderId);
      if (error) throw error;
      if (prevOrder && wasCancelled !== nowCancelled) {
        await adjustStockForOrder(prevOrder, nowCancelled ? 1 : -1);
      }
      setOrders((prev) => {
        const next = prev.map((o) => (o.id === orderId ? { ...o, ...d } : o));
        syncPendingCount(next);
        return next;
      });
      setSavedId(orderId);
      setTimeout(() => setSavedId(null), 2000);
    } catch (err) {
      console.error(err);
      alert('Gagal menyimpan update pesanan.');
    } finally {
      setSavingId(null);
    }
  };

  const handleCopyAddress = (order: AdminOrder) => {
    const code = order.order_code || ('#' + order.id.slice(0, 6).toUpperCase());
    const itemsText = (order.items || [])
      .map((it) => `- ${it.name} (${it.size}${it.color ? ', ' + it.color : ''}) x${it.quantity}`)
      .join('\n');
    const text = [
      `Order: ${code}`,
      `Penerima: ${order.customer_name}`,
      `No. HP: ${order.customer_phone || '-'}`,
      `Alamat: ${order.customer_address}`,
      `Pesanan:\n${itemsText}`,
    ].join('\n');
    navigator.clipboard?.writeText(text);
    setCopiedId(order.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleDeleteOrder = async (order: AdminOrder) => {
    const code = order.order_code || ('#' + order.id.slice(0, 6).toUpperCase());
    if (!window.confirm(`Hapus pesanan ${code} atas nama ${order.customer_name}? Data tidak bisa dikembalikan.`)) return;
    if (!supabase) return;
    setDeletingId(order.id);
    try {
      const { error } = await supabase.from('orders').delete().eq('id', order.id);
      if (error) throw error;
      if (!isCancelStatus(order.status)) {
        await adjustStockForOrder(order, 1);
      }
      setOrders((prev) => {
        const next = prev.filter((o) => o.id !== order.id);
        syncPendingCount(next);
        return next;
      });
    } catch (err) {
      console.error(err);
      alert('Gagal menghapus pesanan. Pastikan SQL policy DELETE di Supabase sudah dijalankan.');
    } finally {
      setDeletingId(null);
    }
  };

  const openWhatsAppNotify = (order: AdminOrder) => {
    const raw = (order.customer_phone || '').replace(/\D/g, '');
    if (!raw) {
      alert('Nomor HP pembeli tidak tersedia.');
      return;
    }
    const phone = raw.startsWith('0') ? '62' + raw.slice(1) : raw;
    const d = drafts[order.id] || order;
    const code = order.order_code || ('#' + order.id.slice(0, 6).toUpperCase());
    const statusText = STATUS_LABEL[d.status] || d.status;
    const msg = [
      `Halo kak *${order.customer_name}*, update pesanan *${code}* di *WS.STORE*:`,
      '',
      `• Status: *${statusText}*`,
      d.shipping_estimate ? `• Info Kirim: ${d.shipping_estimate}` : null,
      d.courier ? `• Kurir: ${d.courier}` : null,
      d.tracking_number ? `• No. Resi: *${d.tracking_number}*` : null,
      '',
      'Kakak juga bisa pantau status pesanan langsung di menu *Pesanan* di website kami. Terima kasih!'
    ].filter((v) => v !== null).join('\n');
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const counts = {
    all: orders.length,
    pending: orders.filter((o) => o.status === 'pending').length,
    packed: orders.filter((o) => o.status === 'packed').length,
    shipped: orders.filter((o) => o.status === 'shipped').length,
    completed: orders.filter((o) => o.status === 'completed').length,
  };

  const filtered = orders.filter((o) => {
    if (filterStatus !== 'all' && o.status !== filterStatus) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const cleanQ = q.replace(/^#/, '');
    const code = (o.order_code || ('#' + o.id.slice(0, 6))).toLowerCase();
    const matchCode = code.includes(q) || code.replace(/^#/, '').includes(cleanQ) || o.id.toLowerCase().includes(cleanQ);
    const matchCustomer = (o.customer_name || '').toLowerCase().includes(q) || (o.customer_phone || '').toLowerCase().includes(q);
    const matchResi = (o.tracking_number || '').toLowerCase().includes(q);
    const matchItem = (o.items || []).some((it) => (it.name || '').toLowerCase().includes(q));
    return matchCode || matchCustomer || matchResi || matchItem;
  });

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-neutral-200 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-black text-white flex items-center justify-center shrink-0">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-neutral-900">Kelola Pesanan Masuk</h1>
            <p className="text-xs text-neutral-500">Cek bukti bayar, salin alamat, update status pengiriman, dan input resi</p>
          </div>
        </div>
        <button
          type="button"
          onClick={fetchOrders}
          className="self-start sm:self-center inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-neutral-300 hover:bg-neutral-100 text-xs font-semibold text-neutral-700 transition cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh Data
        </button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          {[
            { key: 'all', label: `Semua (${counts.all})` },
            { key: 'pending', label: `Menunggu (${counts.pending})` },
            { key: 'packed', label: `Dikemas (${counts.packed})` },
            { key: 'shipped', label: `Dikirim (${counts.shipped})` },
            { key: 'completed', label: `Selesai (${counts.completed})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilterStatus(tab.key)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition cursor-pointer ${filterStatus === tab.key ? 'bg-black text-white border-black' : 'bg-white text-neutral-600 border-neutral-200 hover:border-neutral-400'}`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-72 shrink-0">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari kode order, nama, HP, resi..."
            className="w-full bg-white border border-neutral-300 focus:border-black rounded-xl pl-9 pr-8 py-2 text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none transition"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {loading && orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-neutral-200 p-12 text-center text-sm text-neutral-500">
          Memuat daftar pesanan...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-neutral-200 p-12 text-center space-y-2">
          <Package className="w-9 h-9 text-neutral-300 mx-auto" />
          <p className="text-sm font-medium text-neutral-600">Tidak ada pesanan yang cocok.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => {
            const d = drafts[order.id] || { status: order.status, courier: '', tracking_number: '', shipping_estimate: '' };
            const code = order.order_code || ('#' + order.id.slice(0, 6).toUpperCase());
            const badge = STATUS_BADGE[order.status] || STATUS_BADGE.pending;

            return (
              <div key={order.id} className="bg-white rounded-2xl border border-neutral-200 p-5 shadow-sm space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-neutral-100">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-base text-neutral-900">{code}</span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${badge}`}>
                        {STATUS_LABEL[order.status] || order.status}
                      </span>
                      <span className="text-xs text-neutral-400">
                        {new Date(order.created_at).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-xs text-neutral-700 mt-1.5">
                      <strong>{order.customer_name}</strong> • {order.customer_phone || '-'}
                    </p>
                    <p className="text-xs text-neutral-500 mt-0.5">{order.customer_address}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="text-right mr-1">
                      <p className="text-[11px] text-neutral-400">Total Bayar</p>
                      <p className="font-bold text-base text-neutral-900">{formatRupiah(order.total)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyAddress(order)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-neutral-200 hover:bg-neutral-100 text-xs font-semibold text-neutral-700 transition cursor-pointer"
                    >
                      {copiedId === order.id ? <><Check className="w-3.5 h-3.5 text-emerald-600" /> Tersalin</> : <><Copy className="w-3.5 h-3.5" /> Salin Alamat</>}
                    </button>
                    {order.proof_url && (
                        <button
                          type="button"
                          onClick={async () => {
                            if (!confirm('Hapus foto bukti transfer ini biar hemat database? (Data pesanan tetap aman)')) return;
                            await supabase.from('orders').update({ proof_url: '' }).eq('id', order.id);
                            setOrders((prev: any[]) => prev.map((it) => it.id === order.id ? { ...it, proof_url: '' } : it));
                          }}
                          className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-xs font-semibold transition cursor-pointer"
                        >
                          Hapus Bukti TF
                        </button>
                      )}
                      {order.proof_url && (
                      <button
                        type="button"
                        onClick={() => setPreviewProof(order.proof_url || null)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-xs font-semibold text-neutral-800 transition cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" /> Bukti TF
                      </button>
                    )}
                  </div>
                </div>

                <div className="bg-neutral-50 rounded-xl p-3 text-xs text-neutral-700 space-y-1.5">
                  {(order.items || []).map((it, idx) => (
                    <div key={idx} className="flex justify-between gap-2">
                      <span>• <strong>{it.name}</strong> (Size {it.size}{it.color ? `, ${it.color}` : ''}) × {it.quantity}</span>
                      <span className="font-semibold text-neutral-900 shrink-0">{formatRupiah(it.price * it.quantity)}</span>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Status Pesanan</label>
                    <select
                      value={d.status}
                      onChange={(e) => setDrafts((p) => ({ ...p, [order.id]: { ...d, status: e.target.value } }))}
                      className="w-full border border-neutral-300 rounded-xl px-3 py-2 text-sm text-neutral-900 bg-white focus:outline-none focus:border-black"
                    >
                      <option value="pending">Menunggu Konfirmasi</option>
                      <option value="packed">Sedang Dikemas</option>
                      <option value="shipped">Dalam Pengiriman</option>
                      <option value="completed">Selesai</option>
                      <option value="cancelled">Dibatalkan</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Jadwal / Estimasi Kirim</label>
                    <input
                      type="text"
                      value={d.shipping_estimate}
                      onChange={(e) => setDrafts((p) => ({ ...p, [order.id]: { ...d, shipping_estimate: e.target.value } }))}
                      placeholder="Misal: Dikirim hari ini jam 20.00 WIB"
                      className="w-full border border-neutral-300 rounded-xl px-3 py-2 text-sm text-neutral-900 focus:outline-none focus:border-black"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Kurir / Ekspedisi</label>
                    <input
                      type="text"
                      value={d.courier}
                      onChange={(e) => setDrafts((p) => ({ ...p, [order.id]: { ...d, courier: e.target.value } }))}
                      placeholder="J&T Express / JNE / SiCepat / SPX"
                      className="w-full border border-neutral-300 rounded-xl px-3 py-2 text-sm text-neutral-900 focus:outline-none focus:border-black"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Nomor Resi</label>
                    <input
                      type="text"
                      value={d.tracking_number}
                      onChange={(e) => setDrafts((p) => ({ ...p, [order.id]: { ...d, tracking_number: e.target.value } }))}
                      placeholder="Masukkan nomor resi pengiriman..."
                      className="w-full border border-neutral-300 rounded-xl px-3 py-2 text-sm text-neutral-900 focus:outline-none focus:border-black"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-neutral-100">
                  <button
                    type="button"
                    disabled={deletingId === order.id}
                    onClick={() => handleDeleteOrder(order)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-red-600 hover:bg-red-50 text-xs font-semibold transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> {deletingId === order.id ? 'Menghapus...' : 'Hapus'}
                  </button>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openWhatsAppNotify(order)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition cursor-pointer"
                    >
                      <Phone className="w-3.5 h-3.5" /> Kabarin via WA
                    </button>
                    <button
                      type="button"
                      disabled={savingId === order.id}
                      onClick={() => handleSave(order.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-black hover:bg-neutral-800 text-white text-xs font-semibold transition cursor-pointer"
                    >
                      {savedId === order.id ? <><Check className="w-3.5 h-3.5 text-emerald-400" /> Tersimpan</> : <><Save className="w-3.5 h-3.5" /> Simpan Update</>}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {previewProof && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={() => setPreviewProof(null)}>
          <div className="relative max-w-md w-full bg-white rounded-2xl p-3" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setPreviewProof(null)} className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-black text-white flex items-center justify-center">
              <X className="w-4 h-4" />
            </button>
            <img src={previewProof} alt="Bukti Transfer" className="w-full max-h-[80vh] object-contain rounded-xl" />
          </div>
        </div>
      )}
    </div>
  );
}
