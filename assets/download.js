/*
The Download buttons (class "download"): the right file of Mini's newest release, from GitHub.

Without this script (or if GitHub can't be reached) a button is a plain link to the releases page. With
it, a click opens a small card: a row of buttons, one per file that fits (on a Mac, Apple Silicon or
Intel, since a page can't reliably tell which; on Windows the installer; on Linux the .deb or the .rpm),
a line on installing, and a link to every download. Elsewhere, the releases page. The newest release is
the newest full one, or the newest candidate while there's none yet.
*/
;(function () {
  const repo = 'minie-labs/mini'
  const releasesPage = 'https://github.com/' + repo + '/releases'

  function platform () {
    const ua = navigator.userAgent
    const p = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || ''
    if (/Mac/i.test(p) && !/iPhone|iPad/.test(ua) && navigator.maxTouchPoints < 2) return 'mac'
    if (/Win/i.test(p) || /Windows/i.test(ua)) return 'windows'
    if (/Linux/i.test(p) && !/Android/i.test(ua)) return 'linux'
    return null
  }

  /*
  Mini's published releases, newest first, asked of GitHub once a page (the release notes use this too,
  assets/releases.js: one request, not two, of the 60 an hour GitHub gives each visitor). Sorted here by when
  each was published: GitHub lists them by when each was made, and a release made before the one before it
  (rc.10 under rc.9) left the site naming the older one. null if GitHub can't be reached.
  */
  let listPromise = null
  window.miniReleases = function () {
    if (!listPromise) {
      listPromise = fetch('https://api.github.com/repos/' + repo + '/releases?per_page=50')
        .then(r => {
          if (!r.ok) throw new Error(r.status)
          return r.json()
        })
        .then(list => list
          .filter(r => !r.draft && r.published_at)
          .sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at)))
        .catch(() => null)
    }
    return listPromise
  }
  function newestRelease () {
    return window.miniReleases().then(list => (list ? list.find(r => !r.prerelease) || list[0] || null : null))
  }

  function asset (release, test) {
    return (release.assets || []).find(a => test.test(a.name))
  }

  function size (bytes) {
    return Math.round(bytes / 1048576) + ' MB'
  }

  // the card, made once: a close button, a title, a line, a row of buttons (the likeliest one filled),
  // how to install and a link to everything
  let dialog = null
  const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let anchor = null // the button the card opens from

  // the card just above the button (below it, when there's no room above), kept inside the window
  function place () {
    if (!dialog || !dialog.open || !anchor) return
    const b = anchor.getBoundingClientRect()
    const w = dialog.offsetWidth
    const h = dialog.offsetHeight
    const gap = 12
    const left = Math.min(Math.max(16, b.left + b.width / 2 - w / 2), window.innerWidth - w - 16)
    const above = b.top - gap - h >= 16
    const top = above ? b.top - gap - h : Math.min(b.bottom + gap, window.innerHeight - h - 16)
    dialog.style.left = left + 'px'
    dialog.style.top = Math.max(16, top) + 'px'
    // it grows out of the button: from the middle of the edge facing it
    dialog.style.transformOrigin = (b.left + b.width / 2 - left) + 'px ' + (above ? '100%' : '0%')
  }

  function openCard () {
    dialog.showModal()
    place()
    if (still()) return
    dialog.animate([{ opacity: 0, transform: 'scale(0.4)' }, { opacity: 1, transform: 'scale(1)' }],
      { duration: 280, easing: 'cubic-bezier(0.2, 0.9, 0.25, 1.08)' })
    dialog.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out', pseudoElement: '::backdrop' })
  }

  let closing = false
  function closeCard () {
    if (!dialog.open || closing) return
    if (still()) {
      dialog.close()
      return
    }
    closing = true
    dialog.animate([{ opacity: 0 }], { duration: 160, easing: 'ease-in', pseudoElement: '::backdrop', fill: 'forwards' })
    dialog.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(0.6)' }],
      { duration: 160, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' })
      .finished.then(function () {
        dialog.close()
        dialog.getAnimations({ subtree: false }).forEach(a => a.cancel())
        closing = false
      })
  }

  function show (title, text, choices, note) {
    if (!dialog) {
      dialog = document.createElement('dialog')
      dialog.addEventListener('click', e => { if (e.target === dialog) closeCard() })
      // Escape closes it the same way
      dialog.addEventListener('cancel', e => { e.preventDefault(); closeCard() })
      window.addEventListener('resize', place)
      document.body.appendChild(dialog)
    }
    dialog.textContent = ''

    const close = document.createElement('button')
    close.className = 'close'
    close.type = 'button'
    close.setAttribute('aria-label', 'Close')
    close.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>'
    close.addEventListener('click', closeCard)

    const h = document.createElement('h3')
    h.textContent = title
    const p = document.createElement('p')
    p.textContent = text
    dialog.append(close, h, p)

    const row = document.createElement('div')
    row.className = 'choices'
    choices.forEach(function (c, i) {
      const a = document.createElement('a')
      a.className = 'button small' + (i === 0 ? '' : ' quiet')
      a.href = c.href
      a.textContent = c.label
      if (c.detail) {
        const s = document.createElement('span')
        s.className = 'size'
        s.textContent = c.detail
        a.appendChild(s)
      }
      row.appendChild(a)
    })
    dialog.appendChild(row)

    const foot = document.createElement('p')
    foot.className = 'note'
    if (note) foot.append(note + ' ')
    const all = document.createElement('a')
    all.href = releasesPage
    all.textContent = 'All downloads'
    foot.appendChild(all)
    dialog.appendChild(foot)

    openCard()
    close.blur()
  }

  function choice (release, label, test) {
    const a = asset(release, test)
    return a ? { label: label, detail: size(a.size), href: a.browser_download_url } : null
  }

  // back up to the top of the page, smoothly, and on once it's there (or straight away, for anyone who
  // has asked for less motion)
  function toTop () {
    if (window.scrollY < 4) return Promise.resolve()
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    return new Promise(function (resolve) {
      let done = false
      const finish = () => { if (!done) { done = true; resolve() } }
      if (smooth && 'onscrollend' in window) window.addEventListener('scrollend', finish, { once: true })
      window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' })
      setTimeout(finish, smooth ? 1200 : 0)
    })
  }

  async function download (e) {
    const where = platform()
    if (!where) return // the releases page, as linked
    e.preventDefault()
    // the button at the foot of the page: up to the top first, and the card opens from the one there
    anchor = e.currentTarget
    if (anchor.closest('.closing')) {
      await toTop()
      anchor = document.querySelector('.hero a.download') || anchor
    }
    const release = await newestRelease()
    if (!release) {
      location.href = releasesPage
      return
    }
    const title = 'Download Mini ' + release.tag_name.replace(/^v/, '')
    if (where === 'mac') {
      show(title, 'A chip named M1 or later is Apple Silicon (Apple menu › About This Mac).', [
        choice(release, 'Apple Silicon', /mac-arm64\.dmg$/),
        choice(release, 'Intel', /mac-x86\.dmg$/)
      ].filter(Boolean), 'Drag Mini onto Applications; the first time, right-click it and choose Open.')
    } else if (where === 'windows') {
      show(title, 'The installer for your PC.', [
        choice(release, 'Windows', /^mini-[\d.]+(-[\w.]+)?-setup\.exe$/),
        choice(release, 'Windows on Arm', /arm64-setup\.exe$/)
      ].filter(Boolean), 'Run it, then open Mini from the Start menu.')
    } else {
      show(title, 'Debian and Ubuntu take the .deb; Fedora and Red Hat the .rpm.', [
        choice(release, '.deb', /amd64\.deb$/),
        choice(release, '.deb (Arm)', /arm64\.deb$/),
        choice(release, '.rpm', /\.rpm$/)
      ].filter(Boolean), 'Install it with apt or dnf.')
    }
  }

  document.querySelectorAll('a.download').forEach(function (button) {
    button.addEventListener('click', download)
  })

  // the version, beside the buttons that say it
  const label = document.querySelectorAll('[data-version]')
  if (label.length) {
    newestRelease().then(function (release) {
      if (!release) return
      const v = release.tag_name.replace(/^v/, '')
      label.forEach(el => { el.textContent = 'Version ' + v + (release.prerelease ? ' (release candidate)' : '') + ' · Mac, Windows, Linux' })
    })
  }
})()
