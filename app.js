// ─────────────────────────────────────────────
//  APP — Main controller
// ─────────────────────────────────────────────

const App = (() => {

  // ── State ────────────────────────────────────
  let state = {
    lat:      null,
    lng:      null,
    salons:   [],
    activeId: null,
    tab:      'map',
    drawerExpanded: false,
    filters: {
      openNow:    false,
      distanceKm: 1,
    },
    keyword: '',
    loading: false,
  }

  // ── Boot ─────────────────────────────────────
  function boot() {
    // Validate token
    if (!CONFIG.MAPBOX_TOKEN || CONFIG.MAPBOX_TOKEN === 'YOUR_MAPBOX_TOKEN_HERE') {
      setMsg('⚠️ Open js/config.js and paste your Mapbox token.', true)
      return
    }

    setMsg('Finding your location…')
    getLocation()
    bindSearch()
  }

  // ── Geolocation ──────────────────────────────
  function getLocation() {
    if (!navigator.geolocation) {
      setMsg('Geolocation not supported by your browser.', true)
      return
    }
    navigator.geolocation.getCurrentPosition(onLocationOk, onLocationErr, {
      enableHighAccuracy: true, timeout: 12000, maximumAge: 30000,
    })
  }

  function onLocationOk(pos) {
    state.lat = pos.coords.latitude
    state.lng = pos.coords.longitude
    showApp()
    MapModule.init(state.lat, state.lng, onMarkerClick)
    doSearch()
  }

  function onLocationErr(err) {
    const msgs = {
      1: 'Location access denied. Enable location in Safari Settings, then tap Try Again.',
      2: 'Could not determine location. Check signal and try again.',
      3: 'Location request timed out. Try again.',
    }
    setMsg(msgs[err.code] || 'Location error.', true)
    document.getElementById('splashRetry').style.display = 'block'
  }

  function retryLocation() {
    document.getElementById('splashRetry').style.display = 'none'
    document.getElementById('splashNote').textContent = ''
    setMsg('Finding your location…')
    getLocation()
  }

  // ── App shell ────────────────────────────────
  function showApp() {
    document.getElementById('splash').style.display = 'none'
    document.getElementById('app').style.display    = 'flex'
  }

  function setMsg(msg, isError = false) {
    document.getElementById('splashMsg').textContent  = msg
    document.getElementById('splashNote').textContent = isError ? 'Tip: go to Settings → Safari → Location → Allow' : ''
    const spinner = document.querySelector('.splash-status .spinner')
    if (spinner) spinner.style.display = isError ? 'none' : 'block'
  }

  // ── Search binding ────────────────────────────
  function bindSearch() {
    const input = document.getElementById('searchInput')
    const clearBtn = document.getElementById('clearBtn')

    input.addEventListener('input', () => {
      clearBtn.style.display = input.value ? 'block' : 'none'
      fetchSuggestions(input.value)
    })
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') { hideSuggestions(); doSearch() }
      if (e.key === 'Escape') hideSuggestions()
    })
  }

  // ── Mapbox Geocoding suggestions ─────────────
  let suggestTimer = null
  async function fetchSuggestions(q) {
    clearTimeout(suggestTimer)
    if (!q || q.length < 3) { hideSuggestions(); return }

    suggestTimer = setTimeout(async () => {
      try {
        const res = await fetch(
          `https://api.mapbox.com/search/geocode/v6/forward?q=${encodeURIComponent(q)}&types=place,district,locality&access_token=${CONFIG.MAPBOX_TOKEN}&limit=4`
        )
        if (!res.ok) return
        const data = await res.json()
        renderSuggestions(data.features || [])
      } catch { /* ignore */ }
    }, 350)
  }

  function renderSuggestions(features) {
    const box = document.getElementById('suggestions')
    if (!features.length) { hideSuggestions(); return }

    box.innerHTML = features.map((f, i) => {
      const name = f.properties?.name || ''
      const addr = f.properties?.full_address || f.properties?.context?.country?.name || ''
      const [lng, lat] = f.geometry.coordinates
      return `
        <button class="suggestion-item" onclick="App._pickSuggestion(${lat},${lng},'${esc(name)}')">
          <span style="opacity:.5;font-size:13px">📍</span>
          <div>
            <div class="suggestion-name">${esc(name)}</div>
            <div class="suggestion-addr">${esc(addr)}</div>
          </div>
        </button>`
    }).join('')
    box.style.display = 'block'
  }

  function hideSuggestions() {
    document.getElementById('suggestions').style.display = 'none'
  }

  function _pickSuggestion(lat, lng, name) {
    state.lat = lat
    state.lng = lng
    document.getElementById('searchInput').value = name
    document.getElementById('clearBtn').style.display = 'block'
    hideSuggestions()
    MapModule.flyTo(lat, lng, 13)
    doSearch()
  }

  // ── Search ────────────────────────────────────
  async function doSearch() {
    hideSuggestions()
    if (!state.lat) return
    const keyword = document.getElementById('searchInput').value.trim()
    state.keyword = keyword
    setLoading(true)

    try {
      let results = await Overpass.search({
        lat: state.lat,
        lng: state.lng,
        keyword,
        radiusKm: state.filters.distanceKm,
      })

      if (state.filters.openNow) {
        results = results.filter(s => s.hoursRaw)
      }

      state.salons = results
      renderAll()
    } catch (err) {
      console.error(err)
      setError('Could not load salon data. Check your connection.')
    } finally {
      setLoading(false)
    }
  }

  function clearSearch() {
    document.getElementById('searchInput').value = ''
    document.getElementById('clearBtn').style.display = 'none'
    state.keyword = ''
    hideSuggestions()
  }

  function quickSearch(keyword) {
    document.getElementById('searchInput').value = keyword
    document.getElementById('clearBtn').style.display = 'block'
    doSearch()
  }

  // ── Filters ───────────────────────────────────
  function toggleFilter(name) {
    if (name === 'openNow') {
      state.filters.openNow = !state.filters.openNow
      document.getElementById('filterOpen').classList.toggle('active', state.filters.openNow)
    }
    doSearch()
  }

  function setDistance(km) {
    state.filters.distanceKm = km
    document.querySelectorAll('.filter-row .filter-chip:not(#filterOpen)').forEach(b => b.classList.remove('active'))
    document.getElementById(`filter${km}km`).classList.add('active')
    doSearch()
  }

  // ── Tabs ──────────────────────────────────────
  function setTab(tab) {
    state.tab = tab
    document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'))
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'))
    document.getElementById(`tab${cap(tab)}`).classList.add('active')
    document.getElementById(`view${cap(tab)}`).classList.add('active')

    if (tab === 'favs') renderFavs()
  }

  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1) }

  // ── Drawer ────────────────────────────────────
  function toggleDrawer() {
    state.drawerExpanded = !state.drawerExpanded
    document.getElementById('drawer').classList.toggle('expanded', state.drawerExpanded)
    document.getElementById('drawerArrow').textContent = state.drawerExpanded ? '↓' : '↑'
  }

  // ── Map interactions ──────────────────────────
  function onMarkerClick(salon) {
    state.activeId = salon.id
    MapModule.renderSalons(state.salons, state.activeId)
    Detail.open(salon, state.lat, state.lng)
  }

  function recenter() {
    if (state.lat) MapModule.recenter(state.lat, state.lng)
  }

  function closeDetail() {
    Detail.close()
    state.activeId = null
  }

  // ── Rendering ─────────────────────────────────
  function renderAll() {
    MapModule.setUserPosition(state.lat, state.lng)
    MapModule.renderSalons(state.salons, state.activeId)
    renderList(state.salons, 'drawerList',   true)
    renderList(state.salons, 'listContainer', false)
    updateDrawerCount()
  }

  function renderList(salons, containerId, compact) {
    const el = document.getElementById(containerId)
    if (!el) return

    if (!salons.length) {
      el.innerHTML = `<div class="empty-state">
        <div class="empty-icon">✂️</div>
        <div class="empty-text">No salons found nearby.<br>Try a wider distance or different search.</div>
      </div>`
      return
    }

    el.innerHTML = salons.map((s, i) => cardHTML(s, compact, i)).join('')

    // Bind fav buttons
    el.querySelectorAll('.fav-btn').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation()
        const id = btn.dataset.id
        const salon = state.salons.find(s => s.id === id)
        if (!salon) return
        const isNowFav = Favorites.toggle(salon)
        document.querySelectorAll(`.fav-btn[data-id="${id}"]`).forEach(b => {
          b.textContent = isNowFav ? '♥' : '♡'
          b.classList.toggle('active', isNowFav)
        })
        if (state.tab === 'favs') renderFavs()
      })
    })

    // Bind card clicks
    el.querySelectorAll('.salon-card').forEach(card => {
      card.addEventListener('click', () => {
        const id = card.dataset.id
        const salon = state.salons.find(s => s.id === id)
        if (!salon) return
        state.activeId = id
        MapModule.renderSalons(state.salons, state.activeId)
        MapModule.flyTo(salon.lat, salon.lng)
        Detail.open(salon, state.lat, state.lng)
      })
    })
  }

  function cardHTML(s, compact, i) {
    const isFav = Favorites.has(s.id)
    const dist  = parseFloat(s.distKm)
    const distStr = !dist ? '' : dist < 1 ? `${Math.round(dist*1000)}m` : `${dist} km`
    return `
      <div class="salon-card" data-id="${s.id}" style="animation-delay:${i * 0.04}s">
        <div class="salon-icon${compact ? ' compact' : ''}">${s.emoji}</div>
        <div class="salon-info">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:6px">
            <div class="salon-name${compact ? ' compact' : ''} truncate">${escHtml(s.name)}</div>
            <button class="fav-btn${isFav ? ' active' : ''}" data-id="${s.id}">${isFav ? '♥' : '♡'}</button>
          </div>
          <div class="salon-meta">
            <span class="badge">${s.typeLabel}</span>
            ${distStr ? `<span class="badge dist">📍 ${distStr}</span>` : ''}
            ${s.hoursRaw ? `<span class="badge" style="font-size:10px">🕐 Hours listed</span>` : ''}
          </div>
          ${!compact && s.vicinity ? `<div class="salon-addr truncate">${escHtml(s.vicinity)}</div>` : ''}
        </div>
      </div>`
  }

  function renderFavs() {
    const container = document.getElementById('favsContainer')
    const favs = Favorites.getAll()
    if (!favs.length) {
      container.innerHTML = `
        <div class="favs-header">
          <div class="favs-title">♥ Saved Salons</div>
          <div class="favs-sub">0 saved</div>
        </div>
        <div class="empty-state" style="height:200px">
          <div class="empty-icon">🔍</div>
          <div class="empty-text">No saved salons yet.<br>Tap ♡ on any salon to save it here.</div>
        </div>`
      return
    }

    container.innerHTML = `
      <div class="favs-header">
        <div class="favs-title">♥ Saved Salons</div>
        <div class="favs-sub">${favs.length} saved</div>
      </div>
      ${favs.map((s, i) => `
        <div class="salon-card" data-id="${s.id}" style="animation-delay:${i*0.05}s">
          <div class="salon-icon" style="background:linear-gradient(135deg,rgba(232,124,158,.12),rgba(232,124,158,.06));border-color:rgba(232,124,158,.2)">${s.emoji}</div>
          <div class="salon-info">
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:6px">
              <div class="salon-name truncate">${escHtml(s.name)}</div>
              <button class="fav-btn active" data-id="${s.id}">♥</button>
            </div>
            <div class="salon-meta">
              <span class="badge">${s.typeLabel}</span>
            </div>
            ${s.vicinity ? `<div class="salon-addr truncate">${escHtml(s.vicinity)}</div>` : ''}
          </div>
        </div>`).join('')}
      <div style="height:80px"></div>
    `

    container.querySelectorAll('.fav-btn').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation()
        const id  = btn.dataset.id
        const fav = favs.find(f => f.id === id)
        if (fav) { Favorites.toggle(fav); renderFavs() }
      })
    })

    container.querySelectorAll('.salon-card').forEach(card => {
      card.addEventListener('click', () => {
        const id  = card.dataset.id
        const fav = favs.find(f => f.id === id)
        if (fav) Detail.open(fav, state.lat, state.lng)
      })
    })
  }

  function updateDrawerCount() {
    document.getElementById('drawerCount').textContent =
      state.loading ? 'Searching…' : `${state.salons.length} salons found`
  }

  function setLoading(on) {
    state.loading = on
    const btn = document.getElementById('searchBtn')
    btn.innerHTML = on
      ? '<span style="width:14px;height:14px;border:2px solid rgba(0,0,0,.25);border-top-color:#0a0808;border-radius:50%;animation:spin .6s linear infinite;display:inline-block"></span>'
      : 'Go'
    btn.disabled = on

    if (on) {
      document.getElementById('drawerList').innerHTML    = skeletons(4)
      document.getElementById('listContainer').innerHTML = skeletons(6)
    }
    updateDrawerCount()
  }

  function setError(msg) {
    const html = `<div class="empty-state"><div class="empty-icon">⚠️</div><div class="empty-text">${msg}</div></div>`
    document.getElementById('drawerList').innerHTML    = html
    document.getElementById('listContainer').innerHTML = html
    document.getElementById('drawerCount').textContent = 'Error'
  }

  function skeletons(n) {
    return Array.from({ length: n }, () => `
      <div class="skel-card">
        <div class="skeleton skel-icon"></div>
        <div class="skel-lines">
          <div class="skeleton" style="height:13px;width:70%"></div>
          <div class="skeleton" style="height:10px;width:45%"></div>
          <div class="skeleton" style="height:10px;width:60%"></div>
        </div>
      </div>`).join('')
  }

  function escHtml(s) {
    if (!s) return ''
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
  }

  function esc(s) { return String(s || '').replace(/'/g,"\\'") }

  // ── Public API ────────────────────────────────
  return {
    boot, retryLocation, doSearch, clearSearch, quickSearch,
    toggleFilter, setDistance, setTab, toggleDrawer, recenter, closeDetail,
    _pickSuggestion,
  }
})()

// Start
window.addEventListener('DOMContentLoaded', App.boot)
