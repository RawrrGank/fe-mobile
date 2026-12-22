const normalized = (value: string) => value.toLowerCase()
  .replace(/\./g, "")
  .replace(/\bkab\b/g, "kabupaten")
  .replace(/\bkotamadya\b/g, "kota")
  .replace(/\bkota administrasi\b/g, "kota")
  .replace(/\s+/g, " ")
  .trim();

const qualifier = (value: string) => value.match(/^(kota|kabupaten) /)?.[1];
const baseName = (value: string) => value.replace(/^(kota|kabupaten) /, "");

export function matchCity<T extends { name: string }>(cities: readonly T[], names: readonly string[]): T | undefined {
  const indexed = cities.map((city) => ({ city, key: normalized(city.name) }));
  for (const name of names) {
    const key = normalized(name);
    const sameName = indexed.filter((entry) => baseName(entry.key) === baseName(key));
    const kind = qualifier(key);
    const compatible = kind
      ? sameName.filter((entry) => !qualifier(entry.key) || qualifier(entry.key) === kind)
      : sameName;
    const exact = compatible.find((entry) => entry.key === key);
    if (kind && exact) return exact.city;
    if (compatible.length === 1) return compatible[0].city;
  }
}
