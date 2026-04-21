// ─────────────────────────────────────────────
//  MAP — Mapbox GL JS
// ─────────────────────────────────────────────

const MapModule = (() => {
  let map       = null
  let userMarker= null
  const markers = {}  // id → mapboxgl.Marker

  // ── Marker SVGs ─────────────────────────────
  function salonMarkerEl(active = false) {
    const size  = active ? 46 : 38
    const color = active ? '#e87c9e' : '#c8a96e'
    const wrap  = document.createElement('div')
    wrap.className = 'marker-wrap'
    wrap.style.cssText = `width:${size}px;height:${size * 1.26}px`
    wrap.innerHTML = `
      <svg viewBox="0 0 40 50" xmlns="http://www.w3.org/2000/svg"
           style="width:100%;height:100%;filter:drop-shadow(0 3px 7px rgba(0,0,0,.55))">
        <path d="M20 2C11.2 2 4 9.2 4 18c0 10.5 16 30 16 30S36 28.5 36 18C36 9.2 28.8 2 20 2z"
              fill="${color}"/>
        <circle cx="20" cy="18" r="8.5" fill="rgba(255,255,255,.92)"/>
        <text x="20" y="22.5" text-anchor="middle" font-size="10"
              fill="${color}" font-weight="800" font-family="sans-serif">✂</text>
      </svg>`
    return wrap
  }

  function userDotEl() {
    const wrap = document.createElement('div')
    wrap.className = 'user-dot-outer'
    wrap.innerHTML = `<div class="user-dot-ping"></div><div class="user-dot-inner"></div>`
    return wrap
  }

  // ── Init ─────────────────────────────────────
  function init(lat, lng, onSalonClick) {
    if (map) return

    mapboxgl.accessToken = CONFIG.MAPBOX_TOKEN
    map = new mapboxgl.Map({
      container: 'map',
      style:     CONFIG.MAP_STYLE,
      center:    [lng, lat],
      zoom:      14,
      attributionControl: false,
    })

    map.addControl(new mapboxgl.AttributionControl({ compact: true }), 'bottom-left')
    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'right')

    // User dot
    userMarker = new mapboxgl.Marker({ element: userDotEl(), anchor: 'center' })
      .setLngLat([lng, lat])
      .addTo(map)

    MapModule._onSalonClick = onSalonClick
  }

  // ── Update user position ─────────────────────
  function setUserPosition(lat, lng) {
    if (!map) return
    userMarker?.setLngLat([lng, lat])
  }

  // ── Render salon markers ─────────────────────
  function renderSalons(salons, activeSalonId) {
    if (!map) return

    // Remove old
    const currentIds = new Set(salons.map(s => s.id))
    for (const [id, m] of Object.entries(markers)) {
      if (!currentIds.has(id)) { m.remove(); delete markers[id] }
    }

    salons.forEach(salon => {
      const isActive = salon.id === activeSalonId

      // Remove to re-create if active state changed
      if (markers[salon.id]) {
        if (markers[salon.id]._isActive === isActive) return
        markers[salon.id].remove()
        delete markers[salon.id]
      }

      const el = salonMarkerEl(isActive)
      el.addEventListener('click', e => {
        e.stopPropagation()
        MapModule._onSalonClick?.(salon)
      })

      const marker = new mapboxgl.Marker({ element: el, anchor: 'bottom' })
        .setLngLat([salon.lng, salon.lat])
        .addTo(map)

      marker._isActive = isActive
      markers[salon.id] = marker
    })
  }

  // ── Fly to ───────────────────────────────────
  function flyTo(lat, lng, zoom = 15) {
    map?.flyTo({ center: [lng, lat], zoom, duration: 700, essential: true })
  }

  function recenter(lat, lng) {
    map?.flyTo({ center: [lng, lat], zoom: 14, duration: 600 })
  }

  return { init, setUserPosition, renderSalons, flyTo, recenter }
})()
