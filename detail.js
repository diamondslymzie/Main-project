// ─────────────────────────────────────────────
//  DETAIL SHEET
// ─────────────────────────────────────────────

const Detail = (() => {

  function getDirectionsUrl(salon, userLat, userLng) {
    const dest = `${salon.lat},${salon.lng}`
    const isIOS = /ipad|iphone|ipod/i.test(navigator.userAgent)
    if (isIOS) return `https://maps.apple.com/?daddr=${dest}&dirflg=d`
    const origin = (userLat && userLng) ? `${userLat},${userLng}` : ''
    return `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${dest}`
  }

  function osmUrl(salon) {
    return `https://www.openstreetmap.org/${salon.osmType || 'node'}/${salon.osmId}`
  }

  function distLabel(km) {
    const n = parseFloat(km)
    if (!n) return ''
    return n < 1 ? `${Math.round(n * 1000)}m away` : `${n} km away`
  }

  function open(salon, userLat, userLng) {
    const backdrop = document.getElementById('detailBackdrop')
    const sheet    = document.getElementById('detailSheet')
    const content  = document.getElementById('detailContent')

    const isFav = Favorites.has(salon.id)
    const dirUrl = getDirectionsUrl(salon, userLat, userLng)

    content.innerHTML = `
      <!-- Hero -->
      <div class="detail-hero">
        <span>${salon.emoji || '✂️'}</span>
        <div class="detail-hero-btns">
          <button class="hero-btn" id="detailFavBtn" title="Save" onclick="Detail._toggleFav(this)">
            ${isFav ? '<span style="color:var(--pink)">♥</span>' : '♡'}
          </button>
          <button class="hero-btn" title="Close" onclick="Detail.close()">✕</button>
        </div>
      </div>

      <!-- Body -->
      <div class="detail-body">
        <h2 class="detail-name">${escHtml(salon.name)}</h2>

        <div class="detail-badges">
          <span class="badge">${salon.typeLabel}</span>
          ${salon.hoursRaw ? '<span class="badge open">● Hours listed</span>' : ''}
          ${salon.distKm   ? `<span class="badge dist">📍 ${distLabel(salon.distKm)}</span>` : ''}
        </div>

        <div class="detail-actions">
          <a href="${dirUrl}" target="_blank" rel="noopener noreferrer" class="btn-primary">
            🗺️ Get Directions
          </a>
          ${salon.phone   ? `<a href="tel:${escHtml(salon.phone)}" class="btn-ghost">📞 Call</a>` : ''}
          ${salon.website ? `<a href="${escHtml(salon.website)}" target="_blank" rel="noopener noreferrer" class="btn-ghost">🌐 Website</a>` : ''}
        </div>

        <div class="detail-divider"></div>

        ${salon.vicinity ? `
          <div class="info-row">
            <span class="info-icon">📍</span>
            <div class="info-content">
              <div class="info-label">Address</div>
              <div class="info-value">${escHtml(salon.vicinity)}</div>
            </div>
          </div>` : ''}

        ${salon.phone ? `
          <div class="info-row">
            <span class="info-icon">📞</span>
            <div class="info-content">
              <div class="info-label">Phone</div>
              <div class="info-value"><a href="tel:${escHtml(salon.phone)}">${escHtml(salon.phone)}</a></div>
            </div>
          </div>` : ''}

        ${salon.website ? `
          <div class="info-row">
            <span class="info-icon">🌐</span>
            <div class="info-content">
              <div class="info-label">Website</div>
              <div class="info-value">
                <a href="${escHtml(salon.website)}" target="_blank" rel="noopener noreferrer">
                  ${escHtml(salon.website.replace(/^https?:\/\//,'').replace(/\/$/,''))}
                </a>
              </div>
            </div>
          </div>` : ''}

        ${salon.hoursParsed ? `
          <div class="info-row">
            <span class="info-icon">🕐</span>
            <div class="info-content">
              <div class="info-label">Opening Hours</div>
              <div class="hours-box">
                ${salon.hoursParsed.map(l => `<div class="hours-line">${escHtml(l)}</div>`).join('')}
              </div>
            </div>
          </div>` : ''}

        <a href="${osmUrl(salon)}" target="_blank" rel="noopener noreferrer" class="osm-link">
          🗺 View on OpenStreetMap · Suggest an edit
        </a>
      </div>
    `

    // Store salon for fav toggle
    document.getElementById('detailFavBtn')._salon = salon

    backdrop.style.display = 'block'
    sheet.style.display    = 'flex'

    // Drag-to-dismiss on touch
    let startY = 0
    const drag = document.getElementById('sheetDrag')
    drag.addEventListener('touchstart', e => { startY = e.touches[0].clientY }, { passive:true })
    drag.addEventListener('touchend',   e => {
      if (e.changedTouches[0].clientY - startY > 80) Detail.close()
    }, { passive:true })
  }

  function close() {
    document.getElementById('detailBackdrop').style.display = 'none'
    document.getElementById('detailSheet').style.display    = 'none'
  }

  function _toggleFav(btn) {
    const salon = btn._salon
    if (!salon) return
    Favorites.toggle(salon)
    const isFav = Favorites.has(salon.id)
    btn.innerHTML = isFav ? '<span style="color:var(--pink)">♥</span>' : '♡'
    // Update list cards
    document.querySelectorAll(`.fav-btn[data-id="${salon.id}"]`).forEach(b => {
      b.textContent = isFav ? '♥' : '♡'
      b.classList.toggle('active', isFav)
    })
  }

  function escHtml(str) {
    if (!str) return ''
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
  }

  return { open, close, _toggleFav }
})()
