# Meridian SWP

A modern React + TypeScript Systematic Withdrawal Plan (SWP) calculator with inflation indexing, real purchasing power projections, interactive charts, CSV export, and local scenario bookmarking.

## Live Hosting on GitHub Pages

This repository includes a preconfigured GitHub Actions workflow (`.github/workflows/deploy.yml`) and relative asset configuration (`base: './'` in `vite.config.ts`) for GitHub Pages.

1. Push/sync this project to your GitHub repository.
2. Open your repository on GitHub and go to **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. Wait ~1 minute for the **Deploy to GitHub Pages** workflow in the **Actions** tab to finish, then open the live URL shown in **Settings → Pages**.

## Local Development

```bash
npm install
npm run dev
```
