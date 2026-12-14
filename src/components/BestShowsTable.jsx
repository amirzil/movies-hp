import { useState, useEffect } from 'react';
import { BEST_SHOWS } from '../data/bestShows.js';
import { loadImdbRatings, fetchShowMeta } from '../utils/tmdb.js';
import { TMDB_IMAGE_BASE } from '../config.js';

const META_BATCH_SIZE = 8;

function formatYears(meta, fallbackYear) {
  if (!meta?.firstYear) return fallbackYear;
  if (meta.inProduction) return `${meta.firstYear}–`;
  if (!meta.lastYear || meta.lastYear === meta.firstYear) return meta.firstYear;
  return `${meta.firstYear}–${meta.lastYear}`;
}

// Same Simple Icons CDN FilterBar already uses for streaming-service logos.
const IMDB_ICON = 'https://cdn.simpleicons.org/imdb/F5C518';
const RT_ICON    = 'https://cdn.simpleicons.org/rottentomatoes/FA320A';
const MC_ICON    = 'https://cdn.simpleicons.org/metacritic/ffffff';

const COLUMNS = [
  { key: 'imdb',         label: 'IMDb',         icon: IMDB_ICON },
  // Tomatometer (critics) and Popcornmeter (audience) are both Rotten
  // Tomatoes scores — RT itself tells them apart with the tomato vs. the
  // popcorn bucket, so that's reused here instead of one logo for both.
  { key: 'tomatometer',  label: 'Tomatometer',  icon: RT_ICON },
  { key: 'popcornmeter', label: 'Popcornmeter', emoji: '🍿' },
  { key: 'mcCritics',    label: 'MC Critics',   icon: MC_ICON },
  { key: 'mcUsers',      label: 'MC Users',     icon: MC_ICON },
];

function ColumnIcon({ icon, emoji, alt }) {
  if (emoji) return <span className="text-sm leading-none">{emoji}</span>;
  return <img src={icon} alt={alt} className="w-4 h-4 object-contain" />;
}

function columnRange(key) {
  const values = BEST_SHOWS.map(s => s[key]);
  return { min: Math.min(...values), max: Math.max(...values) };
}

const RANGES = Object.fromEntries(COLUMNS.map(c => [c.key, columnRange(c.key)]));
const OVERALL_RANGE = columnRange('overall');

// Green (high) to red (low), scaled to this column's actual min/max — same
// idea as the source infographic's per-column heatmap.
function heatColor(value, { min, max }) {
  if (max === min) return 'hsl(120, 55%, 30%)';
  const t = (value - min) / (max - min);
  return `hsl(${Math.round(t * 120)}, 60%, 30%)`;
}

function ScoreCell({ value, range }) {
  return (
    <td
      className="text-center text-sm font-semibold text-white px-3 py-2.5 whitespace-nowrap"
      style={{ backgroundColor: heatColor(value, range) }}
    >
      {value}
    </td>
  );
}

