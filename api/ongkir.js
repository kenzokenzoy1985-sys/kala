const BITESHIP_KEY =
  process.env.BITESHIP_API_KEY ||
  "biteship_live.eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJuYW1lIjoid3NzdG9yZSIsInVzZXJJZCI6IjZiMWJmYzIzNzE3NGM4YzE4ZTZhM2EwOCIsImlhdCI6MTc5Njk5NjU0Mn0.ssQUHcA-5VJTeORsbBaDF4QFbjVPh7-GR_wsD_PlNZs";

global.__wsSearchCache = global.__wsSearchCache || new Map();
global.__wsCostCache = global.__wsCostCache || new Map();
global.__wsOriginAreaId = global.__wsOriginAreaId || null;

async function fetchBiteship(path, options = {}) {
  const res = await fetch(`https://api.biteship.com/v1${path}`, {
    ...options,
    headers: {
      Authorization: BITESHIP_KEY,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.error || json.message || `Biteship HTTP ${res.status}`);
  }
  return json;
}

async function getOriginCibinongId() {
  if (global.__wsOriginAreaId) return global.__wsOriginAreaId;
  const json = await fetchBiteship(
    "/maps/areas?countries=ID&input=Cibinong%20Bogor&type=single"
  );
  const areas = Array.isArray(json.areas) ? json.areas : [];
  const cibinong =
    areas.find((a) =>
      String(a.administrative_division_level_3_name || "")
        .toLowerCase()
        .includes("cibinong")
    ) || areas[0];
  if (!cibinong?.id) throw new Error("Origin Cibinong tidak ditemukan");
  global.__wsOriginAreaId = cibinong.id;
  return cibinong.id;
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS");
  res.setHeader("Cache-Control", "public, s-maxage=604800, stale-while-revalidate=2592000");
  if (req.method === "OPTIONS") return res.status(200).end();

  const { action, q, destination, weight, city } = req.query || {};

  try {
    if (action === "search") {
      const query = String(q || "").trim();
      if (query.length < 3) return res.status(200).json({ data: [] });

      const key = query.toLowerCase();
      if (global.__wsSearchCache.has(key)) {
        return res
          .status(200)
          .json({ data: global.__wsSearchCache.get(key), cached: true });
      }

      const json = await fetchBiteship(
        `/maps/areas?countries=ID&input=${encodeURIComponent(query)}&type=single`
      );
      const areas = Array.isArray(json.areas) ? json.areas : [];
      const data = areas.slice(0, 10).map((a) => ({
        id: a.id,
        label: a.name,
        city_name: a.administrative_division_level_2_name || "",
        district_name: a.administrative_division_level_3_name || "",
        subdistrict_name: "",
        province_name: a.administrative_division_level_1_name || "Indonesia",
        zip_code: a.postal_code ? String(a.postal_code) : "",
      }));

      if (data.length > 0) global.__wsSearchCache.set(key, data);
      return res.status(200).json({ data });
    }

    if (action === "cost") {
      let destId = String(destination || "").trim();
      const rawWeight = Math.max(100, Number(weight) || 500);
      const totalWeight = Math.ceil(rawWeight / 1000) * 1000;

      // Jika ID lama masih angka atau kosong, cari ulang lewat nama kota/kecamatan
      if (!destId || /^\d+$/.test(destId)) {
        const cityQuery = String(city || "").trim();
        if (!cityQuery) {
          return res
            .status(200)
            .json({ data: [], fallback: true, error: "Tujuan belum valid" });
        }
        const searchRes = await fetchBiteship(
          `/maps/areas?countries=ID&input=${encodeURIComponent(cityQuery)}&type=single`
        );
        destId = searchRes?.areas?.[0]?.id || "";
        if (!destId) {
          return res
            .status(200)
            .json({ data: [], fallback: true, error: "Area tujuan tidak ditemukan" });
        }
      }

      const cacheKey = `${destId}_${totalWeight}`;
      if (global.__wsCostCache.has(cacheKey)) {
        return res
          .status(200)
          .json({ data: global.__wsCostCache.get(cacheKey), cached: true });
      }

      const originId = await getOriginCibinongId();
      const rateJson = await fetchBiteship("/rates/couriers", {
        method: "POST",
        body: JSON.stringify({
          origin_area_id: originId,
          destination_area_id: destId,
          couriers: "jnt",
          items: [
            {
              name: "WS.STORE Essential Wear",
              description: "Apparel",
              value: 150000,
              length: 25,
              width: 20,
              height: 5,
              weight: totalWeight,
              quantity: 1,
            },
          ],
        }),
      });

      const pricing = Array.isArray(rateJson.pricing) ? rateJson.pricing : [];
      const formatted = pricing
      .filter((r) => /jnt|j&t/i.test(`${r.courier_code || ""} ${r.courier_name || ""}`))
        .filter((r) => Number(r.price) > 0)
        .map((r) => ({
          courier: String(r.courier_code || r.courier_name || "").toUpperCase(),
          service: String(
            r.courier_service_name || r.courier_service_code || "REG"
          ).toUpperCase(),
          description: r.description || r.courier_name || "",
          cost: Number(r.price),
          etd: r.duration
            ? String(r.duration).replace(/days?/gi, "hari").trim()
            : "2-4 hari",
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
    return res.status(200).json({
      data: [],
      fallback: true,
      error: err.message || "Gagal memuat ongkir Biteship",
    });
  }
}
