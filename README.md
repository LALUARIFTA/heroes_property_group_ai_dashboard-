# Heroes Property Group — AI Dashboard

Dibuat oleh [Lalu Arif Trasna Ashari](https://github.com/LALUARIFTA) · [Portofolio](https://porto.laluarif.site/)

A responsive frontend template for property management teams. Explore the daily briefing, approval queue, leasing pipeline, maintenance work orders, portfolio, owners, and agent policies without signing in.

[**Open the live demo**](https://laluarifta.github.io/heroes_property_group_ai_dashboard-/)

## Preview

![Heroes dashboard preview showing the overnight briefing, approval queue, schedule, and portfolio occupancy](docs/images/dashboard-preview.png)

This is a frontend demo with sample data. Changes stay in your browser; approving an item does not contact an owner, dispatch a vendor, or run an AI agent. Use **Settings → Reset Data Default** to restore the sample workspace.

## Run locally

Requires Node.js 22.12+ and npm. If you want to start a new project, choose **Use this template** on GitHub, then clone your new repository.

```sh
npm ci
npm run dev
```

Open the URL Vite prints. To build and preview the production version:

```sh
npm run build
npm run preview
```

## Project structure

```text
index.html                   Dashboard shell and controls
src/
├── dashboard.js              Dashboard views and interactions
├── data/demo.js               Sample records and default settings
├── styles/dashboard.css      Dashboard styles and motion preferences
└── ui/icons.js                Icon set used by the dashboard
docs/images/                  README preview image
.github/workflows/pages.yml   GitHub Pages deployment
```

Edit `src/data/demo.js` to change the sample records or workspace name. Change the dashboard styles in `src/styles/dashboard.css` and Tailwind theme in `tailwind.config.js`. The demo uses Unsplash for sample photos and renders initials when a photo cannot load.

## Deploy your copy

In your GitHub repository, open **Settings → Pages** and choose **GitHub Actions** as the source. Push to `main` or run **Deploy GitHub Pages** from the Actions tab. The same `dist/` folder can be uploaded to another static host; no environment variables or backend are required. Update the demo link above to point to your deployment.
