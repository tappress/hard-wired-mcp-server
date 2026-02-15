import { FALLBACK_CATALOG } from "./fallback-catalog.mjs";

const DEFAULT_CATALOG_URL = "http://127.0.0.1:3000/api/tools/catalog";

let cache = {
  updatedAt: 0,
  data: null
};

export async function fetchCatalog() {
  const catalogUrl = process.env.HARD_WIRED_CATALOG_URL ?? DEFAULT_CATALOG_URL;
  const ttlMs = Number(process.env.HARD_WIRED_CATALOG_TTL_MS ?? 60_000);
  const now = Date.now();

  if (cache.data && now - cache.updatedAt < ttlMs) {
    return cache.data;
  }

  try {
    const response = await fetch(catalogUrl, { method: "GET" });
    if (!response.ok) {
      throw new Error(`Catalog request failed with status ${response.status}`);
    }

    const json = await response.json();
    if (!json || !Array.isArray(json.tools)) {
      throw new Error("Catalog response does not include a tools array");
    }

    cache = { updatedAt: now, data: json };
    return json;
  } catch (error) {
    const strict = process.env.HARD_WIRED_CATALOG_STRICT === "1";
    if (strict) {
      throw error;
    }

    cache = { updatedAt: now, data: FALLBACK_CATALOG };
    return FALLBACK_CATALOG;
  }
}
