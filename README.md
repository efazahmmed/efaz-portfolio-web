# Efaz Ahmmed Asfi — Editorial Portfolio

An interactive, zero-build personal portfolio and CV web application for **Efaz Ahmmed Asfi** (Software Engineering Student, Full-Stack Developer, Student Leader, and Applied AI & Sustainability Researcher). Its dark editorial design pairs a fine grid, sea-glass teal and warm sand accents, expressive serif italics, and restrained motion.

## Features

- **Editorial Visual Design (`css/styles.css`)**:
  - Image-led hero, asymmetrical sea-glass portrait frame, clean project grids, responsive sections, scroll reveals, and print-ready CV formatting (`@media print`).
- **Animated Particle Background (`js/particles.js`)**:
  - Lightweight 2D canvas particles drift behind the page without a 3D scene, network globe, or external rendering dependency.
  - Particle density, drift, and motion can be tuned in the particle controls; reduced-motion preferences and hidden tabs are respected.
- **Interactive CV & Project Explorer**:
  - **Filterable Projects & Research** with an Architecture Detail Modal (`Softengen.com`, `RoutineScraperDIU.com`, `Fishers Safety Network — MARISAFE`, `AI & ML for Climate Change & Sustainability`, `Academic Portfolio — Prof. Dr. Md. Sazedul Hoque`, `Routine Scraper — Python Automation Utility`, and `Personal Developer & Design Portfolio`).
  - **Interactive Skills Constellation** allowing visitors to select any skill and cross-filter matching projects.
  - **Experience, Leadership & Education Timeline** with category filters and a scroll-animated spine.
  - **Command Palette (`Ctrl+K` or `/`)** for quick navigation, project inspection, particle bursts, and clipboard actions.
  - **Print / Save PDF CV** button backed by a dedicated `@media print` stylesheet.

## Project Structure

```text
E:\efaz portfolio web\
├── index.html          # Semantic page layout, modals, command palette, and particle controls
├── assets/
│   ├── ea-monogram-logo.png
│   ├── favicon.png
│   └── profile-portrait.png
├── css/
│   └── styles.css      # Editorial theme, responsive layouts, animation & print CSS
├── js/
│   ├── data.js         # Structured CV data, theme metadata, projects, skills, and timeline
│   ├── theme.js        # Early, standalone light/dark theme initialization and toggle
│   ├── particles.js    # Lightweight, responsive 2D particle background
│   └── main.js         # UI filters, modals, command palette, copy actions, and particle controls
└── README.md
```

## How to Open & Preview

Because all scripts use standard non-module loading, you can preview the site either way:

- **Direct Browser Open:** Double-click `E:\efaz portfolio web\index.html` to open it in Chrome, Edge, or Firefox.
- **Local Static Server (optional):**
  ```powershell
  cd "E:\efaz portfolio web"
  python -m http.server 8080
  ```
  Then open `http://localhost:8080`.

## Customizing Content

Update your personal details, project URLs, new publications, skills, or timeline entries in `js/data.js`.
