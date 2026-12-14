import { TMDB_API_KEY, TMDB_IMAGE_BASE, TMDB_BACKDROP_BASE, CACHE_TTL_MS, FIREBASE_DB_URL, OMDB_API_KEY } from '../config.js';
import { getAuthToken } from './firebaseAuth.js';

const BASE = 'https://api.themoviedb.org/3';

// Firebase RTDB key (no . # $ / [ ])
function rtdbSafeKey(type, title, year) {
  const safe = title.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
  return `${type}__${safe}__${year || 'no_year'}`;
}

function rtdbUrl(path, token = null) {
  const base = `${FIREBASE_DB_URL.replace(/\/$/, '')}/${path}.json`;
  return token ? `${base}?auth=${token}` : base;
}

// ─── In-memory caches loaded from RTDB on startup ────────────────────────────

let _overrides = null;
let _mediaCache = null; // TMDB search results

export async function loadOverrides() {
  if (!FIREBASE_DB_URL) return;
  try {
    const token = await getAuthToken();
    const res = await fetch(rtdbUrl('overrides', token));
    _overrides = res.ok ? (await res.json() || {}) : {};
  } catch {
    _overrides = {};
  }
}

export async function loadMediaCache() {
  if (!FIREBASE_DB_URL) { _mediaCache = {}; return; }
  try {
    const token = await getAuthToken();
    const res = await fetch(rtdbUrl('media_cache', token));
    _mediaCache = res.ok ? (await res.json() || {}) : {};
  } catch {
    _mediaCache = {};
  }
}

// Personal IMDb ratings, synced separately (see scripts/sync-imdb-ratings.mjs)
// into RTDB at /imdbRatings, keyed by IMDb title id (tconst). Returns
// { [imdbId]: { value, date } }.
export async function loadImdbRatings() {
  if (!FIREBASE_DB_URL) return {};
  try {
    const token = await getAuthToken();
    const res = await fetch(rtdbUrl('imdbRatings', token));
    return res.ok ? (await res.json() || {}) : {};
  } catch {
    return {};
  }
}

function saveToMediaCache(key, data) {
  if (!_mediaCache) _mediaCache = {};
  _mediaCache[key] = data;
  if (!FIREBASE_DB_URL) return;
  // fire and forget
  getAuthToken().then(token => {
    fetch(rtdbUrl(`media_cache/${key}`, token), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).catch(() => {});
  });
}

// ─── localStorage helpers (episode data + misc small caches) ─────────────────

function fromCache(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return undefined;
    const { ts, data } = JSON.parse(raw);
    if (Date.now() - ts > CACHE_TTL_MS) { localStorage.removeItem(key); return undefined; }
    return data;
  } catch { return undefined; }
}

function toCache(key, data) {
  try { localStorage.setItem(key, JSON.stringify({ ts: Date.now(), data })); } catch {}
}

// ─── Overrides ────────────────────────────────────────────────────────────────

