# Mini's website

The site for [Mini](https://github.com/minie-labs/mini), served by GitHub Pages at
**https://minibrowser.app** (GitHub Pages, from the `CNAME` file; also at minie-labs.github.io/website, which redirects there). Plain HTML, CSS and a little JavaScript: no build step.

- `index.html`: the home page.
- `guide/`: the guide, every feature, setting and shortcut. Plain HTML, edited here; `assets/guide.js` marks the
  section being read in the contents, finds a section by its words (press `/`) and copies code blocks.
- `releases/`: release notes, read from GitHub's releases for minie-labs/mini as the page opens (`?n=` for how many).
- `assets/site.css`: the look, in Mini's own neutrals (from `mini/css/base.css`), light and dark with the system.
- `assets/download.js`: the Download buttons. They offer the right file of the newest release (newest full one, else
  the newest candidate) for the Mac, Windows or Linux it's opened on, so they never need updating for a new version.
- `assets/`: Mini's icon and screenshots, made smaller from `mini/icons` and `mini/screenshots`.
- `config/youtube.json`: what Mini's YouTube ad-free playback goes by, read by every Mini within six hours after
  it changes (`mini/main/youtubeConfig.js` says what each value is). When YouTube changes its parameters, change
  them here and push: no new Mini needed. Keep `schema` at 1 and the values' form; one that's wrong is passed over.
  `askAdFree: false` turns the ad-free asking off, if it starts getting videos refused.

## Trying it

```bash
python3 -m http.server 8000   # then open http://localhost:8000
```

## Publishing

Push to `main` of `minie-labs/website`, then once: **Settings › Pages › Build and deployment › Deploy from a branch**,
branch `main`, folder `/ (root)`. `.nojekyll` serves the files as they are.

The 404 page is shown for a missing address at any depth, so its links start from the site's root: `/` on
minibrowser.app, and `/website/` on minie-labs.github.io (it picks which as it opens).
