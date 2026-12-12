/*
Release notes (releases/): Mini's releases from GitHub, newest first (by when each was published), each with
its notes. ?n= says how many (10 unless given, at most 50). The notes are Markdown; they're shown through a small converter that escapes
everything first and only then adds headings, lists, emphasis, code and links (http and https only), so
nothing in a release's text can put markup or script in the page.
*/
;(function () {
  const box = document.getElementById('releases')
  const count = Math.min(Math.max(parseInt(new URLSearchParams(location.search).get('n'), 10) || 10, 1), 50)

  function escape (text) {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  }

  // one line's emphasis, code and links; the text already escaped
  function inline (text) {
    // code and links set aside first, so nothing inside them is taken for emphasis
    const kept = []
    const keep = html => '\u0000' + (kept.push(html) - 1) + '\u0000'
    text = text
      .replace(/`([^`]+)`/g, (m, c) => keep('<code>' + c + '</code>'))
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (m, label, url) => keep('<a href="' + url + '">' + label + '</a>'))
      .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, (m, before, url) => before + keep('<a href="' + url + '">' + url + '</a>'))
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*\w])[*_]([^*_]+)[*_](?=[^*\w]|$)/g, '$1<em>$2</em>')
    return text.replace(/\u0000(\d+)\u0000/g, (m, i) => kept[i])
  }

  function markdown (source) {
    const lines = escape(source || '').replace(/\r/g, '').split('\n')
    const out = []
    let list = false
    let paragraph = []
    const flush = function () {
      if (paragraph.length) {
        out.push('<p>' + inline(paragraph.join(' ')) + '</p>')
        paragraph = []
      }
    }
    const closeList = function () {
      if (list) {
        out.push('</ul>')
        list = false
      }
    }
    lines.forEach(function (line) {
      const heading = /^(#{1,6})\s+(.*)$/.exec(line)
      const item = /^\s*[-*+]\s+(.*)$/.exec(line)
      if (heading) {
        flush()
        closeList()
        const level = Math.min(heading[1].length + 2, 4)
        out.push('<h' + level + '>' + inline(heading[2]) + '</h' + level + '>')
      } else if (item) {
        flush()
        if (!list) {
          out.push('<ul>')
          list = true
        }
        out.push('<li>' + inline(item[1]) + '</li>')
      } else if (!line.trim()) {
        flush()
        closeList()
      } else {
        if (list && /^\s+/.test(line)) {
          // a list item carried onto the next line
          out[out.length - 1] = out[out.length - 1].replace(/<\/li>$/, ' ' + inline(line.trim()) + '</li>')
          return
        }
        closeList()
        paragraph.push(line.trim())
      }
    })
    flush()
    closeList()
    return out.join('\n')
  }

  function render (releases) {
    box.textContent = ''
    if (!releases.length) {
      box.innerHTML = '<p class="empty">No releases yet.</p>'
      return
    }
    const date = new Intl.DateTimeFormat(navigator.language, { year: 'numeric', month: 'long', day: 'numeric' })
    releases.forEach(function (release, i) {
      const article = document.createElement('article')
      article.className = 'release'

      const header = document.createElement('header')
      const h2 = document.createElement('h2')
      h2.textContent = release.name || release.tag_name
      if (release.prerelease) {
        const tag = document.createElement('span')
        tag.className = 'tag'
        tag.textContent = 'Release candidate'
        h2.appendChild(tag)
      }
      const time = document.createElement('time')
      time.dateTime = release.published_at
      time.textContent = date.format(new Date(release.published_at))
      header.append(h2, time)

      const body = document.createElement('div')
      body.className = 'release-body'
      body.innerHTML = markdown(release.body) || '<p class="empty">No notes for this one.</p>'

      article.append(header, body)

      const files = document.createElement('a')
      files.className = 'button quiet'
      files.href = release.html_url
      files.textContent = i === 0 ? 'Downloads' : 'Files on GitHub'
      article.appendChild(files)

      box.appendChild(article)
    })
  }

  // newest first, by when each was published (assets/download.js, which this page loads first, asks GitHub)
  const releases = window.miniReleases ? window.miniReleases() : Promise.resolve(null)
  releases.then(function (list) {
    if (!list) throw new Error('unreachable')
    render(list.slice(0, count))
  }).catch(function () {
    box.innerHTML = '<p class="empty">Couldn\'t reach GitHub just now. The notes are on <a href="https://github.com/minie-labs/mini/releases">GitHub</a>.</p>'
  })
})()
