import { useEffect, useState } from 'react';
import { fetchTrailer, searchTMDBMultiple, saveOverride, fetchSeasonStats, fetchOmdbShowInfo, getOmdbError, clearOmdbError } from '../utils/tmdb.js';

const SEASON_COLORS = [
  '#8b5cf6', '#3b82f6', '#10b981', '#f59e0b',
  '#ef4444', '#ec4899', '#06b6d4', '#84cc16',
  '#f97316', '#a855f7',
];

function EpisodeRatingChart({ seasons, className = '' }) {
  const [hovered, setHovered] = useState(null);

  const allRatings = seasons.flatMap(s => s.episodes.map(e => e.rating).filter(r => r != null));
  if (!allRatings.length) return null;
  const minRating = Math.max(0, Math.floor(Math.min(...allRatings) - 0.5));
  const maxRating = Math.min(10, Math.ceil(Math.max(...allRatings) + 0.5));
  const maxEp = Math.max(...seasons.map(s => s.episodes.length));

  const W = 500, H = 180;
  const ML = 28, MR = 8, MT = 8, MB = 20;
  const chartW = W - ML - MR;
  const chartH = H - MT - MB;

  function xPos(ep) { return ML + (ep - 1) / Math.max(maxEp - 1, 1) * chartW; }
  function yPos(r) { return MT + (1 - (r - minRating) / (maxRating - minRating)) * chartH; }

  const yTicks = [];
  for (let r = Math.ceil(minRating); r <= Math.floor(maxRating); r++) yTicks.push(r);

  const xLabels = [];
  const step = maxEp <= 10 ? 2 : maxEp <= 20 ? 5 : 10;
  for (let n = step; n <= maxEp; n += step) xLabels.push(n);

  return (
    <div className={`mt-4 ${className}`}>
      <p className="text-[11px] text-gray-500 uppercase tracking-wider mb-2">Episode Ratings (IMDB)</p>

      <div className="flex flex-wrap gap-x-4 gap-y-1 mb-2">
        {seasons.map((s, i) => (
          <div key={s.season} className="flex items-center gap-1.5">
            <div className="w-4 h-0.5 rounded-full" style={{ backgroundColor: SEASON_COLORS[i % SEASON_COLORS.length] }} />
            <span className="text-[10px] text-gray-400">S{String(s.season).padStart(2, '0')}</span>
          </div>
        ))}
      </div>

      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full"
          style={{ height: 180 }}
          onMouseLeave={() => setHovered(null)}
        >
          {/* Gridlines + Y labels */}
          {yTicks.map(r => (
            <g key={r}>
              <line x1={ML} y1={yPos(r)} x2={W - MR} y2={yPos(r)} stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
              <text x={ML - 4} y={yPos(r)} textAnchor="end" dominantBaseline="middle" fill="#6b7280" fontSize="8">{r}</text>
            </g>
          ))}

          {/* X axis */}
          <line x1={ML} y1={MT + chartH} x2={W - MR} y2={MT + chartH} stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
          {xLabels.map(n => (
            <text key={n} x={xPos(n)} y={MT + chartH + 9} textAnchor="middle" fill="#6b7280" fontSize="8">{n}</text>
          ))}

          {/* Lines + dots per season */}
          {seasons.map((s, si) => {
            const color = SEASON_COLORS[si % SEASON_COLORS.length];
            // Build line segments — break at null-rated episodes
            const segments = [];
            let current = [];
            s.episodes.forEach((e, i) => {
              if (e.rating != null) {
                current.push(`${xPos(i + 1)},${yPos(e.rating)}`);
              } else {
                if (current.length > 1) segments.push(current.join(' '));
                current = [];
              }
            });
            if (current.length > 1) segments.push(current.join(' '));
            return (
              <g key={s.season}>
                {segments.map((pts, si2) => (
                  <polyline key={si2} points={pts} fill="none" stroke={color} strokeWidth="1.5"
                    strokeLinejoin="round" strokeLinecap="round" opacity="0.8" />
                ))}
                {s.episodes.map((e, i) => e.rating != null ? (
                  <circle
                    key={i}
                    cx={xPos(i + 1)} cy={yPos(e.rating)} r="3"
                    fill={color} opacity={hovered?.season === s.season && hovered?.ep === i + 1 ? 1 : 0.75}
                    style={{ cursor: 'crosshair' }}
                    onMouseEnter={() => setHovered({ season: s.season, ep: i + 1, rating: e.rating, name: e.name, isImdb: e.isImdb, color })}
                  />
                ) : (
                  <circle
                    key={i}
                    cx={xPos(i + 1)} cy={MT + chartH / 2} r="2"
                    fill="none" stroke={color} strokeWidth="1" opacity="0.3"
                    style={{ cursor: 'crosshair' }}
                    onMouseEnter={() => setHovered({ season: s.season, ep: i + 1, rating: null, name: e.name, color })}
                  />
                ))}
              </g>
            );
          })}
        </svg>

        {hovered && (
          <div className="absolute top-1 right-1 bg-[#1a1a2e] border border-white/10 rounded-lg px-3 py-2 text-xs pointer-events-none shadow-lg">
            <p className="text-gray-400 mb-0.5">
              S{String(hovered.season).padStart(2, '0')} E{String(hovered.ep).padStart(2, '0')}
            </p>
            {hovered.name && <p className="text-white font-medium text-[11px] mb-0.5 max-w-[150px] truncate">{hovered.name}</p>}
            {hovered.rating != null
              ? <p className="font-semibold" style={{ color: hovered.color }}>
                  ★ {hovered.rating.toFixed(1)}
                  <span className="text-[9px] text-gray-500 ml-1">{hovered.isImdb ? 'IMDB' : 'TMDB'}</span>
                </p>
              : <p className="text-gray-500 text-[10px]">Not yet rated</p>
            }
          </div>
        )}
      </div>
    </div>
  );
}

