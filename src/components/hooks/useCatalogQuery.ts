import { useEffect, useRef, useState } from "react";
import type { ICatalogQuery } from "../type/MovieApi";
import type { IResponseMovie } from "../type/IResponMovies";

type CatalogFetcher = (
  params?: ICatalogQuery
) => Promise<IResponseMovie[]>;

export function useCatalogQuery(fetchCatalog: CatalogFetcher) {
  const [results, setResults] = useState<IResponseMovie[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const requestVersion = useRef(0);

  useEffect(() => {
    return () => {
      requestVersion.current++;
    };
  }, []);

  async function applyQuery(query: ICatalogQuery) {
    const version = ++requestVersion.current;

    setLoading(true);
    setError("");
    setResults(null);

    try {
      const data = await fetchCatalog(query);

      if (version !== requestVersion.current) return;

      setResults(data);
    } catch {
      if (version !== requestVersion.current) return;

      setError("Gagal mengambil katalog. Silakan coba lagi.");
    } finally {
      if (version === requestVersion.current) {
        setLoading(false);
      }
    }
  }

  function resetQuery() {
    requestVersion.current++;
    setResults(null);
    setError("");
    setLoading(false);
  }

  return {
    results,
    loading,
    error,
    applyQuery,
    resetQuery,
  };
}
