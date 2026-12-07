# Juan Salcedo – portfolio site

Live at https://jsalcedo.ca (GitHub Pages, repo civflow/civflow.github.io).

A single-page static site (`index.html`, no build step). Works on GitHub Pages, Netlify or Cloudflare Pages for free.

## Before going live
- Replace the striped placeholders: headshot (About) and one photo or drawing per project card.
- Add `resume.pdf` next to `index.html` (the "Download my résumé" button links to it).
- Check the project list in the `projects` array near the bottom of `index.html`.

## Publish on GitHub Pages (free)
1. Create a public repo named `<your-github-username>.github.io`.
2. Upload `index.html` (and `resume.pdf`, images) to the repo root.
3. Settings → Pages → Source: "Deploy from a branch", branch `main`, folder `/`.
4. The site appears at `https://<your-github-username>.github.io` in a minute or two.

## Custom domain (optional)
Buy a domain at a registrar (e.g. Cloudflare Registrar, Porkbun, Namecheap), then in the repo: Settings → Pages → Custom domain, and add the DNS records GitHub shows you.