const STATUS_COLOR = {
  'watched':       'text-green-400',
  'watching':      'text-blue-400',
  'want to watch': 'text-amber-400',
};

function getStatusColor(status) {
  const lower = status?.toLowerCase() || '';
  for (const [k, v] of Object.entries(STATUS_COLOR)) {
    if (lower.includes(k)) return v;
  }
  return 'text-gray-400';
}

function PickerGrid({ title, mediaType, onSelect, onCancel }) {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    // Search both types — the sheet's assumed type isn't always right, and
    // this picker exists precisely to let a human fix that kind of mismatch.
    const otherType = mediaType === 'movie' ? 'tv' : 'movie';
    Promise.all([
      searchTMDBMultiple(title, mediaType),
      searchTMDBMultiple(title, otherType),
    ]).then(([own, other]) => {
      setResults([...own, ...other]);
      setLoading(false);
    });
  }, [title, mediaType]);

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-white font-semibold">Pick the correct match</h3>
        <button onClick={onCancel} className="text-gray-400 hover:text-white text-sm transition">
          ← Back
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-[2/3] rounded-lg bg-white/5 animate-pulse" />
          ))}
        </div>
      ) : results.length === 0 ? (
        <p className="text-gray-500 text-sm text-center py-8">No results found</p>
      ) : (
        <div className="grid grid-cols-4 sm:grid-cols-5 gap-3 overflow-y-auto max-h-[50vh]">
          {results.map(r => (
            <button
              key={`${r.mediaType}-${r.tmdbId}`}
              onClick={() => onSelect(r)}
              className="group text-left focus:outline-none"
            >
              <div className="relative aspect-[2/3] rounded-lg overflow-hidden bg-[#1a1a2e] ring-2 ring-transparent group-hover:ring-purple-500 transition">
                {r.posterUrl
                  ? <img src={r.posterUrl} alt={r.tmdbTitle} className="w-full h-full object-cover" />
                  : <div className="w-full h-full flex items-center justify-center p-2 text-center text-gray-600 text-[10px]">{r.tmdbTitle}</div>
                }
                <span className="absolute top-1 left-1 bg-black/70 text-gray-300 text-[9px] font-semibold uppercase px-1 py-0.5 rounded leading-none">
                  {r.mediaType === 'movie' ? 'Movie' : 'TV'}
                </span>
              </div>
              <p className="text-white text-[11px] font-medium mt-1 line-clamp-1">{r.tmdbTitle}</p>
              {r.tmdbYear && <p className="text-gray-500 text-[10px]">{r.tmdbYear}</p>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// One bar per season, averaging only the episodes with a genuine IMDB rating
// (isImdb) — episodes that only got a TMDB fallback are excluded from the
// average entirely rather than diluting it, and a season with no IMDB-rated
// episodes at all is left out of the chart rather than shown as a false zero.
function SeasonAverageChart({ seasons }) {
  const [hovered, setHovered] = useState(null);

  const data = seasons
    .map(s => {
      const imdbEpisodes = s.episodes.filter(e => e.isImdb && e.rating != null);
      if (!imdbEpisodes.length) return null;
      const avg = imdbEpisodes.reduce((sum, e) => sum + e.rating, 0) / imdbEpisodes.length;
      // `count` is how many episodes actually had an IMDB rating to average —
      // OMDB often lags well behind a season's real episode count (e.g. only
      // 2 of a season's 8 episodes rated yet), so `total` (every episode TMDB
      // knows about, rated or not) has to travel alongside it everywhere this
      // shows up, or "2 eps" reads as "this season only has 2 episodes."
      return { season: s.season, avg, count: imdbEpisodes.length, total: s.episodes.length };
    })
    .filter(Boolean);

  if (!data.length) return null;

  // A fixed 0–10 scale is honest but unreadable here: IMDB season averages
  // for anything worth watching cluster tightly (usually 7–9), so every bar
  // ends up nearly full-height and the actual differences — the whole point
  // of this chart — disappear. Zoomed into the data's own range instead,
  // like the episode chart above it, and every bar gets its exact value
  // labeled right at the tip (the skill's own convention for bar charts) so
  // the zoomed scale is never the only thing standing between the viewer
  // and the real number.
  const minRating = Math.max(0, Math.floor(Math.min(...data.map(d => d.avg)) - 0.3));
  const maxRating = Math.min(10, Math.ceil(Math.max(...data.map(d => d.avg)) + 0.3));

  const W = 500, H = 150;
  const ML = 28, MR = 8, MT = 22, MB = 30;
  const chartW = W - ML - MR;
  const chartH = H - MT - MB;
  const barGap = 6;
  const barW = (chartW - barGap * (data.length - 1)) / data.length;

  function yPos(r) { return MT + (1 - (r - minRating) / (maxRating - minRating)) * chartH; }

  const yTicks = [];
  for (let r = Math.ceil(minRating); r <= Math.floor(maxRating); r++) yTicks.push(r);

  return (
    <div className="mt-4">
      <p className="text-[11px] text-gray-500 uppercase tracking-wider mb-2">Average Rating per Season (IMDB)</p>

      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full"
          style={{ height: H }}
          onMouseLeave={() => setHovered(null)}
        >
          {yTicks.map(r => (
            <g key={r}>
              <line x1={ML} y1={yPos(r)} x2={W - MR} y2={yPos(r)} stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
              <text x={ML - 4} y={yPos(r)} textAnchor="end" dominantBaseline="middle" fill="#6b7280" fontSize="8">{r}</text>
            </g>
          ))}

          <line x1={ML} y1={MT + chartH} x2={W - MR} y2={MT + chartH} stroke="rgba(255,255,255,0.1)" strokeWidth="1" />

          {data.map((d, i) => {
            const x = ML + i * (barW + barGap);
            const y = yPos(d.avg);
            const h = MT + chartH - y;
            // Indexed by season number (not filtered position) so a bar
            // keeps the same color as its season's line in the chart above,
            // even if an in-between season has no IMDB data and is skipped.
            const color = SEASON_COLORS[(d.season - 1) % SEASON_COLORS.length];
            return (
              <g key={d.season}>
                <rect
                  x={x} y={y} width={barW} height={Math.max(h, 1)} rx="2"
                  fill={color} opacity={hovered?.season === d.season ? 1 : 0.8}
                  style={{ cursor: 'crosshair' }}
                  onMouseEnter={() => setHovered(d)}
                />
                {/* Value at the tip — always visible, not just on hover, so
                    the zoomed-in scale is never the only way to read it */}
                <text x={x + barW / 2} y={y - 6} textAnchor="middle" fill="#e5e7eb" fontSize="14" fontWeight="700">
                  {d.avg.toFixed(1)}
                </text>
                <text x={x + barW / 2} y={MT + chartH + 9} textAnchor="middle" fill="#6b7280" fontSize="8">
                  S{String(d.season).padStart(2, '0')}
                </text>
                {/* How many of the season's episodes actually had an IMDB
                    rating to average — always visible, since "2 eps" read in
                    isolation looks like the season's whole episode count */}
                <text x={x + barW / 2} y={MT + chartH + 19} textAnchor="middle" fill="#4b5563" fontSize="7">
                  {d.count}/{d.total} rated
                </text>
              </g>
            );
          })}
        </svg>

        {hovered && (
          <div className="absolute top-1 right-1 bg-[#1a1a2e] border border-white/10 rounded-lg px-3 py-2 text-xs pointer-events-none shadow-lg">
            <p className="text-gray-400 mb-0.5">Season {hovered.season}</p>
            <p className="font-semibold text-purple-300">
              ★ {hovered.avg.toFixed(1)}
              <span className="text-[9px] text-gray-500 ml-1">
                IMDB · {hovered.count} of {hovered.total} episode{hovered.total === 1 ? '' : 's'} rated
              </span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function MediaModal({ item, onClose, onCorrect }) {
  const [trailerKey, setTrailerKey] = useState(null);
  const [picking, setPicking] = useState(false);
  const [seasonStats, setSeasonStats] = useState(null);
  const [omdbData, setOmdbData] = useState(null);
  const [omdbError, setOmdbError] = useState(null);
  const [omdbDebug, setOmdbDebug] = useState([]);

  // Fetch trailer, episode stats, and OMDB enrichment on open
  useEffect(() => {
    setTrailerKey(null);
    setPicking(false);
    setSeasonStats(null);
    setOmdbData(null);
    setOmdbError(null);
    setOmdbDebug([]);
    clearOmdbError();
    if (item.tmdbId && item.mediaType) {
      fetchTrailer(item.tmdbId, item.mediaType).then(key => {
        if (key) setTrailerKey(key);
      });
      const omdbPromise = fetchOmdbShowInfo(item.tmdbId, item.mediaType, item.title, item.year,
        step => setOmdbDebug(prev => [...prev, step])
      );
      omdbPromise.then(data => {
        if (data) setOmdbData(data);
        const err = getOmdbError();
        if (err) setOmdbError(err);
      });
      if (item.mediaType === 'tv') {
        // Episode ratings are keyed by IMDb id, not TMDB id — reuse the
        // show-level OMDB fetch's imdbId if the sheet enrichment hasn't
        // already resolved one, rather than looking it up a second time.
        const imdbIdPromise = item.imdbId ? Promise.resolve(item.imdbId) : omdbPromise.then(d => d?.imdbId);
        imdbIdPromise.then(imdbId => {
          if (!imdbId) return;
          fetchSeasonStats(imdbId).then(stats => {
            if (stats?.length) setSeasonStats(stats);
          });
        });
      }
    }
  }, [item.tmdbId, item.mediaType]);

  // Close on Escape
  useEffect(() => {
    const handler = e => e.key === 'Escape' && (picking ? setPicking(false) : onClose());
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose, picking]);

  // Lock body scroll
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  function handleSelect(newData) {
    // The picker now offers both movies and TV shows — save under whichever
    // type was actually picked, not the item's (possibly wrong) original
    // guess, so the correction is keyed the way getOverride expects.
    saveOverride(newData.mediaType || item.mediaType, item.title, item.year, newData);
    onCorrect(item, newData);
    setPicking(false);
  }

  // Merge OMDB data into item — sheet data takes priority, OMDB fills missing fields
  const rating         = item.rating         || omdbData?.rating         || null;
  const votes          = item.votes          || omdbData?.votes          || null;
  const rottenTomatoes = item.rottenTomatoes || omdbData?.rottenTomatoes || null;
  const overview       = item.overview       || omdbData?.plot           || null;
  const imdbId         = item.imdbId         || omdbData?.imdbId         || null;

  const genres = item.genre
    ? item.genre.split(',').map(g => g.trim()).filter(Boolean)
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />

      <div className="relative bg-[#13131f] rounded-t-2xl sm:rounded-2xl w-full sm:max-w-3xl lg:max-w-5xl max-h-[92vh] sm:max-h-[88vh] overflow-y-auto shadow-2xl border border-white/5">

        {/* Hero backdrop (only in main view) */}
        {!picking && item.backdropUrl && (
          <div className="relative h-44 sm:h-60 overflow-hidden rounded-t-2xl flex-shrink-0">
            <img src={item.backdropUrl} alt="" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#13131f] via-[#13131f]/40 to-transparent" />
          </div>
        )}

        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 bg-black/50 hover:bg-black/80 text-white rounded-full p-2 transition"
          aria-label="Close"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Picker view */}
        {picking ? (
          <PickerGrid
            title={item.title}
            mediaType={item.mediaType}
            onSelect={handleSelect}
            onCancel={() => setPicking(false)}
          />
        ) : (
          /* Main info view */
          <div className="p-6 flex gap-5">
            {item.posterUrl && (
              <div className={`flex-shrink-0 w-28 sm:w-36 ${item.backdropUrl ? '-mt-16 sm:-mt-20' : ''}`}>
                <img
                  src={item.posterUrl}
                  alt={item.title}
                  className="w-full rounded-xl shadow-2xl border border-white/10"
                />
              </div>
            )}

            <div className={`flex-1 min-w-0 ${seasonStats ? 'lg:grid lg:grid-cols-[1fr_320px] lg:gap-6 lg:items-start' : ''}`}>
              {/* Left column: text info */}
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-white leading-tight">{item.title}</h2>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2">
                  {item.year && <span className="text-gray-400 text-sm">{item.year}</span>}
                  {item.service && (
                    <span className="text-xs px-2 py-0.5 rounded bg-white/10 text-gray-300 border border-white/10">
                      {item.service}
                    </span>
                  )}
                  {item.status && (
                    <span className={`text-sm font-medium ${getStatusColor(item.status)}`}>
                      {item.status}
                    </span>
                  )}
                  {item.tmdbRating && (
                    <span className="text-yellow-400 text-sm font-medium">★ {item.tmdbRating} TMDB</span>
                  )}
                  {(rating || imdbId) && (
                    imdbId ? (
                      // Always link out once we know the IMDb ID, even with no
                      // rating yet — OMDB's data can lag the real IMDb page
                      // (e.g. a show with tens of thousands of votes there
                      // still showing N/A here), so the link is how to check.
                      <a
                        href={`https://www.imdb.com/title/${imdbId}/`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-purple-300 text-sm hover:text-purple-200 hover:underline transition-colors"
                        onClick={e => e.stopPropagation()}
                      >
                        IMDB: {rating || 'N/A'}
                      </a>
                    ) : (
                      <span className="text-purple-300 text-sm">IMDB: {rating}</span>
                    )
                  )}
                  {rottenTomatoes && (
                    <span className="text-red-400 text-sm">🍅 {rottenTomatoes}</span>
                  )}
                  {votes && (
                    <span className="text-gray-500 text-xs">{votes} votes</span>
                  )}
                </div>

                {trailerKey && (
                  <a
                    href={`https://www.youtube.com/watch?v=${trailerKey}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 mt-3 px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-sm font-semibold rounded-lg transition"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                    Watch Trailer
                  </a>
                )}

                {genres.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {genres.map(g => (
                      <span key={g} className="px-2.5 py-1 bg-white/5 text-gray-400 text-xs rounded-full border border-white/10">
                        {g}
                      </span>
                    ))}
                  </div>
                )}

                {overview && (
                  <p className="text-gray-300 text-sm leading-relaxed mt-4">{overview}</p>
                )}

                {item.notes && (
                  <div className="mt-4 p-3 rounded-xl bg-white/5 border border-white/10">
                    <p className="text-[11px] text-gray-500 uppercase tracking-wider mb-1.5">My Notes</p>
                    <p className="text-gray-300 text-sm leading-relaxed">{item.notes}</p>
                  </div>
                )}

                {/* Charts shown below on small screens */}
                {seasonStats && (
                  <div className="lg:hidden">
                    <EpisodeRatingChart seasons={seasonStats} />
                    <SeasonAverageChart seasons={seasonStats} />
                  </div>
                )}

                {/* OMDB debug panel — shown only when OMDB returned nothing at all */}
                {!omdbData && omdbDebug.length > 0 && (
                  <div className="mt-4 p-3 rounded-xl bg-white/5 border border-white/10">
                    <p className="text-[11px] text-gray-500 uppercase tracking-wider mb-2">OMDB Debug</p>
                    <div className="space-y-1">
                      {omdbDebug.map((step, i) => (
                        <p key={i} className="text-gray-400 text-[11px] font-mono break-all">{step}</p>
                      ))}
                    </div>
                  </div>
                )}

                {/* OMDB error banner */}
                {omdbError && (
                  <div className="mt-4 flex items-start gap-2 px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs">
                    <svg className="w-4 h-4 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                    </svg>
                    <span>OMDB: {omdbError}</span>
                  </div>
                )}

                {/* Wrong match button */}
                <button
                  onClick={() => setPicking(true)}
                  className="mt-5 text-xs text-gray-600 hover:text-gray-400 transition underline underline-offset-2"
                >
                  Wrong movie/show? Pick a different match →
                </button>
              </div>

              {/* Right column: charts always visible on large screens */}
              {seasonStats && (
                <div className="hidden lg:block">
                  <EpisodeRatingChart seasons={seasonStats} className="mt-0" />
                  <SeasonAverageChart seasons={seasonStats} />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
