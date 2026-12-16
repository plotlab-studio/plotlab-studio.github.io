# PlotLab

A responsive scientific graph plotting studio built with React, TypeScript, Vite and Recharts.

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Deploy to GitHub Pages

1. Create a GitHub repository named exactly `YOUR_GITHUB_USERNAME.github.io`.
2. Upload/push all files in this project to the repository's `main` branch.
3. In GitHub, open **Settings → Pages**.
4. Under **Build and deployment → Source**, select **GitHub Actions**.
5. The included workflow builds and deploys the website automatically on every push to `main`.
6. Your site will be available at `https://YOUR_GITHUB_USERNAME.github.io/`.

For the exact address `https://plotlab.github.io/`, the GitHub account username must be `plotlab`.

## Notes

- The app runs entirely in the browser; no backend or database is required.
- PNG export and native share are implemented in the app.
- Native file sharing depends on browser/device support. If unavailable, the app shares the site URL when possible.
- For GitHub Pages project repositories (rather than the username site repository), update `base` in `vite.config.ts` to `"/REPOSITORY_NAME/"`.