export default function BestShowsTable() {
  // Each show carries its own verified IMDb id, so "my rating" is looked up
  // directly from the synced IMDb-ratings data — not from the Movies/Series/
  // Watched sheets, which most of these classics were never logged into.
  const [imdbRatings, setImdbRatings] = useState(null);
  const [onlyNotWatched, setOnlyNotWatched] = useState(false);
  // Years aired / seasons / episodes / Israel streaming — keyed by tmdbId,
  // filled in progressively so the table renders immediately and each row
  // fills in as its batch resolves, rather than blocking on all 52 at once.
  const [showMeta, setShowMeta] = useState({});

  useEffect(() => {
    let active = true;
    loadImdbRatings().then(ratings => { if (active) setImdbRatings(ratings || {}); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      for (let i = 0; i < BEST_SHOWS.length; i += META_BATCH_SIZE) {
        const batch = BEST_SHOWS.slice(i, i + META_BATCH_SIZE);
        const metas = await Promise.all(batch.map(s => fetchShowMeta(s.tmdbId)));
        if (!active) return;
        setShowMeta(prev => {
          const next = { ...prev };
          batch.forEach((s, j) => { next[s.tmdbId] = metas[j]; });
          return next;
        });
      }
    })();
    return () => { active = false; };
  }, []);

  // Filtering requires knowing what's watched — until ratings load, ignore
  // the toggle rather than hide everything.
  const visibleShows = (onlyNotWatched && imdbRatings)
    ? BEST_SHOWS.filter(s => imdbRatings[s.imdbId]?.value == null)
    : BEST_SHOWS;

  return (
    <div className="max-w-screen-2xl mx-auto px-6 py-6">
      <div className="flex items-center gap-3 mb-4">
        <button
          onClick={() => setOnlyNotWatched(v => !v)}
          className={`px-4 py-1.5 text-sm rounded-lg border transition-all ${
            onlyNotWatched
              ? 'bg-purple-500/20 text-purple-300 border-purple-500/40'
              : 'bg-white/5 text-gray-400 border-white/10 hover:bg-white/10 hover:text-white'
          }`}
        >
          Not Watched Only
        </button>
        {onlyNotWatched && (
          <span className="text-xs text-gray-500">{visibleShows.length} of {BEST_SHOWS.length}</span>
        )}
      </div>

      <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="text-gray-400 text-xs uppercase tracking-wider border-b border-white/10">
            <th className="px-3 py-2 text-center">#</th>
            <th className="px-3 py-2">Show</th>
            <th className="px-3 py-2 text-center">Seasons</th>
            <th className="px-3 py-2 text-center">Episodes</th>
            <th className="px-3 py-2 text-center">Overall</th>
            {COLUMNS.map(c => (
              <th key={c.key} className="px-3 py-2 text-center whitespace-nowrap">
                <div className="flex flex-col items-center gap-1">
                  <ColumnIcon icon={c.icon} emoji={c.emoji} alt={c.label} />
                  <span>{c.label}</span>
                </div>
              </th>
            ))}
            <th className="px-3 py-2 text-center">My Rating</th>
            <th className="px-3 py-2 text-center">Streaming (IL)</th>
          </tr>
        </thead>
        <tbody>
          {visibleShows.map(show => {
            const myRating = imdbRatings?.[show.imdbId]?.value;
            const meta = showMeta[show.tmdbId];
            return (
              <tr key={`${show.rank}-${show.title}`} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                <td className="px-3 py-2.5 text-center text-gray-400 font-medium">{show.rank}</td>
                <td className="px-3 py-2.5">
                  <a
                    href={`https://www.imdb.com/title/${show.imdbId}/`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white font-medium hover:text-purple-300 hover:underline transition-colors"
                  >
                    {show.title}
                  </a>
                  <div className="text-gray-500 text-xs">{show.network} · {formatYears(meta, show.year)}</div>
                </td>
                <td className="px-3 py-2.5 text-center text-gray-300 text-sm whitespace-nowrap">
                  {meta ? (meta.seasons ?? '—') : '…'}
                </td>
                <td className="px-3 py-2.5 text-center text-gray-300 text-sm whitespace-nowrap">
                  {meta ? (meta.episodes ?? '—') : '…'}
                </td>
                <ScoreCell value={show.overall} range={OVERALL_RANGE} />
                {COLUMNS.map(c => (
                  <ScoreCell key={c.key} value={show[c.key]} range={RANGES[c.key]} />
                ))}
                <td className="px-3 py-2.5 text-center whitespace-nowrap">
                  {myRating != null ? (
                    <span className="text-purple-400 text-sm font-semibold">★ {myRating}</span>
                  ) : imdbRatings == null ? (
                    <span className="text-gray-700 text-sm">…</span>
                  ) : (
                    <span className="text-gray-600 text-sm">Haven't watched</span>
                  )}
                </td>
                <td className="px-3 py-2.5 text-center whitespace-nowrap">
                  {!meta ? (
                    <span className="text-gray-700 text-sm">…</span>
                  ) : meta.israelProviders.length ? (
                    <div className="flex items-center justify-center gap-1">
                      {meta.israelProviders.map(p => (
                        <img
                          key={p.name}
                          src={`${TMDB_IMAGE_BASE}${p.logo}`}
                          alt={p.name}
                          title={p.name}
                          className="w-6 h-6 rounded-md"
                        />
                      ))}
                    </div>
                  ) : (
                    <span className="text-gray-600 text-xs">Not streaming</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      </div>
    </div>
  );
}
