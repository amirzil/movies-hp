// "The Best TV Shows of All Time" — Visual Capitalist, sourced from IMDb,
// Rotten Tomatoes and Metacritic (scripted, live-action series with 50K+
// IMDb ratings). Static/curated list, not derived from the sheets.
// overall = five-score average (IMDb and Metacritic user scores ×10).
// imdbId is each show's own IMDb title id (verified against OMDB by title +
// year) — used to link out to IMDb and to look up "my rating" directly from
// the synced IMDb-ratings data, independent of whether the show is tracked
// in the Movies/Series/Watched sheets at all (most of these classics aren't).
// tmdbId (resolved from imdbId via TMDB's /find) drives the runtime lookup
// of seasons/episodes/years-aired/Israel streaming — those aren't hardcoded
// since availability (and, for a still-running show, season/episode counts)
// changes over time.
export const BEST_SHOWS = [
  { rank: 1,  network: 'AMC',            title: 'Breaking Bad',                       year: 2008, imdbId: 'tt0903747',  tmdbId: 1396,  overall: 93.8, imdb: 95, tomatometer: 96,  popcornmeter: 97, mcCritics: 87, mcUsers: 94 },
  { rank: 2,  network: 'HBO',            title: 'The Sopranos',                       year: 1999, imdbId: 'tt0141842',  tmdbId: 1398,  overall: 93.4, imdb: 92, tomatometer: 92,  popcornmeter: 96, mcCritics: 94, mcUsers: 93 },
  { rank: 3,  network: 'HBO',            title: 'The Wire',                           year: 2002, imdbId: 'tt0306414',  tmdbId: 1438,  overall: 93.2, imdb: 93, tomatometer: 94,  popcornmeter: 96, mcCritics: 91, mcUsers: 92 },
  { rank: 4,  network: 'HBO',            title: 'Band of Brothers',                   year: 2001, imdbId: 'tt0185906',  tmdbId: 4613,  overall: 93.0, imdb: 94, tomatometer: 94,  popcornmeter: 97, mcCritics: 87, mcUsers: 93 },
  { rank: 5,  network: 'AMC',            title: 'Better Call Saul',                   year: 2015, imdbId: 'tt3032476',  tmdbId: 60059,  overall: 92.0, imdb: 90, tomatometer: 98,  popcornmeter: 96, mcCritics: 86, mcUsers: 90 },
  { rank: 6,  network: 'NBC',            title: 'Freaks and Geeks',                   year: 1999, imdbId: 'tt0193676',  tmdbId: 2382,  overall: 91.8, imdb: 87, tomatometer: 100, popcornmeter: 96, mcCritics: 88, mcUsers: 88 },
  { rank: 7,  network: 'HBO',            title: 'Chernobyl',                          year: 2019, imdbId: 'tt7366338',  tmdbId: 87108,  overall: 91.6, imdb: 93, tomatometer: 95,  popcornmeter: 97, mcCritics: 82, mcUsers: 91 },
  { rank: 8,  network: 'Prime Video',    title: 'Fleabag',                            year: 2016, imdbId: 'tt5687612',  tmdbId: 67070,  overall: 90.8, imdb: 87, tomatometer: 100, popcornmeter: 92, mcCritics: 92, mcUsers: 83 },
  { rank: 8,  network: 'SYFY',           title: 'Battlestar Galactica (2004)',        year: 2004, imdbId: 'tt0407362',  tmdbId: 1972,  overall: 90.8, imdb: 87, tomatometer: 95,  popcornmeter: 94, mcCritics: 89, mcUsers: 89 },
  { rank: 10, network: 'FX',             title: 'Justified',                          year: 2010, imdbId: 'tt1489428',  tmdbId: 1436,  overall: 90.6, imdb: 86, tomatometer: 97,  popcornmeter: 95, mcCritics: 86, mcUsers: 89 },
  { rank: 11, network: 'FX',             title: 'The Shield',                         year: 2002, imdbId: 'tt0286486',  tmdbId: 1414,  overall: 90.4, imdb: 87, tomatometer: 90,  popcornmeter: 96, mcCritics: 89, mcUsers: 90 },
  { rank: 12, network: 'AMC',            title: 'Mad Men',                            year: 2007, imdbId: 'tt0804503',  tmdbId: 1104,  overall: 90.0, imdb: 87, tomatometer: 94,  popcornmeter: 95, mcCritics: 86, mcUsers: 88 },
  { rank: 13, network: 'FX',             title: 'The Americans',                      year: 2013, imdbId: 'tt2149175',  tmdbId: 46533,  overall: 89.8, imdb: 84, tomatometer: 96,  popcornmeter: 94, mcCritics: 89, mcUsers: 86 },
  { rank: 14, network: 'BBC Two',        title: 'The Office (UK)',                    year: 2001, imdbId: 'tt0290978',  tmdbId: 2996,  overall: 89.6, imdb: 85, tomatometer: 97,  popcornmeter: 87, mcCritics: 97, mcUsers: 82 },
  { rank: 14, network: 'HBO',            title: 'Deadwood',                           year: 2004, imdbId: 'tt0348914',  tmdbId: 1406,  overall: 89.6, imdb: 86, tomatometer: 92,  popcornmeter: 95, mcCritics: 85, mcUsers: 90 },
  { rank: 16, network: 'BBC America',    title: 'Happy Valley',                       year: 2014, imdbId: 'tt3428912',  tmdbId: 61244,  overall: 89.2, imdb: 85, tomatometer: 98,  popcornmeter: 94, mcCritics: 87, mcUsers: 82 },
  { rank: 17, network: 'FX',             title: 'Louie',                              year: 2010, imdbId: 'tt1492966',  tmdbId: 32962,  overall: 89.0, imdb: 85, tomatometer: 93,  popcornmeter: 94, mcCritics: 87, mcUsers: 86 },
  { rank: 17, network: 'NBC',            title: 'Friday Night Lights',                year: 2006, imdbId: 'tt0758745',  tmdbId: 4278,  overall: 89.0, imdb: 87, tomatometer: 97,  popcornmeter: 93, mcCritics: 83, mcUsers: 85 },
  { rank: 19, network: 'FX',             title: 'Atlanta',                            year: 2016, imdbId: 'tt4288182',  tmdbId: 65495,  overall: 88.8, imdb: 86, tomatometer: 98,  popcornmeter: 85, mcCritics: 92, mcUsers: 83 },
  { rank: 19, network: 'BBC',            title: 'Line of Duty',                       year: 2012, imdbId: 'tt2303687',  tmdbId: 43982,  overall: 88.8, imdb: 87, tomatometer: 96,  popcornmeter: 95, mcCritics: 86, mcUsers: 80 },
  { rank: 21, network: 'HBO',            title: 'Succession',                         year: 2018, imdbId: 'tt7660850',  tmdbId: 76331,  overall: 88.6, imdb: 88, tomatometer: 95,  popcornmeter: 88, mcCritics: 86, mcUsers: 86 },
  { rank: 21, network: 'Netflix',        title: 'Heartstopper',                       year: 2022, imdbId: 'tt10638036',  tmdbId: 124834, overall: 88.6, imdb: 85, tomatometer: 98,  popcornmeter: 95, mcCritics: 81, mcUsers: 84 },
  { rank: 23, network: 'Netflix',        title: 'Mindhunter',                         year: 2017, imdbId: 'tt5290382',  tmdbId: 67744,  overall: 88.4, imdb: 86, tomatometer: 97,  popcornmeter: 95, mcCritics: 80, mcUsers: 84 },
  { rank: 24, network: 'NBC',            title: 'Seinfeld',                           year: 1989, imdbId: 'tt0098904',  tmdbId: 1400,  overall: 88.2, imdb: 88, tomatometer: 89,  popcornmeter: 91, mcCritics: 84, mcUsers: 89 },
  { rank: 24, network: 'FX',             title: 'Shōgun',                             year: 2024, imdbId: 'tt2788316',  tmdbId: 126308,  overall: 88.2, imdb: 86, tomatometer: 99,  popcornmeter: 85, mcCritics: 85, mcUsers: 86 },
  { rank: 24, network: 'HBO',            title: 'Silicon Valley',                     year: 2014, imdbId: 'tt2575988',  tmdbId: 60573,  overall: 88.2, imdb: 85, tomatometer: 94,  popcornmeter: 93, mcCritics: 84, mcUsers: 85 },
  { rank: 24, network: 'FX',             title: 'What We Do in the Shadows',          year: 2019, imdbId: 'tt7908628',  tmdbId: 83631,  overall: 88.2, imdb: 85, tomatometer: 96,  popcornmeter: 92, mcCritics: 83, mcUsers: 85 },
  { rank: 28, network: 'HBO',            title: 'Boardwalk Empire',                   year: 2010, imdbId: 'tt0979432',  tmdbId: 1621,  overall: 88.0, imdb: 85, tomatometer: 92,  popcornmeter: 95, mcCritics: 83, mcUsers: 85 },
  { rank: 28, network: 'FX',             title: 'Mr Inbetween',                       year: 2018, imdbId: 'tt7472896',  tmdbId: 81358,  overall: 88.0, imdb: 87, tomatometer: 95,  popcornmeter: 98, mcCritics: 75, mcUsers: 85 },
  { rank: 30, network: 'Disney+',        title: 'Andor',                              year: 2022, imdbId: 'tt9253284',  tmdbId: 83867,  overall: 87.8, imdb: 86, tomatometer: 96,  popcornmeter: 89, mcCritics: 84, mcUsers: 84 },
  { rank: 30, network: 'HBO',            title: 'Curb Your Enthusiasm',               year: 2000, imdbId: 'tt0264235',  tmdbId: 4546,  overall: 87.8, imdb: 88, tomatometer: 92,  popcornmeter: 90, mcCritics: 84, mcUsers: 85 },
  { rank: 32, network: 'USA Network',    title: 'Mr. Robot',                          year: 2015, imdbId: 'tt4158110',  tmdbId: 62560,  overall: 87.6, imdb: 85, tomatometer: 94,  popcornmeter: 93, mcCritics: 80, mcUsers: 86 },
  { rank: 32, network: 'HBO',            title: 'Mare of Easttown',                   year: 2021, imdbId: 'tt10155688',  tmdbId: 115004, overall: 87.6, imdb: 84, tomatometer: 95,  popcornmeter: 94, mcCritics: 81, mcUsers: 84 },
  { rank: 34, network: 'Netflix',        title: "The Queen's Gambit",                 year: 2020, imdbId: 'tt10048342',  tmdbId: 87739, overall: 87.4, imdb: 85, tomatometer: 96,  popcornmeter: 94, mcCritics: 79, mcUsers: 83 },
  { rank: 34, network: 'NBC',            title: 'Hannibal',                           year: 2013, imdbId: 'tt2243973',  tmdbId: 40008,  overall: 87.4, imdb: 85, tomatometer: 93,  popcornmeter: 94, mcCritics: 77, mcUsers: 88 },
  { rank: 34, network: 'Netflix',        title: 'When They See Us',                   year: 2019, imdbId: 'tt7137906',  tmdbId: 81355,  overall: 87.4, imdb: 88, tomatometer: 96,  popcornmeter: 89, mcCritics: 86, mcUsers: 78 },
  { rank: 37, network: 'HBO',            title: 'Game of Thrones',                    year: 2011, imdbId: 'tt0944947',  tmdbId: 1399,  overall: 87.2, imdb: 92, tomatometer: 89,  popcornmeter: 85, mcCritics: 86, mcUsers: 84 },
  { rank: 37, network: 'BBC Two',        title: 'Peaky Blinders',                     year: 2013, imdbId: 'tt2442560',  tmdbId: 60574,  overall: 87.2, imdb: 87, tomatometer: 93,  popcornmeter: 93, mcCritics: 77, mcUsers: 86 },
  { rank: 37, network: 'Netflix',        title: 'Dark',                               year: 2017, imdbId: 'tt5753856',  tmdbId: 70523,  overall: 87.2, imdb: 87, tomatometer: 95,  popcornmeter: 94, mcCritics: 72, mcUsers: 88 },
  { rank: 37, network: 'FX',             title: 'Fargo',                              year: 2014, imdbId: 'tt2802850',  tmdbId: 60622,  overall: 87.2, imdb: 88, tomatometer: 93,  popcornmeter: 85, mcCritics: 84, mcUsers: 86 },
  { rank: 41, network: 'PBS',            title: 'Downton Abbey',                      year: 2010, imdbId: 'tt1606375',  tmdbId: 33907,  overall: 87.0, imdb: 87, tomatometer: 92,  popcornmeter: 94, mcCritics: 80, mcUsers: 82 },
  { rank: 41, network: 'HBO',            title: 'The Pitt',                           year: 2025, imdbId: 'tt31938062',  tmdbId: 250307, overall: 87.0, imdb: 89, tomatometer: 96,  popcornmeter: 87, mcCritics: 85, mcUsers: 78 },
  { rank: 41, network: 'HBO',            title: 'Flight of the Conchords',            year: 2007, imdbId: 'tt0863046',  tmdbId: 2742,  overall: 87.0, imdb: 85, tomatometer: 95,  popcornmeter: 98, mcCritics: 73, mcUsers: 84 },
  { rank: 44, network: 'Netflix',        title: 'Narcos',                             year: 2015, imdbId: 'tt2707408',  tmdbId: 63351,  overall: 86.8, imdb: 87, tomatometer: 89,  popcornmeter: 94, mcCritics: 77, mcUsers: 87 },
  { rank: 45, network: 'HBO',            title: 'Oz',                                 year: 1997, imdbId: 'tt0118421',  tmdbId: 3322,  overall: 86.4, imdb: 87, tomatometer: 93,  popcornmeter: 95, mcCritics: 73, mcUsers: 84 },
  { rank: 46, network: 'FX',             title: "It's Always Sunny in Philadelphia",  year: 2005, imdbId: 'tt0472954',  tmdbId: 2710,  overall: 86.2, imdb: 88, tomatometer: 94,  popcornmeter: 90, mcCritics: 72, mcUsers: 87 },
  { rank: 47, network: 'FOX',            title: 'House',                              year: 2004, imdbId: 'tt0412142',  tmdbId: 1408,  overall: 86.0, imdb: 87, tomatometer: 89,  popcornmeter: 95, mcCritics: 75, mcUsers: 84 },
  { rank: 47, network: 'Netflix',        title: 'The Haunting of Hill House',         year: 2018, imdbId: 'tt6763664',  tmdbId: 72844,  overall: 86.0, imdb: 85, tomatometer: 93,  popcornmeter: 91, mcCritics: 79, mcUsers: 82 },
  { rank: 49, network: 'ABC',            title: 'Lost',                               year: 2004, imdbId: 'tt0411008',  tmdbId: 4607,  overall: 85.8, imdb: 83, tomatometer: 86,  popcornmeter: 89, mcCritics: 84, mcUsers: 87 },
  { rank: 49, network: 'Netflix',        title: "Marvel's Daredevil",                 year: 2015, imdbId: 'tt3322312',  tmdbId: 61889,  overall: 85.8, imdb: 86, tomatometer: 92,  popcornmeter: 90, mcCritics: 72, mcUsers: 89 },
  { rank: 49, network: 'Apple TV',       title: 'Severance',                          year: 2022, imdbId: 'tt11280740',  tmdbId: 95396, overall: 85.8, imdb: 86, tomatometer: 95,  popcornmeter: 80, mcCritics: 85, mcUsers: 83 },
  { rank: 49, network: 'ABC',            title: 'Twin Peaks (1990)',                  year: 1990, imdbId: 'tt0098936',  tmdbId: 1920,  overall: 85.8, imdb: 87, tomatometer: 77,  popcornmeter: 92, mcCritics: 83, mcUsers: 90 },
];
