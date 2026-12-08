import { useMemo } from 'react';

function formatFutureDate(raw) {
  if (!raw) return null;
  const d = new Date(raw);
  if (isNaN(d.getTime())) return null;
  if (d < new Date()) return null; // past — don't show
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yy = String(d.getFullYear()).slice(-2);
  return `${dd}/${mm}/${yy}`;
}

function formatRuntime(runtime) {
  if (!runtime) return null;
  const match = runtime.match(/(\d+)/);
  if (!match) return null;
  const mins = parseInt(match[1], 10);
  if (isNaN(mins) || mins === 0) return null;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function noSubs(subs) {
  const v = subs?.trim().toLowerCase();
  return v === 'n' || v === 'no';
}

function NoSubsBadge() {
  return (
    <div
      title="No Hebrew subtitles"
      className="flex items-center gap-1 bg-black/70 text-red-400 text-[10px] font-semibold px-1.5 py-0.5 rounded leading-none border border-red-500/40"
    >
      {/* Subtitle/CC icon with slash */}
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="6" width="20" height="14" rx="2" />
        <path d="M8 12h4M8 16h8" />
        <line x1="3" y1="3" x2="21" y2="21" stroke="currentColor" strokeWidth="2.5" />
      </svg>
      עב
    </div>
  );
}

const STATUS_BADGE = {
  'watched':       { bg: 'bg-green-500', label: 'Watched' },
  'watching':      { bg: 'bg-blue-500',  label: 'Watching' },
  'want to watch': { bg: 'bg-amber-500', label: 'Want' },
};

function StatusBadge({ status }) {
  if (!status) return null;
  const lower = status.toLowerCase();
  const match = Object.entries(STATUS_BADGE).find(([k]) => lower.includes(k));
  if (!match) return null;
  return (
    <span className={`${match[1].bg} text-white text-[10px] font-semibold px-1.5 py-0.5 rounded leading-none`}>
      {match[1].label}
    </span>
  );
}

// Returns the worst season if any season avg < 7, otherwise null
function getQualityDrop(tmdbId) {
  if (!tmdbId) return null;
  try {
    const raw = localStorage.getItem(`omdb:seasons:${tmdbId}`);
    if (!raw) return null;
    const { data } = JSON.parse(raw);
    if (!data?.length) return null;
    let worst = null;
    for (const s of data) {
      const rated = s.episodes?.filter(e => e.rating != null);
      if (!rated?.length) continue;
      const avg = rated.reduce((sum, e) => sum + e.rating, 0) / rated.length;
      if (avg < 7 && (!worst || avg < worst.avg)) {
        worst = { season: s.season, avg };
      }
    }
    return worst;
  } catch { return null; }
}

export default function MediaCard({ item, onClick }) {
  const qualityDrop = useMemo(
    () => item.mediaType === 'tv' ? getQualityDrop(item.tmdbId) : null,
    [item.tmdbId, item.mediaType]
  );

  return (
    <div
      onClick={() => onClick(item)}
      className="group relative cursor-pointer rounded-lg overflow-hidden bg-[#1a1a2e] aspect-[2/3]"
    >
      {/* Poster or placeholder */}
      {item.posterUrl ? (
        <img
          src={item.posterUrl}
          alt={item.title}
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-4 bg-gradient-to-br from-purple-900/20 to-blue-900/20">
          <svg className="w-10 h-10 text-gray-700 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1}
              d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
          </svg>
          <p className="text-center text-sm font-medium text-white line-clamp-3 leading-snug">{item.title}</p>
          {item.year && <p className="text-gray-500 text-xs mt-1">{item.year}</p>}
        </div>
      )}

      {/* Abandoned (Started but not continuing) overlay — takes priority over
          the quality-drop overlay since it's a stronger "don't watch" signal */}
      {item.abandoned ? (
        <>
          <div className="absolute inset-0 bg-black/75 pointer-events-none z-[5] grayscale" />
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-[5] gap-1 px-3 text-center">
            <svg className="w-14 h-14 text-red-500 drop-shadow-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <circle cx="12" cy="12" r="9" />
              <path d="M8 8l8 8" />
            </svg>
            <span className="bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full border border-red-400/50">
              Started, not continuing
            </span>
          </div>
        </>
      ) : qualityDrop && (
        <>
          <div className="absolute inset-0 bg-red-950/60 pointer-events-none z-[5]" />
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-[5] gap-1">
            <svg className="w-14 h-14 text-red-500 drop-shadow-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
            <span className="bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full border border-red-400/50">
              S{qualityDrop.season} · {qualityDrop.avg.toFixed(1)}/10
            </span>
          </div>
        </>
      )}

      {/* Always-visible bottom gradient */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent pointer-events-none" />

      {/* Bottom info — always visible */}
      <div className="absolute bottom-0 inset-x-0 p-2 pointer-events-none">
        {/* Title — fades in on hover */}
        <h3 className="text-white font-semibold text-sm line-clamp-2 leading-tight mb-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          {item.title}
        </h3>
        {/* Year + last episode + rating — always visible */}
        <div className="flex items-center gap-2 flex-wrap">
          {item.year && <span className="text-gray-300 text-sm">{item.year}</span>}
          {item.mediaType === 'movie' && formatRuntime(item.runtime) && (
            <span className="text-gray-400 text-xs">· {formatRuntime(item.runtime)}</span>
          )}
          {formatFutureDate(item.lastEpisode) && (
            <span className="text-gray-400 text-sm">· {formatFutureDate(item.lastEpisode)}</span>
          )}
          {item.rating && (
            <span className="text-yellow-400 text-sm font-semibold">★ {item.rating}</span>
          )}
          {item.myRating != null && (
            <span className="text-purple-400 text-sm font-semibold">Me {item.myRating}</span>
          )}
          {item.mediaType === 'tv' && item.currentSeason && (
            <span className="text-blue-400 text-xs">
              · S{item.currentSeason.season}{item.currentSeason.airing ? ' airing' : ''}
            </span>
          )}
          {item.rottenTomatoes && (
            <span className="text-red-400 text-sm font-medium opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              🍅 {item.rottenTomatoes}
            </span>
          )}
        </div>
      </div>

      {/* Status badge */}
      {item.status && (
        <div className="absolute top-2 right-2">
          <StatusBadge status={item.status} />
        </div>
      )}

      {/* No Hebrew subtitles badge */}
      {noSubs(item.subs) && (
        <div className="absolute top-2 left-2">
          <NoSubsBadge />
        </div>
      )}
    </div>
  );
}