export async function saveOverride(type, title, year, data) {
  const key = rtdbSafeKey(type, title, year);
  if (!_overrides) _overrides = {};
  _overrides[key] = data;
  if (!FIREBASE_DB_URL) return;
  try {
    const token = await getAuthToken();
    await fetch(rtdbUrl(`overrides/${key}`, token), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
  } catch {}
}

// Checks both media types — a manual correction (the "pick the correct
// match" picker) can save a movie override for an item the sheet guessed
// was a TV show or vice versa, and that choice is human-confirmed, so
// there's no false-positive risk in looking both up unconditionally (unlike
// searchTMDB's automatic allowOtherType fallback, which stays list-gated).
function getOverride(type, title, year) {
  if (!_overrides) return undefined;
  const own = _overrides[rtdbSafeKey(type, title, year)];
  if (own !== undefined) return own;
  const otherType = type === 'movie' ? 'tv' : 'movie';
  return _overrides[rtdbSafeKey(otherType, title, year)];
}

// ─── TMDB search ──────────────────────────────────────────────────────────────

function normaliseResult(r, mediaType) {
  return {
    tmdbId:      r.id,
    posterUrl:   r.poster_path   ? `${TMDB_IMAGE_BASE}${r.poster_path}`      : null,
    backdropUrl: r.backdrop_path ? `${TMDB_BACKDROP_BASE}${r.backdrop_path}` : null,
    overview:    r.overview || '',
    tmdbRating:  r.vote_average  ? r.vote_average.toFixed(1) : null,
    tmdbTitle:   r.title || r.name || '',
    tmdbYear:    (r.release_date || r.first_air_date || '').slice(0, 4),
    mediaType,
  };
}

async function fetchFirstResult(endpoint, title, yearParam) {
  const url = `${BASE}/${endpoint}?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(title)}${yearParam}&include_adult=false`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const json = await res.json();
  return json.results?.[0] ?? null;
}

// Tries the given media type's search endpoint (year-scoped first, then
// unscoped). Returns null if nothing matched.
async function searchByType(title, year, type) {
  const endpoint = type === 'movie' ? 'search/movie' : 'search/tv';
  const yearParam = year
    ? (type === 'movie' ? `&year=${year}` : `&first_air_date_year=${year}`)
    : '';
  let r = year ? await fetchFirstResult(endpoint, title, yearParam) : null;
  if (!r) r = await fetchFirstResult(endpoint, title, '');
  return r;
}

// TMDB's search is fuzzy — a query can return *some* top result even when
// it's the wrong media type entirely (e.g. "September 5" the movie also
// loosely matches an unrelated TV special by text search). "No results" is
// therefore not the only sign the guessed type was wrong; a result whose
// title isn't actually the query is just as much a miss.
function isExactTitleMatch(query, result) {
  if (!result) return false;
  const norm = s => (s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, ' ').trim();
  const resultTitle = result.title || result.name || '';
  return norm(query) === norm(resultTitle);
}

// `allowOtherType`: for lists where the sheet doesn't reliably say movie vs
// TV (currently just the Watched sheet, which mixes both with no dependable
// marker for an untagged row), try the other media type before giving up
// entirely. Left off by default — the Movies/Series tabs come from
// dedicated single-type sheets, so a genuinely-failed search there should
// stay a miss rather than risk a false match against the wrong media type.
export async function searchTMDB(title, year, type, { allowOtherType = false } = {}) {
  if (!TMDB_API_KEY || !title) return null;

  // User override takes priority
  const override = getOverride(type, title, year);
  if (override !== undefined) return override;

  // Check RTDB-backed in-memory cache
  const mcKey = rtdbSafeKey(type, title, year);
  if (_mediaCache && mcKey in _mediaCache) return _mediaCache[mcKey];

  // If RTDB not configured, fall back to localStorage
  if (!FIREBASE_DB_URL) {
    const lsCached = fromCache(`tmdb:${type}:${title.toLowerCase().replace(/\s+/g, '_')}:${year || ''}`);
    if (lsCached !== undefined && lsCached !== null) return lsCached;
  }

  try {
    const primary = await searchByType(title, year, type);
    let r = primary;
    let matchedType = type;

    if (allowOtherType && !isExactTitleMatch(title, primary)) {
      const otherType = type === 'movie' ? 'tv' : 'movie';
      const other = await searchByType(title, year, otherType);
      // Prefer an exact match in the other type over a loose (or absent)
      // match in the guessed type; otherwise keep the guessed type's result
      // if it found anything at all, same as before.
      if (isExactTitleMatch(title, other) || (!primary && other)) {
        r = other;
        matchedType = otherType;
      }
    }

    if (!r) return null;
    const data = normaliseResult(r, matchedType);
    if (FIREBASE_DB_URL) {
      saveToMediaCache(mcKey, data);
    } else {
      toCache(`tmdb:${type}:${title.toLowerCase().replace(/\s+/g, '_')}:${year || ''}`, data);
    }
    return data;
  } catch { return null; }
}

// Fetch multiple candidates for the "wrong match" picker
export async function searchTMDBMultiple(title, type) {
  if (!TMDB_API_KEY || !title) return [];

  const endpoint = type === 'movie' ? 'search/movie' : 'search/tv';
  const url = `${BASE}/${endpoint}?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(title)}&include_adult=false`;

  try {
    const res = await fetch(url);
    if (!res.ok) return [];
    const json = await res.json();
    return (json.results || []).slice(0, 10).map(r => normaliseResult(r, type));
  } catch { return []; }
}

// ─── IMDB ID lookup (cached in localStorage) ──────────────────────────────────

async function getImdbId(tmdbId, mediaType = 'tv') {
  const key = `tmdb:imdbid:${mediaType}:${tmdbId}`;
  const cached = fromCache(key);
  if (cached !== undefined) return cached;
  try {
    const res = await fetch(`${BASE}/${mediaType}/${tmdbId}/external_ids?api_key=${TMDB_API_KEY}`);
    if (!res.ok) return null; // don't cache — retry next time
    const json = await res.json();
    const imdbId = json.imdb_id || null;
    if (imdbId) toCache(key, imdbId); // only cache a real ID
    return imdbId;
  } catch { return null; }
}

// ─── OMDB error tracking ─────────────────────────────────────────────────────

let _omdbError = null;
export function getOmdbError() { return _omdbError; }
export function clearOmdbError() { _omdbError = null; }
function recordOmdbError(json) {
  // Only surface quota/auth failures — not content misses like "not found"
  const msg = json?.Error || '';
  if (json?.Response === 'False' && (msg.includes('limit') || msg.includes('key'))) {
    _omdbError = msg;
  }
}

// ─── OMDB show-level info (cached in localStorage) ───────────────────────────

export async function fetchOmdbShowInfo(tmdbId, mediaType, title = null, year = null, onDebug = null) {
  const dbg = msg => onDebug?.(msg);

  if (!OMDB_API_KEY) { dbg('No OMDB_API_KEY configured'); return null; }
  if (!TMDB_API_KEY) { dbg('No TMDB_API_KEY configured'); return null; }
  if (!tmdbId)       { dbg('No tmdbId'); return null; }

  const key = `omdb:show2:${mediaType}:${tmdbId}`;
  const cached = fromCache(key);
  if (cached !== undefined) {
    dbg(`localStorage cache hit → ${JSON.stringify(cached)}`);
    return cached;
  }
  dbg(`tmdbId=${tmdbId}, no cache, fetching…`);

  // Build OMDB URL — prefer IMDB ID lookup, fall back to title search
  const imdbId = await getImdbId(tmdbId, mediaType);
  dbg(imdbId ? `IMDB ID found: ${imdbId}` : `No IMDB ID in TMDB${title ? `, trying title "${title}"` : ', no title fallback'}`);

  let omdbUrl;
  if (imdbId) {
    omdbUrl = `https://www.omdbapi.com/?i=${imdbId}&apikey=${OMDB_API_KEY}`;
  } else if (title) {
    const typeParam = mediaType === 'tv' ? '&type=series' : '&type=movie';
    const yearParam = year ? `&y=${year}` : '';
    omdbUrl = `https://www.omdbapi.com/?t=${encodeURIComponent(title)}${typeParam}${yearParam}&apikey=${OMDB_API_KEY}`;
  } else {
    dbg('No IMDB ID and no title — cannot query OMDB');
    return null;
  }

  try {
    const res = await fetch(omdbUrl);
    dbg(`OMDB HTTP ${res.status}`);
    if (!res.ok) return null;
    const json = await res.json();
    dbg(`OMDB response: ${JSON.stringify(json)}`);
    if (json.Response !== 'True') { recordOmdbError(json); return null; }

    const rt = json.Ratings?.find(r => r.Source === 'Rotten Tomatoes')?.Value || null;
    const data = {
      rating:         json.imdbRating  !== 'N/A' ? json.imdbRating  : null,
      votes:          json.imdbVotes   !== 'N/A' ? json.imdbVotes   : null,
      rottenTomatoes: rt,
      plot:           json.Plot        !== 'N/A' ? json.Plot        : null,
      runtime:        json.Runtime     !== 'N/A' ? json.Runtime     : null,
      imdbId:         json.imdbID      !== 'N/A' ? json.imdbID      : (imdbId || null),
    };
    dbg(`Parsed: ${JSON.stringify(data)}`);
    if (data.rating) toCache(key, data);
    return data;
  } catch (e) { dbg(`fetch error: ${e.message}`); return null; }
}

// ─── Episode ratings per season ────────────────────────────────────────────
//
// Synced separately (see scripts/sync-episode-ratings.mjs) straight from
// IMDb's own public API into RTDB at /episodeRatings/{imdbId} — OMDB's
// per-episode coverage lags IMDb's own site badly for newer or binge-dropped
// seasons (confirmed: OMDB had 2 of 8 episodes rated for a season IMDb
// itself had fully rated, thousands of votes each), so this reads IMDb's
// real numbers directly instead of asking OMDB per season.

// RTDB represents an object whose keys are all small sequential integers as
// a sparse array with null holes instead of a plain object (season/episode
// numbers qualify) — Object.entries works the same way on either shape, so
// this doesn't need to care which one comes back, just skip the holes.
function rtdbEntries(value) {
  return Object.entries(value || {}).filter(([, v]) => v != null);
}

export async function loadEpisodeRatings(imdbId) {
  if (!FIREBASE_DB_URL || !imdbId) return null;
  try {
    const token = await getAuthToken();
    const res = await fetch(rtdbUrl(`episodeRatings/${imdbId}`, token));
    return res.ok ? await res.json() : null;
  } catch { return null; }
}

export async function fetchSeasonStats(imdbId) {
  const data = await loadEpisodeRatings(imdbId);
  if (!data) return null;

  const seasons = rtdbEntries(data)
    .map(([seasonKey, episodesByNumber]) => {
      const episodes = rtdbEntries(episodesByNumber)
        .map(([epKey, e]) => ({ ep: Number(epKey), rating: e.rating, name: e.title, isImdb: true }))
        .sort((a, b) => a.ep - b.ep);
      return { season: Number(seasonKey), episodes };
    })
    .filter(s => s.episodes.length)
    .sort((a, b) => a.season - b.season);

  return seasons.length ? seasons : null;
}

// ─── Current season (cached in localStorage, fetched lazily) ─────────────────

// Which season has actually aired, for the "still airing" / "watch S3" badge
// on in-progress series. Uses TMDB's last/next-episode-to-air fields rather
// than the full seasons list, so it never points at an announced-but-unaired
// future season.
export async function getCurrentSeasonInfo(tmdbId) {
  if (!TMDB_API_KEY || !tmdbId) return null;

  const key = `tmdb:currentseason:${tmdbId}`;
  const cached = fromCache(key);
  if (cached !== undefined) return cached;

  try {
    const res = await fetch(`${BASE}/tv/${tmdbId}?api_key=${TMDB_API_KEY}`);
    if (!res.ok) return null;
    const json = await res.json();
    const lastAired = json.last_episode_to_air;
    if (!lastAired) return null;

    const nextEp = json.next_episode_to_air;
    const info = {
      season: lastAired.season_number,
      airing: nextEp?.season_number === lastAired.season_number,
    };
    toCache(key, info);
    return info;
  } catch { return null; }
}

// ─── Show metadata: years aired, seasons/episodes, Israel streaming ─────────

// Years aired, season/episode counts and where (if anywhere) a show
// currently streams in Israel — all of which can change for a still-running
// or newly-licensed show, so this is fetched live (cached briefly) rather
// than hardcoded alongside the rest of a show's static data.
export async function fetchShowMeta(tmdbId) {
  if (!TMDB_API_KEY || !tmdbId) return null;

  const key = `tmdb:showmeta:${tmdbId}`;
  const cached = fromCache(key);
  if (cached !== undefined) return cached;

  try {
    const [showRes, providersRes] = await Promise.all([
      fetch(`${BASE}/tv/${tmdbId}?api_key=${TMDB_API_KEY}`),
      fetch(`${BASE}/tv/${tmdbId}/watch/providers?api_key=${TMDB_API_KEY}`),
    ]);
    if (!showRes.ok) return null;
    const show = await showRes.json();
    const providers = providersRes.ok ? await providersRes.json() : {};
    const il = providers.results?.IL;

    const data = {
      firstYear:    (show.first_air_date || '').slice(0, 4) || null,
      lastYear:     (show.last_air_date  || '').slice(0, 4) || null,
      inProduction: !!show.in_production,
      seasons:      show.number_of_seasons ?? null,
      episodes:     show.number_of_episodes ?? null,
      // "flatrate" = included with a subscription — buy/rent aren't "streaming"
      israelProviders: (il?.flatrate || []).map(p => ({ name: p.provider_name, logo: p.logo_path })),
    };
    toCache(key, data);
    return data;
  } catch { return null; }
}

// ─── Trailer ──────────────────────────────────────────────────────────────────

export async function fetchTrailer(tmdbId, mediaType) {
  if (!TMDB_API_KEY || !tmdbId) return null;

  const key = `tmdb:trailer:${mediaType}:${tmdbId}`;
  const cached = fromCache(key);
  if (cached !== undefined) return cached;

  try {
    const res = await fetch(`${BASE}/${mediaType}/${tmdbId}/videos?api_key=${TMDB_API_KEY}`);
    if (!res.ok) return null;
    const json = await res.json();
    const video = json.results?.find(v =>
      v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser')
    );
    const youtubeKey = video?.key || null;
    toCache(key, youtubeKey);
    return youtubeKey;
  } catch { return null; }
}
