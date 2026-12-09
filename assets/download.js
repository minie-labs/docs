/*
The Download buttons (class "download"): the right file of Mini's newest release, from GitHub.

Without this script (or if GitHub can't be reached) a button is a plain link to the releases page. With
it, a click asks which file fits: on a Mac, Apple Silicon or Intel (a page can't reliably tell which), on
Windows the installer, on Linux the .deb or the .rpm; then how to install it. Elsewhere, the releases page.
The newest release is the newest full one, or the newest candidate while there's none yet.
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

  // the dialog, made once
  let dialog = null
  function show (title, text, choices, steps) {
    if (!dialog) {
      dialog = document.createElement('dialog')
      dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close() })
      document.body.appendChild(dialog)
    }
    dialog.textContent = ''
    const h = document.createElement('h3')
    h.textContent = title
    const p = document.createElement('p')
    p.textContent = text
    dialog.append(h, p)

    const list = document.createElement('div')
    list.className = 'choices'
    choices.forEach(function (c) {
      const a = document.createElement('a')
      a.className = 'choice'
      a.href = c.href
      const name = document.createElement('span')
      name.textContent = c.label
      const detail = document.createElement('span')
      detail.textContent = c.detail || ''
      a.append(name, detail)
      list.appendChild(a)
    })
    dialog.appendChild(list)

    if (steps && steps.length) {
      const ol = document.createElement('ol')
      ol.className = 'steps'
      steps.forEach(s => {
        const li = document.createElement('li')
        li.textContent = s
        ol.appendChild(li)
      })
      dialog.appendChild(ol)
    }

    const end = document.createElement('div')
    end.className = 'end'
    const all = document.createElement('a')
    all.className = 'button quiet'
    all.href = releasesPage
    all.textContent = 'All downloads'
    end.appendChild(all)
    dialog.appendChild(end)

    dialog.showModal()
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
    const version = release.tag_name.replace(/^v/, '')
    if (where === 'mac') {
      show('Download Mini ' + version, 'Choose the one for your Mac. Not sure? Apple menu › About This Mac: a chip named M1 or later is Apple Silicon.', [
        choice(release, 'Apple Silicon', /mac-arm64\.dmg$/),
        choice(release, 'Intel', /mac-x86\.dmg$/)
      ].filter(Boolean), [
        'Open the disk image and drag Mini onto Applications.',
        'The first time, right-click Mini and choose Open.',
        'After that, Mini updates itself.'
      ])
    } else if (where === 'windows') {
      show('Download Mini ' + version, 'The installer for Windows.', [
        choice(release, 'Windows', /^mini-[\d.]+(-[\w.]+)?-setup\.exe$/),
        choice(release, 'Windows on Arm', /arm64-setup\.exe$/)
      ].filter(Boolean), [
        'Run the installer, then open Mini from the Start menu.'
      ])
    } else {
      show('Download Mini ' + version, 'Choose the package for your Linux.', [
        choice(release, 'Debian, Ubuntu (.deb)', /amd64\.deb$/),
        choice(release, 'Debian, Ubuntu on Arm (.deb)', /arm64\.deb$/),
        choice(release, 'Fedora, Red Hat (.rpm)', /\.rpm$/)
      ].filter(Boolean), [
        'Install it with your package manager: sudo apt install ./mini-….deb, or sudo dnf install ./mini-….rpm'
      ])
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
