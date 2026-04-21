// ─────────────────────────────────────────────
//  FAVORITES — localStorage persistence
// ─────────────────────────────────────────────

const Favorites = (() => {
  const KEY = 'salon_finder_favs_v2'

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} }
  }

  function save(data) {
    localStorage.setItem(KEY, JSON.stringify(data))
  }

  function has(id) {
    return !!load()[id]
  }

  function toggle(salon) {
    const data = load()
    if (data[salon.id]) {
      delete data[salon.id]
    } else {
      data[salon.id] = {
        id:        salon.id,
        osmId:     salon.osmId,
        osmType:   salon.osmType,
        name:      salon.name,
        vicinity:  salon.vicinity,
        typeLabel: salon.typeLabel,
        emoji:     salon.emoji,
        phone:     salon.phone,
        website:   salon.website,
        lat:       salon.lat,
        lng:       salon.lng,
        savedAt:   Date.now(),
      }
    }
    save(data)
    return !!data[salon.id]
  }

  function getAll() {
    return Object.values(load()).sort((a, b) => b.savedAt - a.savedAt)
  }

  return { has, toggle, getAll }
})()
