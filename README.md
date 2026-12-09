# Mini's website

The site for [Mini](https://github.com/minie-labs/mini), served by GitHub Pages at
**https://minibrowser.app** (GitHub Pages, from the `CNAME` file; also at minie-labs.github.io/docs, which redirects there). Plain HTML, CSS and a little JavaScript: no build step.

- `index.html`: the home page.
- `releases/`: release notes, read from GitHub's releases for minie-labs/mini as the page opens (`?n=` for how many).
- `assets/site.css`: the look, in Mini's own neutrals (from `mini/css/base.css`), light and dark with the system.
- `assets/download.js`: the Download buttons. They offer the right file of the newest release (newest full one, else
  the newest candidate) for the Mac, Windows or Linux it's opened on, so they never need updating for a new version.
- `assets/`: Mini's icon and screenshots, made smaller from `mini/icons` and `mini/screenshots`.

## Trying it

```bash
python3 -m http.server 8000   # then open http://localhost:8000
```

## Publishing

Push to `main` of `minie-labs/docs`, then once: **Settings › Pages › Build and deployment › Deploy from a branch**,
branch `main`, folder `/ (root)`. `.nojekyll` serves the files as they are.

The 404 page links with `/docs/` paths, as the site lives under that path. Served from somewhere else (a custom
domain, or a repository named `minie-labs.github.io`), change those to `/`.
