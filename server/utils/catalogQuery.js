const AppError = require("./AppError");

const SORT_COLUMNS = Object.freeze({
  id: "m.id",
  title: "m.title",
  rating: "m.rating",
  year: "m.year",
});

const ALLOWED_PARAMS = new Set([
  "genre",
  "year",
  "isPremium",
  "search",
  "sortBy",
  "order",
]);

function invalid(message) {
  throw new AppError(message, 400);
}

function buildCatalogQuery(query = {}) {
  const conditions = [];
  const params = [];

  for (const [key, value] of Object.entries(query)) {
    if (!ALLOWED_PARAMS.has(key)) {
      invalid(`Query parameter tidak didukung: ${key}`);
    }

    if (
      typeof value !== "string" ||
      !value.trim()
    ) {
      invalid(`Query parameter ${key} tidak valid`);
    }
  }

  const genre = query.genre?.trim();
  const search = query.search?.trim();
  const year = query.year?.trim();
  const premium = query.isPremium?.trim();

  if (genre !== undefined) {
    if (genre.length > 50) {
      invalid("Genre maksimal 50 karakter");
    }

    conditions.push(`
      EXISTS (
        SELECT 1
        FROM media_genres mg_filter
        JOIN genres g_filter
          ON g_filter.id = mg_filter.genre_id
        WHERE mg_filter.media_id = m.id
          AND g_filter.name = ?
      )
    `);

    params.push(genre);
  }

  if (year !== undefined) {
    if (
      !/^\d{4}$/.test(year) ||
      Number(year) < 1888 ||
      Number(year) > 9999
    ) {
      invalid("Tahun tidak valid");
    }

    conditions.push("m.year = ?");
    params.push(Number(year));
  }

  if (premium !== undefined) {
    if (!["true", "false", "1", "0"].includes(premium)) {
      invalid("isPremium harus true, false, 1, atau 0");
    }

    conditions.push("m.is_premium = ?");
    params.push(
      premium === "true" || premium === "1" ? 1 : 0
    );
  }

  if (search !== undefined) {
    if (search.length > 100) {
      invalid("Kata kunci maksimal 100 karakter");
    }

    // Escape wildcard SQL agar pencarian bersifat literal.
    const escaped = search.replace(/[!%_]/g, "!$&");

    conditions.push("m.title LIKE ? ESCAPE '!'");
    params.push(`%${escaped}%`);
  }

  const sortBy = query.sortBy?.trim() ?? "id";
  const order = query.order?.trim().toLowerCase() ?? "asc";

  if (!Object.hasOwn(SORT_COLUMNS, sortBy)) {
    invalid("Kolom sorting tidak valid");
  }

  if (!["asc", "desc"].includes(order)) {
    invalid("Arah sorting harus asc atau desc");
  }

  const sortColumn = SORT_COLUMNS[sortBy];

  const orderBy =
    `${sortColumn} ${order.toUpperCase()}` +
    (sortBy === "id" ? "" : ", m.id ASC");

  return {
    where: conditions.length
      ? " AND " + conditions.join(" AND ")
      : "",
    params,
    orderBy,
  };
}

module.exports = { buildCatalogQuery };
