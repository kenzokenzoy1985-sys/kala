
const API_KEY = process.env.RAJAONGKIR_API_KEY || "tnAg39eXolIa9THFcSbDuraTRPjbK1rB";
const LOCKED_ORIGIN_ID = 8186;
const BASES = [
  "https://rajaongkir.komerce.id/api/v1",
  "https://api-sandbox.collaborator.komerce.id/api/v1"
];

global.__wsOriginId = LOCKED_ORIGIN_ID || global.__wsOriginId || null;
global.__wsSearchCache = global.__wsSearchCache || new Map();
global.__wsCostCache = global.__wsCostCache || new Map();

function isJabodetabek(text = "") {
  return /(JAKARTA|BOGOR|DEPOK|TANGERANG|BEKASI)/i.test(String(text));
}

async function fetchKomerce(path, init = {}) {
  let lastErr = null;
  for (const base of BASES) {
    try {
      const res = await fetch(base + path, {
        ...init,
        headers: { key: API_KEY, ...(init.headers || {}) }
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json && Array.isArray(json.data)) return json.data;
      lastErr = (json && json.meta && json.meta.message) || `HTTP ${res.status}`;
    } catch (e) {
      lastErr = e.message;
    }
  }
  throw new Error(lastErr || "Kuota atau koneksi RajaOngkir sedang sibuk");
}

async function getOriginId() {
  if (global.__wsOriginId) return global.__wsOriginId;
  const list = await fetchKomerce("/destination/domestic-destination?search=Cibinong&limit=10&offset=0");
  const cibinong = list.find((d) => /cibinong/i.test(d.district_name || d.label) && /bogor/i.test(d.city_name || d.label)) || list[0];
  if (!cibinong) throw new Error("Origin Cibinong tidak ditemukan");
  global.__wsOriginId = cibinong.id;
  return cibinong.id;
}

async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS");
  res.setHeader("Cache-Control", "s-maxage=86400, stale-while-revalidate=604800");
  if (req.method === "OPTIONS") return res.status(200).end();

  const { action, q, destination, weight, city } = req.query || {};

  try {
    if (action === "search") {
      const query = String(q || "").trim();
      if (query.length < 3) return res.status(200).json({ data: [] });
      const key = query.toLowerCase();
      if (global.__wsSearchCache.has(key)) {
        return res.status(200).json({ data: global.__wsSearchCache.get(key), cached: true });
      }
      const data = await fetchKomerce(`/destination/domestic-destination?search=${encodeURIComponent(query)}&limit=10&offset=0`);
      global.__wsSearchCache.set(key, data);
      return res.status(200).json({ data });
    }

    if (action === "cost") {
      if (isJabodetabek(city)) {
        return res.status(200).json({
          data: [{
            courier: "JABODETABEK",
            service: "Flat Rate",
            description: "Reguler Jabodetabek (JNE / J&T / SiCepat)",
            cost: 10000,
            etd: "1-2 hari",
            isJabodetabek: true
          }],
          jabodetabek: true
        });
      }

      const destId = Number(destination);
      const weightGrams = Math.max(1000, Number(weight) || 1000);
      if (!destId || destId < 0) return res.status(400).json({ error: "Destination ID manual" });

      const cacheKey = `${destId}_${weightGrams}`;
      if (global.__wsCostCache.has(cacheKey)) {
        return res.status(200).json({ data: global.__wsCostCache.get(cacheKey), cached: true });
      }

      const originId = await getOriginId();
      const body = new URLSearchParams({
        origin: String(originId),
        destination: String(destId),
        weight: String(weightGrams),
        courier: "jne:jnt:sicepat:anteraja:pos",
        price: "lowest"
      });

      const raw = await fetchKomerce("/calculate/domestic-cost", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString()
      });

      const formatted = raw
        .filter((r) => Number(r.cost) > 0)
        .map((r) => ({
          courier: String(r.code || r.name || "").toUpperCase(),
          service: r.service || "REG",
          description: r.description || r.name || "",
          cost: Number(r.cost),
          etd: r.etd ? String(r.etd).replace(/hari/gi, "").trim() + " hari" : "2-4 hari"
        }))
        .sort((a, b) => a.cost - b.cost)
        .slice(0, 6);

      if (formatted.length > 0) {
        global.__wsCostCache.set(cacheKey, formatted);
      }

      return res.status(200).json({ data: formatted });
    }

    return res.status(400).json({ error: "Invalid action" });
  } catch (err) {
    return res.status(200).json({ data: [], fallback: true, error: err.message || "Limit tercapai" });
  }
}

export default handler;
