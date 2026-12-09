/*
The guide (guide/): the contents beside the text mark the section being read, find a section by what's in
it, and copy what's in a code block. Without this script the guide is a page of links, and all of it works.
*/
;(function () {
  const toc = document.querySelector('.toc')
  const box = document.querySelector('.toc-box')
  const list = document.querySelector('.toc-list')
  const find = document.querySelector('.toc-find input')
  const none = document.querySelector('.toc-none')
  const narrow = window.matchMedia('(max-width: 960px)')
  const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

  // on a phone the contents start folded, a card under the bar that says where you are
  const current = document.createElement('span')
  current.className = 'current'
  box.querySelector('summary').appendChild(current)
  function fold () {
    box.open = !narrow.matches
  }
  fold()
  narrow.addEventListener('change', fold)

  const links = Array.from(list.querySelectorAll('a'))
  const byId = new Map(links.map(a => [a.hash.slice(1), a]))
  // each section's own headings, after its link
  const subsOf = new Map()
  let owner = null
  links.forEach(function (a) {
    if (a.classList.contains('sub')) {
      subsOf.get(owner).push(a)
    } else {
      owner = a
      subsOf.set(a, [])
    }
  })

  // the section being read: the last whose heading has gone past the top third of the window
  const sections = Array.from(document.querySelectorAll('.doc section'))
  const heads = Array.from(document.querySelectorAll('.doc section, .doc h3[id]'))
  let on = null
  let onSub = null
  function mark () {
    const line = window.innerHeight * 0.3
    let section = sections[0]
    let sub = null
    for (const el of heads) {
      if (el.getBoundingClientRect().top > line) break
      if (el.tagName === 'SECTION') {
        section = el
        sub = null
      } else {
        sub = el
      }
    }
    const a = byId.get(section.id)
    const s = sub && sub.closest('section') === section ? byId.get(sub.id) : null
    if (a === on && s === onSub) return
    if (on) {
      on.classList.remove('on')
      subsOf.get(on).forEach(x => x.classList.remove('shown', 'on'))
    }
    on = a
    onSub = s
    on.classList.add('on')
    subsOf.get(on).forEach(x => x.classList.add('shown'))
    if (onSub) {
      onSub.classList.add('on')
      on.classList.remove('on')
    }
    current.textContent = on.textContent
    // kept in sight in the contents, without moving the page
    if (!narrow.matches) {
      const el = onSub || on
      const top = el.offsetTop
      if (top < toc.scrollTop + 48 || top > toc.scrollTop + toc.clientHeight - 48) {
        toc.scrollTo({ top: top - toc.clientHeight / 3, behavior: still() ? 'auto' : 'smooth' })
      }
    }
  }
  let queued = false
  window.addEventListener('scroll', function () {
    if (queued) return
    queued = true
    requestAnimationFrame(function () {
      queued = false
      mark()
    })
  }, { passive: true })
  window.addEventListener('resize', mark)
  mark()

  // a section reached by its link: marked for a moment; on a phone, the contents fold away
  function arrived () {
    const id = decodeURIComponent(location.hash.slice(1))
    const el = id && document.getElementById(id)
    if (!el || still()) return
    el.classList.remove('arrived')
    void el.offsetWidth
    el.classList.add('arrived')
    el.addEventListener('animationend', () => el.classList.remove('arrived'), { once: true })
  }
  window.addEventListener('hashchange', arrived)
  list.addEventListener('click', function (e) {
    if (e.target.closest('a') && narrow.matches) box.open = false
  })

  // finding: a section stays in the contents if its title, its headings or its words have what's typed
  const words = new Map(sections.map(s => [s.id, s.textContent.toLowerCase()]))
  function filter () {
    const q = find.value.trim().toLowerCase()
    list.classList.toggle('finding', !!q)
    let any = false
    list.querySelectorAll('.toc-group').forEach(function (group) {
      let shown = 0
      group.querySelectorAll('a').forEach(function (a) {
        const id = a.hash.slice(1)
        let hit
        if (!q) {
          hit = true
        } else if (a.classList.contains('sub')) {
          hit = a.textContent.toLowerCase().includes(q)
        } else {
          hit = words.get(id).includes(q)
        }
        a.hidden = !hit
        if (hit) shown++
      })
      group.hidden = !shown
      if (shown) any = true
    })
    // a section shown keeps its headings only where they matched; its own link stays
    none.hidden = any
  }
  find.addEventListener('input', filter)
  find.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      const first = links.find(a => !a.hidden && !a.closest('[hidden]'))
      if (first) {
        e.preventDefault()
        location.hash = first.hash
        find.blur()
        if (narrow.matches) box.open = false
      }
    } else if (e.key === 'Escape') {
      find.value = ''
      filter()
      find.blur()
    }
  })
  // / (or ⌘F's quieter cousin) to find, as in Mini's Settings
  document.addEventListener('keydown', function (e) {
    if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return
    const t = e.target
    if (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return
    e.preventDefault()
    if (narrow.matches) box.open = true
    find.focus()
    find.select()
  })

  // copy, on every code block
  const copyIcon = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="2"/><path d="M10.5 3.5v-.5a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 3v5A1.5 1.5 0 0 0 4 9.5h.5"/></svg>'
  const doneIcon = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7"/></svg>'
  document.querySelectorAll('.code').forEach(function (block) {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'copy'
    button.innerHTML = copyIcon + 'Copy'
    let timer = null
    button.addEventListener('click', function () {
      navigator.clipboard.writeText(block.querySelector('code').textContent).then(function () {
        button.innerHTML = doneIcon + 'Copied'
        button.classList.add('done')
        clearTimeout(timer)
        timer = setTimeout(function () {
          button.innerHTML = copyIcon + 'Copy'
          button.classList.remove('done')
        }, 1600)
      })
    })
    block.appendChild(button)
  })
})()
