import "../assets/styles/index.css";
import { useEffect, useState } from "react";
import { Navbar } from "../layouts/Navbar";
import { Header } from "../components/Header";
import { Footer } from "../layouts/Footer";
import { getSeries } from "../components/type/MovieApi";
import { ContinueMovie } from "../components/Continue";
import { MoviesContainer } from "../components/MoviesContainer";
import { CatalogFilter } from "../components/CatalogFilter";
import { useContinueWatching } from "../components/hooks/UseContinueWatching";
import type {
  IResponseMovie,
  IEpisode,
} from "../components/type/IResponMovies";
import { SeriesPopupContent } from "../components/SeriesPopupContent";

export default function SeriesPage() {
  // ========================================
  // DATA KATALOG SERIES
  // ========================================

  const [movieHeader, setMovieHeader] = useState<IResponseMovie[]>([]);
  const [movieFromChill, setMovieFromChill] = useState<IResponseMovie[]>([]);
  const [movieTopRating, setMovieTopRating] = useState<IResponseMovie[]>([]);
  const [movieTrending, setMovieTrending] = useState<IResponseMovie[]>([]);
  const [movieNewRelease, setMovieNewRelease] = useState<IResponseMovie[]>([]);
  const [allSeries, setAllSeries] = useState<IResponseMovie[]>([]);
  const [fromContinueWatching, setFromContinueWatching] = useState(false);
  const [movieFree, setMovieFree] = useState<IResponseMovie[]>([]);

  // ========================================
  // POPUP
  // ========================================

  const [selectedMovieTop, setSelectedMovieTop] =
    useState<IResponseMovie | null>(null);
  const [selectedMovieBottom, setSelectedMovieBottom] =
    useState<IResponseMovie | null>(null);

  // ========================================
  // CONTINUE WATCHING SERIES
  // ========================================

  const {
    continueSeries,
    loading: continueLoading,
    history,
  } = useContinueWatching({
    movies: [],
    series: allSeries,
  });

  // ========================================
  // EVENT POPUP
  // ========================================

  const handleOpenContinueSeries = (series: IResponseMovie) => {
    setSelectedMovieBottom(null);
    setFromContinueWatching(true);
    setSelectedMovieTop(series);
  };

  const handleOpenPopupTop = (movie: IResponseMovie) => {
    setSelectedMovieBottom(null);
    setSelectedMovieTop(movie);
    setFromContinueWatching(false);
  };

  const handleOpenPopupBottom = (movie: IResponseMovie) => {
    setSelectedMovieTop(null);
    setSelectedMovieBottom(movie);
    setFromContinueWatching(false);
  };

  const handleClosePopupTop = () => {
    setSelectedMovieTop(null);
  };

  const handleClosePopupBottom = () => {
    setSelectedMovieBottom(null);
  };

  // ========================================
  // MEMUTAR EPISODE
  // ========================================

  const handlePlayEpisodeTop = (episode: IEpisode) => {
    if (!selectedMovieTop?.id) return;

    const url = `/watch/${selectedMovieTop.id}?episode=${episode.episode_number}`;

    window.open(url, "_blank");
  };

  const handlePlayEpisodeBottom = (episode: IEpisode) => {
    if (!selectedMovieBottom?.id) return;

    const url = `/watch/${selectedMovieBottom.id}?episode=${episode.episode_number}`;

    window.open(url, "_blank");
  };

  // ========================================
  // MENGAMBIL KATALOG SERIES
  // ========================================

  useEffect(() => {
    let active = true;

    const getData = async () => {
      try {
        const series = await getSeries();

        if (!active) return;

        const shuffledSeries = [...series].sort(() => Math.random() - 0.5);
        const headerSeries = shuffledSeries.slice(0, 1);
        const fromChill = series.filter((item) => item.is_premium === true);
        const topRating = series.filter(
          (item) => item.top_rating_today === true,
        );

        const trending = series.filter((item) => item.is_top_10 === true);
        const newRelease = [...series]
          .sort((a, b) => b.year - a.year)
          .slice(0, 10);
        const free = series.filter((item) => item.is_premium === false);

        // Katalog lengkap untuk mencocokkan Watch History
        setAllSeries(series);

        // Konten halaman Series lainnya
        setMovieHeader(headerSeries);
        setMovieFromChill(fromChill);
        setMovieTopRating(topRating);
        setMovieTrending(trending);
        setMovieNewRelease(newRelease);
        setMovieFree(free);
      } catch (error) {
        console.error("Gagal mengambil katalog Series:", error);
      }
    };

    getData();

    return () => {
      active = false;
    };
  }, []);

  // ========================================
  // TAMPILAN SERIES
  // ========================================

  return (
    <main className="home-page box-pop-up-content">
      <Navbar />

      <Header
        movies={movieHeader}
        on_click={handleOpenPopupTop}
        history={history}
        historyLoading={continueLoading}
      />

      <div className="content">
        <CatalogFilter
          catalog={allSeries}
          mediaLabel="Series"
          fetchCatalog={getSeries}
          renderResults={(results) => (
            <MoviesContainer
              movies={results}
              on_click={handleOpenPopupBottom}
              headTitle="Hasil Pencarian"
              history={history}
            />
          )}
        />
        {!continueLoading && continueSeries.length > 0 && (
          <ContinueMovie
            movies={continueSeries}
            on_click={handleOpenContinueSeries}
            headTitle="Melanjutkan Tonton Series"
            history={history}
          />
        )}

        <MoviesContainer
          movies={movieFromChill}
          on_click={handleOpenPopupTop}
          headTitle="Series Persembahan Chill"
          history={history}
        />

        <MoviesContainer
          movies={movieTopRating}
          on_click={handleOpenPopupBottom}
          headTitle="Top Rating Series Hari ini"
          history={history}
        />

        <MoviesContainer
          movies={movieTrending}
          headTitle="Series Trending"
          on_click={handleOpenPopupBottom}
          history={history}
        />

        <MoviesContainer
          movies={movieNewRelease}
          headTitle="Rilis Baru"
          on_click={handleOpenPopupBottom}
          history={history}
        />

        <MoviesContainer
          movies={movieFree}
          headTitle="Series Gratis"
          on_click={handleOpenPopupBottom}
          history={history}
        />
      </div>

      <Footer />

      {/* Popup Series Top */}
      {selectedMovieTop && (
        <SeriesPopupContent
          movie={selectedMovieTop}
          onClose={handleClosePopupTop}
          onPlayEpisode={handlePlayEpisodeTop}
          fromContinueWatching={fromContinueWatching}
          variant="top"
        />
      )}

      {/* Popup Series Bottom */}
      {selectedMovieBottom && (
        <SeriesPopupContent
          movie={selectedMovieBottom}
          onClose={handleClosePopupBottom}
          onPlayEpisode={handlePlayEpisodeBottom}
          variant="bottom"
        />
      )}
    </main>
  );
}
