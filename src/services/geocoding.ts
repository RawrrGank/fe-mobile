import { z } from "zod";

import type { GeoPoint } from "@/lib/validation";

const BASE_URL = process.env.EXPO_PUBLIC_GEOCODING_URL?.trim().replace(/\/+$/, "") || "https://photon.komoot.io";

const feature = z.object({
  geometry: z.object({
    type: z.literal("Point"),
    coordinates: z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]),
  }),
  properties: z.object({
    name: z.string().optional(),
    type: z.string().optional(),
    osm_key: z.string().optional(),
    osm_value: z.string().optional(),
    street: z.string().optional(),
    housenumber: z.string().optional(),
    locality: z.string().optional(),
    district: z.string().optional(),
    city: z.string().optional(),
    county: z.string().optional(),
    state: z.string().optional(),
    postcode: z.string().optional(),
    countrycode: z.string().optional(),
  }),
});

export type GeocodedPlace = {
  point: GeoPoint;
  title: string;
  address: string;
  cityNames: string[];
  province?: string;
  district?: string;
  village?: string;
  postalCode?: string;
};

const join = (parts: (string | undefined)[], separator = ", ") =>
  [...new Set(parts.map((part) => part?.trim()).filter(Boolean))].join(separator);

async function lookup(path: "api" | "reverse", query: URLSearchParams): Promise<GeocodedPlace[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8_000);
  try {
    const response = await fetch(`${BASE_URL}/${path}?${query}`, {
      signal: controller.signal,
      headers: { Accept: "application/json", "Accept-Language": "id" },
    });
    if (!response.ok) throw new Error("Pencarian lokasi sedang tidak tersedia.");
    const payload = z.object({ features: z.array(z.unknown()) }).parse(await response.json());
    return payload.features.flatMap((item) => {
      const parsed = feature.safeParse(item);
      if (!parsed.success) return [];
      const { geometry: { coordinates: [lng, lat] }, properties: p } = parsed.data;
      if (p.countrycode?.toUpperCase() !== "ID") return [];

      const municipality = p.type === "city" && p.osm_key === "place" && p.osm_value === "city" && p.name
        ? (/^(kota|kabupaten)\b/i.test(p.name) ? p.name : `Kota ${p.name}`)
        : p.type === "county" ? p.name : undefined;
      const name = municipality ?? p.name;
      const title = name || join([p.street, p.housenumber], " ") || p.city || p.county;
      if (!title) return [];

      const street = join([p.street, p.housenumber], " ");
      const qualifiedCounty = /^(kabupaten|kab\.?|kota)\s/i.test(p.county ?? "") ? p.county : undefined;
      const cities = [municipality, qualifiedCounty, p.city, p.county];
      const district = p.district ?? (p.type === "district" && p.osm_value !== "village" ? p.name : undefined);
      const village = p.locality ?? (p.type === "locality" || p.osm_value === "village" ? p.name : undefined);
      return [{
        point: { lat, lng },
        title,
        address: join([name === p.street ? street : name, street, village, district, p.city, p.county, p.state, p.postcode]),
        cityNames: [...new Set(cities.filter((city): city is string => !!city))],
        province: p.state,
        district,
        village,
        postalCode: /^\d{5}$/.test(p.postcode ?? "") ? p.postcode : undefined,
      }];
    });
  } finally {
    clearTimeout(timeout);
  }
}

export function searchPlaces(query: string) {
  return lookup("api", new URLSearchParams({ q: query.trim(), countrycode: "ID", limit: "5" }));
}

export async function reverseGeocode({ lat, lng }: GeoPoint) {
  const [place] = await lookup("reverse", new URLSearchParams({
    lat: String(lat), lon: String(lng), limit: "1", radius: "1",
  }));
  return place;
}
