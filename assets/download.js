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

  let releasePromise = null
  function newestRelease () {
    if (!releasePromise) {
      releasePromise = fetch('https://api.github.com/repos/' + repo + '/releases?per_page=20')
        .then(r => (r.ok ? r.json() : []))
        .then(list => list.filter(r => !r.draft))
        .then(list => list.find(r => !r.prerelease) || list[0] || null)
        .catch(() => null)
    }
    return releasePromise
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
  function show (title, text, choices, note) {
    if (!dialog) {
      dialog = document.createElement('dialog')
      dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close() })
      document.body.appendChild(dialog)
    }
    dialog.textContent = ''

    const close = document.createElement('button')
    close.className = 'close'
    close.type = 'button'
    close.setAttribute('aria-label', 'Close')
    close.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>'
    close.addEventListener('click', () => dialog.close())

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

    dialog.showModal()
    close.blur()
  }

  function choice (release, label, test) {
    const a = asset(release, test)
    return a ? { label: label, detail: size(a.size), href: a.browser_download_url } : null
  }

  async function download (e) {
    const where = platform()
    if (!where) return // the releases page, as linked
    e.preventDefault()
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
