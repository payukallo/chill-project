import "../assets/styles/admin.css";
import { useEffect, useRef, useState } from "react";
import { MovieForm } from "../components/admin/MovieForm";
import { MovieList } from "../components/admin/MovieList";
import { SeriesForm } from "../components/admin/SeriesForm";
import { SeriesList } from "../components/admin/SeriesList";
import { useAdminMovies } from "../components/hooks/useAdminMovies";
import { useAdminSeries } from "../components/hooks/useAdminSeries";
import { Navbar } from "../layouts/Navbar";
import { CatalogFilter } from "../components/CatalogFilter";
import type { IResponseMovie } from "../components/type/IResponMovies";
import { getMovies, getSeries } from "../components/type/MovieApi";

type AdminTab = "movie" | "series";

export default function EditMovieSeries() {
  const [activeTab, setActiveTab] = useState<AdminTab>("movie");

  const [uploading, setUploading] = useState(false);
  const uploadLock = useRef(false);
  const [operationBusy, setOperationBusy] = useState(false);
  const operationLock = useRef(false);
  const [allMovies, setAllMovies] = useState<IResponseMovie[]>([]);
  const [allSeries, setAllSeries] = useState<IResponseMovie[]>([]);
  const [catalogRevision, setCatalogRevision] = useState(0);

  const runAdminOperation = async (operation: () => Promise<void>) => {
    if (uploadLock.current || operationLock.current) {
      return;
    }

    operationLock.current = true;
    setOperationBusy(true);

    try {
      await operation();
    } finally {
      operationLock.current = false;
      setOperationBusy(false);
    }
  };

  const beginUpload = () => {
    if (uploadLock.current || operationLock.current) {
      return false;
    }

    uploadLock.current = true;
    setUploading(true);

    return true;
  };

  const onUploadBusy = (busy: boolean) => {
    uploadLock.current = busy;
    setUploading(busy);
  };

  const movieAdmin = useAdminMovies();
  const seriesAdmin = useAdminSeries();

  useEffect(() => {
    let active = true;

    const loadCatalog = async () => {
      try {
        const [movies, series] = await Promise.all([getMovies(), getSeries()]);

        if (!active) return;

        setAllMovies(movies);
        setAllSeries(series);
      } catch (error) {
        console.error("Gagal mengambil katalog admin:", error);
      }
    };

    void loadCatalog();

    return () => {
      active = false;
    };
  }, [catalogRevision]);

  return (
    <div className="admin-page">
      <Navbar />
      <p className="heading-2">Kelola Film dan Series</p>

      {/* PILIHAN TAB */}
      <div className="admin-tabs">
        <button
          type="button"
          className={activeTab === "movie" ? "active" : ""}
          onClick={() => {
            if (!uploadLock.current && !operationLock.current) {
              setActiveTab("movie");
            }
          }}
          disabled={uploading || operationBusy}
          aria-pressed={activeTab === "movie"}
        >
          Film
        </button>

        <button
          type="button"
          className={activeTab === "series" ? "active" : ""}
          onClick={() => {
            if (!uploadLock.current && !operationLock.current) {
              setActiveTab("series");
            }
          }}
          disabled={uploading || operationBusy}
          aria-pressed={activeTab === "series"}
        >
          Series
        </button>
      </div>

      {/* CRUD MOVIE */}
      {activeTab === "movie" && (
        <section className="admin-section">
          <p className="heading-3">Kelola Film</p>

          {movieAdmin.loading ? (
            <p>Memuat data film...</p>
          ) : movieAdmin.error ? (
            <p>{movieAdmin.error}</p>
          ) : (
            <>
              <MovieForm
                form={movieAdmin.form}
                editingId={movieAdmin.editingId}
                saving={movieAdmin.saving || operationBusy}
                uploading={uploading}
                onUploadBusy={onUploadBusy}
                beginUpload={beginUpload}
                updateField={movieAdmin.updateField}
                handleSubmit={(event) => {
                  event.preventDefault();

                  void runAdminOperation(async () => {
                    await movieAdmin.handleSubmit(event);
                    setCatalogRevision((prev) => prev + 1);
                  });
                }}
                resetForm={() => {
                  if (!uploadLock.current && !operationLock.current) {
                    movieAdmin.resetForm();
                  }
                }}
              />
              <CatalogFilter
                key={`movie-${catalogRevision}`}
                catalog={allMovies}
                mediaLabel="Film"
                fetchCatalog={getMovies}
                renderResults={(results) => (
                  <MovieList
                    movies={results.flatMap((result) =>
                      movieAdmin.movies.filter((item) => item.id === result.id),
                    )}
                    onEdit={(item) => {
                      void runAdminOperation(() =>
                        movieAdmin.handleEditClick(item),
                      );
                    }}
                    onDelete={(id) => {
                      void runAdminOperation(async () => {
                        await movieAdmin.handleDeleteMovie(id);
                        setCatalogRevision((prev) => prev + 1);
                      });
                    }}
                  />
                )}
                renderDefault={() => null}
              />

              <p className="heading-3">Daftar Film</p>

              <MovieList
                movies={movieAdmin.movies}
                onEdit={(item) => {
                  void runAdminOperation(() =>
                    movieAdmin.handleEditClick(item),
                  );
                }}
                onDelete={(id) => {
                  void runAdminOperation(async () => {
                    await movieAdmin.handleDeleteMovie(id);
                    setCatalogRevision((prev) => prev + 1);
                  });
                }}
              />
            </>
          )}
        </section>
      )}

      {/* CRUD SERIES */}
      {activeTab === "series" && (
        <section className="admin-section">
          <p className="heading-3">Kelola Series</p>

          {seriesAdmin.loading ? (
            <p>Memuat data Series...</p>
          ) : seriesAdmin.error ? (
            <p>{seriesAdmin.error}</p>
          ) : (
            <>
              <SeriesForm
                form={seriesAdmin.form}
                editingId={seriesAdmin.editingId}
                saving={seriesAdmin.saving || operationBusy}
                uploading={uploading}
                onUploadBusy={onUploadBusy}
                beginUpload={beginUpload}
                updateField={seriesAdmin.updateField}
                updateEpisode={seriesAdmin.updateEpisode}
                addEpisode={seriesAdmin.addEpisode}
                removeEpisode={seriesAdmin.removeEpisode}
                handleSubmit={(event) => {
                  event.preventDefault();

                  void runAdminOperation(async () => {
                    await seriesAdmin.handleSubmit(event);
                    setCatalogRevision((prev) => prev + 1);
                  });
                }}
                resetForm={() => {
                  if (!uploadLock.current && !operationLock.current) {
                    seriesAdmin.resetForm();
                  }
                }}
              />
              <CatalogFilter
                key={`series-${catalogRevision}`}
                catalog={allSeries}
                mediaLabel="Series"
                fetchCatalog={getSeries}
                renderResults={(results) => (
                  <SeriesList
                    series={results.flatMap((result) =>
                      seriesAdmin.series.filter(
                        (item) => item.id === result.id,
                      ),
                    )}
                    onEdit={(item) => {
                      void runAdminOperation(() =>
                        seriesAdmin.handleEditClick(item),
                      );
                    }}
                    onDelete={(id) => {
                      void runAdminOperation(async () => {
                        await seriesAdmin.handleDeleteSeries(id);
                        setCatalogRevision((prev) => prev + 1);
                      });
                    }}
                  />
                )}
                renderDefault={() => null}
              />

              <p className="heading-3">Daftar Series</p>

              <SeriesList
                series={seriesAdmin.series}
                onEdit={(item) => {
                  void runAdminOperation(() =>
                    seriesAdmin.handleEditClick(item),
                  );
                }}
                onDelete={(id) => {
                  void runAdminOperation(async () => {
                    await seriesAdmin.handleDeleteSeries(id);
                    setCatalogRevision((prev) => prev + 1);
                  });
                }}
              />
            </>
          )}
        </section>
      )}
    </div>
  );
}
