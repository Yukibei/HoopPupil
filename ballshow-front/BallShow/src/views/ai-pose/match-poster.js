const LEGEND_POSTER_MAP = {
  'allen iverson': '/legends/allen-iverson.png',
  'derrick rose': '/legends/derrick-rose.png',
  'giannis antetokounmpo': '/legends/giannis-antetokounmpo.png',
  'ja morant': '/legends/ja-morant.png',
  'jayson tatum': '/legends/jayson-tatum.png',
  'kevin durant': '/legends/kevin-durant.png',
  'kevin garnett': '/legends/kevin-garnett.png',
  'klay thompson': '/legends/klay-thompson.png',
  'kobe bryant': '/legends/kobe-bryant.png',
  'kyrie irving': '/legends/kyrie-irving-poster.png',
  'lamelo ball': '/legends/lamelo-ball.png',
  'lebron james': '/legends/lebron-james.png',
  'michael jordan': '/legends/michael-jordan.png',
  'paul george': '/legends/paul-george.png',
  'russell westbrook': '/legends/russell-westbrook-back.png',
  'stephen curry': '/legends/stephen-curry.png',
  'tracy mcgrady': '/legends/tracy-mcgrady.png',
  'trae young': '/legends/trae-young.png',
  'zach lavine': '/legends/zach-lavine.png'
}

function normalizeStarName(starName) {
  return String(starName || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, ' ')
}

export function resolveMatchPoster(starName, templateImg) {
  if (templateImg && String(templateImg).trim()) {
    return String(templateImg).trim()
  }

  return LEGEND_POSTER_MAP[normalizeStarName(starName)] || ''
}
