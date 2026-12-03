import "../assets/styles/catalogFilter.css";
import type { ICatalogQuery } from "./type/MovieApi";
import type { IResponseMovie } from "./type/IResponMovies";
import { useCatalogQuery } from "./hooks/useCatalogQuery";
import { useId, useState, useRef, useEffect } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  Search,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  X,
} from "lucide-react";

interface ICatalogFilterProps {
  catalog: IResponseMovie[];
  mediaLabel: string;
  fetchCatalog: (params?: ICatalogQuery) => Promise<IResponseMovie[]>;
  renderResults: (results: IResponseMovie[]) => ReactNode;
  renderDefault?: () => ReactNode;
}

type SortOption =
  | "id:asc"
  | "title:asc"
  | "title:desc"
  | "rating:desc"
  | "rating:asc"
  | "year:desc"
  | "year:asc";

export function CatalogFilter({
  catalog,
  mediaLabel,
  fetchCatalog,
  renderResults,
  renderDefault,
}: ICatalogFilterProps) {
  const searchId = useId();
  const filterId = useId();

  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);
  const [filterOpen, setFilterOpen] = useState(false);

  const [search, setSearch] = useState("");
  const [genre, setGenre] = useState("");
  const [year, setYear] = useState("");
  const [premium, setPremium] = useState("");
  const [sort, setSort] = useState<SortOption>("id:asc");

  const [applied, setApplied] = useState<ICatalogQuery | null>(null);

  const { results, loading, error, applyQuery, resetQuery } =
    useCatalogQuery(fetchCatalog);

  const genres = [...new Set(catalog.flatMap((item) => item.genre ?? []))].sort(
    (a, b) => a.localeCompare(b, "id"),
  );

  const years = [
    ...new Set(catalog.map((item) => item.year).filter((year) => year > 0)),
  ].sort((a, b) => b - a);

  const activeCount = applied
    ? [
        applied.search !== undefined,
        applied.genre !== undefined,
        applied.year !== undefined,
        applied.isPremium !== undefined,
        applied.sortBy !== "id" || applied.order !== "asc",
      ].filter(Boolean).length
    : 0;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    const [sortBy, order] = sort.split(":") as [
      NonNullable<ICatalogQuery["sortBy"]>,
      NonNullable<ICatalogQuery["order"]>,
    ];

    const query: ICatalogQuery = {
      sortBy,
      order,
    };

    if (search.trim()) query.search = search.trim();
    if (genre) query.genre = genre;
    if (year) query.year = Number(year);
    if (premium) query.isPremium = premium === "true";

    setApplied(query);
    setFilterOpen(false);

    await applyQuery(query);
  }

  function handleReset() {
    setSearch("");
    setGenre("");
    setYear("");
    setPremium("");
    setSort("id:asc");
    setApplied(null);

    resetQuery();
  }

  return (
    <section className="catalog-filter-section">
      <form onSubmit={handleSubmit} aria-busy={loading}>
        <div className="catalog-toolbar">
          <h2 className="heading-3">{mediaLabel}</h2>

          <div className="catalog-toolbar-actions">
            <button
              type="button"
              className="catalog-icon-button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label={searchOpen ? "Tutup pencarian" : "Buka pencarian"}
              aria-expanded={searchOpen}
              aria-controls={searchId}
            >
              {searchOpen ? <X size={20} /> : <Search size={20} />}
            </button>

            <button
              type="button"
              className="catalog-filter-button"
              onClick={() => setFilterOpen((prev) => !prev)}
              aria-expanded={filterOpen}
              aria-controls={filterId}
            >
              <SlidersHorizontal size={17} />
              <span>Filter</span>

              {activeCount > 0 && (
                <span className="catalog-filter-count">{activeCount}</span>
              )}

              {filterOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
          </div>
        </div>

        {searchOpen && (
          <div className="catalog-search-panel" id={searchId}>
            <div className="catalog-search-input">
              <Search size={18} />

              <input
                ref={searchInputRef}
                type="search"
                value={search}
                maxLength={100}
                placeholder={`Cari judul ${mediaLabel.toLowerCase()}...`}
                aria-label={`Cari judul ${mediaLabel}`}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <button
              className="catalog-primary-button"
              type="submit"
              disabled={loading}
            >
              Cari
            </button>
          </div>
        )}

        {filterOpen && (
          <div className="catalog-filter-panel" id={filterId}>
            <div className="catalog-panel-header">
              <h3>Filter {mediaLabel}</h3>

              <button
                className="catalog-icon-button"
                type="button"
                aria-label="Tutup filter"
                onClick={() => setFilterOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="catalog-filter-fields">
              <label>
                Genre
                <select
                  value={genre}
                  onChange={(event) => setGenre(event.target.value)}
                >
                  <option value="">Semua Genre</option>

                  {genres.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Tahun
                <select
                  value={year}
                  onChange={(event) => setYear(event.target.value)}
                >
                  <option value="">Semua Tahun</option>

                  {years.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Akses
                <select
                  value={premium}
                  onChange={(event) => setPremium(event.target.value)}
                >
                  <option value="">Semua Akses</option>
                  <option value="false">Gratis</option>
                  <option value="true">Premium</option>
                </select>
              </label>

              <label>
                Urutkan
                <select
                  value={sort}
                  onChange={(event) =>
                    setSort(event.target.value as SortOption)
                  }
                >
                  <option value="id:asc">Default</option>
                  <option value="title:asc">Judul A-Z</option>
                  <option value="title:desc">Judul Z-A</option>
                  <option value="rating:desc">Rating Tertinggi</option>
                  <option value="rating:asc">Rating Terendah</option>
                  <option value="year:desc">Tahun Terbaru</option>
                  <option value="year:asc">Tahun Terlama</option>
                </select>
              </label>
            </div>

            <div className="catalog-panel-actions">
              <button
                type="button"
                className="catalog-secondary-button"
                onClick={handleReset}
              >
                Reset
              </button>

              <button
                type="submit"
                className="catalog-primary-button"
                disabled={loading}
              >
                Terapkan
              </button>
            </div>
          </div>
        )}
      </form>

      {applied && (
        <div className="catalog-active-filters">
          {applied.search && <span>{applied.search}</span>}
          {applied.genre && <span>{applied.genre}</span>}
          {applied.year && <span>{applied.year}</span>}

          {applied.isPremium !== undefined && (
            <span>{applied.isPremium ? "Premium" : "Gratis"}</span>
          )}

          {applied.sortBy !== "id" && (
            <span>
              {
                {
                  title: "Judul",
                  rating: "Rating",
                  year: "Tahun",
                }[applied.sortBy ?? "title"]
              }{" "}
              {applied.order === "desc" ? "↓" : "↑"}
            </span>
          )}

          <button
            type="button"
            className="catalog-reset-link"
            onClick={handleReset}
          >
            Reset <X size={14} />
          </button>
        </div>
      )}

      {loading && (
        <p className="loading-filter" role="status">
          Mencari katalog...
        </p>
      )}

      {error && (
        <p className="loading-filter" role="alert">
          {error}
        </p>
      )}

      {!error && results !== null && (
        <div className="catalog-filter-results">
          <p className="catalog-filter-results-p" role="status">
            {results.length} hasil ditemukan
          </p>

          {results.length > 0 ? (
            renderResults(results)
          ) : (
            <p className="catalog-filter-results-p">
              Tidak ada konten yang sesuai dengan pencarian.
            </p>
          )}
        </div>
      )}
      {!error && results === null && renderDefault?.()}
    </section>
  );
}
