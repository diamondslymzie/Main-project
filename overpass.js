// ─────────────────────────────────────────────
//  OVERPASS API — Salon data from OpenStreetMap
// ─────────────────────────────────────────────

const Overpass = (() => {

  const KEYWORD_TAGS = {
    hair:    ['shop=hairdresser', 'shop=hair'],
    nail:    ['shop=nail_salon'],
    spa:     ['leisure=spa', 'shop=beauty'],
    barber:  ['shop=barber'],
    lash:    ['shop=beauty'],
    brow:    ['shop=beauty'],
    wax:     ['shop=beauty'],
    beauty:  ['shop=beauty', 'shop=hairdresser'],
    salon:   ['shop=hairdresser', 'shop=beauty', 'shop=nail_salon'],
    massage: ['leisure=spa', 'amenity=massage'],
    braid:   ['shop=hairdresser'],
    weave:   ['shop=hairdresser'],
  }

  const DEFAULT_TAGS = [
    'shop=hairdresser',
    'shop=beauty',
    'shop=nail_salon',
    'shop=barber',
    'leisure=spa',
  ]

  function tagsForKeyword(keyword) {
    if (!keyword) return DEFAULT_TAGS
    const lower = keyword.toLowerCase()
    for (const [key, tags] of Object.entries(KEYWORD_TAGS)) {
      if (lower.includes(key)) return tags
    }
    return DEFAULT_TAGS
  }

  function buildQuery(lat, lng, radiusM, tags) {
    const unique = [...new Set(tags)]
    const parts  = unique.map(tag => {
      const [k, v] = tag.split('=')
      return `  node["${k}"="${v}"](around:${radiusM},${lat},${lng});\n  way["${k}"="${v}"](around:${radiusM},${lat},${lng});`
    }).join('\n')
    return `[out:json][timeout:25];\n(\n${parts}\n);\nout center 80;`
  }

  function haversineKm(lat1, lng1, lat2, lng2) {
    const R = 6371
    const dLat = (lat2 - lat1) * Math.PI / 180
    const dLng = (lng2 - lng1) * Math.PI / 180
    const a = Math.sin(dLat/2)**2 +
      Math.cos(lat1*Math.PI/180) * Math.cos(lat2*Math.PI/180) * Math.sin(dLng/2)**2
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
  }

  function typeLabel(tags) {
    if (tags.shop === 'hairdresser' || tags.shop === 'hair') return 'Hair Salon'
    if (tags.shop === 'nail_salon')  return 'Nail Salon'
    if (tags.shop === 'barber')      return 'Barber Shop'
    if (tags.leisure === 'spa')      return 'Spa'
    if (tags.amenity === 'massage')  return 'Massage'
    return 'Beauty Salon'
  }

  function typeEmoji(label) {
    return { 'Hair Salon':'💇‍♀️', 'Nail Salon':'💅', 'Barber Shop':'💈', 'Spa':'🧖‍♀️', 'Massage':'💆‍♀️' }[label] || '✂️'
  }

  function parseHours(raw) {
    if (!raw) return null
    return raw.split(';').map(s =>
      s.trim()
       .replace(/Mo/g,'Mon').replace(/Tu/g,'Tue').replace(/We/g,'Wed')
       .replace(/Th/g,'Thu').replace(/Fr/g,'Fri').replace(/Sa/g,'Sat')
       .replace(/Su/g,'Sun').replace(/\boff\b/g,'Closed')
    ).filter(Boolean)
  }

  function normalize(el, userLat, userLng) {
    const lat  = el.lat  ?? el.center?.lat
    const lng  = el.lon  ?? el.center?.lon
    if (!lat || !lng) return null
    const tags = el.tags || {}
    const dist = haversineKm(userLat, userLng, lat, lng)
    const label = typeLabel(tags)

    const addr = [
      tags['addr:housenumber'],
      tags['addr:street'],
    ].filter(Boolean).join(' ')
    const vicinity = [addr, tags['addr:suburb'] || tags['addr:city']].filter(Boolean).join(', ')

    return {
      id:        `osm-${el.type}-${el.id}`,
      osmId:     el.id,
      osmType:   el.type,
      name:      tags.name || tags['name:en'] || label,
      vicinity,
      typeLabel: label,
      emoji:     typeEmoji(label),
      phone:     tags.phone || tags['contact:phone'] || null,
      website:   tags.website || tags['contact:website'] || null,
      hoursRaw:  tags.opening_hours || null,
      hoursParsed: parseHours(tags.opening_hours),
      lat, lng,
      distKm:    dist.toFixed(2),
      distM:     dist * 1000,
    }
  }

  async function search({ lat, lng, keyword = '', radiusKm = 5 }) {
    const tags  = tagsForKeyword(keyword)
    const query = buildQuery(lat, lng, radiusKm * 1000, tags)

    const res = await fetch(CONFIG.OVERPASS_URL, {
      method:  'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body:    `data=${encodeURIComponent(query)}`,
    })
    if (!res.ok) throw new Error(`Overpass HTTP ${res.status}`)
    const json = await res.json()

    let results = (json.elements || [])
      .map(el => normalize(el, lat, lng))
      .filter(Boolean)

    // Deduplicate
    const seen = new Set()
    results = results.filter(p => {
      const key = `${p.name.toLowerCase().trim()}-${Math.round(p.lat*400)}-${Math.round(p.lng*400)}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })

    results.sort((a, b) => a.distM - b.distM)
    return results
  }

  return { search, typeEmoji }
})()
