import { useMemo } from 'react';
import { BEST_SHOWS } from '../data/bestShows.js';

// A couple of entries in the list disambiguate the show with a trailing
// "(2004)"/"(1990)" that won't appear in the sheets — strip it for matching
// only, the display title keeps it.
function normalizeTitle(t) {
  return t.trim().toLowerCase().replace(/\s*\([^)]*\)\s*$/, '').trim();
}

const COLUMNS = [
  { key: 'imdb',         label: 'IMDb' },
  { key: 'tomatometer',  label: 'Tomatometer' },
  { key: 'popcornmeter', label: 'Popcornmeter' },
  { key: 'mcCritics',    label: 'MC Critics' },
  { key: 'mcUsers',      label: 'MC Users' },
];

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

export default function BestShowsTable({ movies, series, watched }) {
  // My personal rating comes from whichever of the three sheet-driven lists
  // already resolved this title to an IMDb id and synced a rating for it —
  // not a fresh lookup, since this page's list is independent of the sheets.
  const myRatingByTitle = useMemo(() => {
    const map = new Map();
    for (const item of [...movies, ...series, ...watched]) {
      if (item.myRating == null) continue;
      map.set(normalizeTitle(item.title), item.myRating);
    }
    return map;
  }, [movies, series, watched]);

  return (
    <div className="max-w-screen-2xl mx-auto px-6 py-6 overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="text-gray-400 text-xs uppercase tracking-wider border-b border-white/10">
            <th className="px-3 py-2 text-center">#</th>
            <th className="px-3 py-2">Show</th>
            <th className="px-3 py-2 text-center">Overall</th>
            {COLUMNS.map(c => (
              <th key={c.key} className="px-3 py-2 text-center whitespace-nowrap">{c.label}</th>
            ))}
            <th className="px-3 py-2 text-center">My Rating</th>
          </tr>
        </thead>
        <tbody>
          {BEST_SHOWS.map(show => {
            const myRating = myRatingByTitle.get(normalizeTitle(show.title));
            return (
              <tr key={`${show.rank}-${show.title}`} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                <td className="px-3 py-2.5 text-center text-gray-400 font-medium">{show.rank}</td>
                <td className="px-3 py-2.5">
                  <div className="text-white font-medium">{show.title}</div>
                  <div className="text-gray-500 text-xs">{show.network} · {show.year}</div>
                </td>
                <ScoreCell value={show.overall} range={OVERALL_RANGE} />
                {COLUMNS.map(c => (
                  <ScoreCell key={c.key} value={show[c.key]} range={RANGES[c.key]} />
                ))}
                <td className="px-3 py-2.5 text-center whitespace-nowrap">
                  {myRating != null ? (
                    <span className="text-purple-400 text-sm font-semibold">★ {myRating}</span>
                  ) : (
                    <span className="text-gray-600 text-sm">Haven't watched</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
