# Efaz Ahmmed Asfi — Cyber Architect 3D Portfolio

An interactive, zero-build personal portfolio and CV web application in the **Cyber Architect** theme (`#080711` obsidian grid, electric indigo `#8b7dff`, neon magenta `#ff4da6`, and cyber cyan `#00f5d4`) built for **Efaz Ahmmed Asfi** (Software Engineering Student, Full-Stack Developer, Student Leader, and Applied AI & Sustainability Researcher).

## Features

- **Cyber Architect Visual Design (`css/styles.css`)**:
  - Glassmorphic surfaces, subtle cyber gridlines, 3D perspective mouse-tilt cards, custom pointer reticle, and print-ready CV formatting (`@media print`).
- **Interactive 3D WebGL Engine (`js/scene3d.js`)**:
  - Powered by Three.js (`r147` UMD build) featuring nested geodesic polyhedra, torus-knot core, dual orbital rings, undulating wave mesh, drag-to-orbit rotation, mouse parallax, scroll-driven camera depth, expanding energy pulse waves, and raycasted clickable 3D orbital beacons.
  - Real-time **3D Lab** controls for Motion Intensity, Particle Density, Wireframe Core, Auto-Orbit, Pulse Wave, and Camera Reset.
  - Adaptive mobile rendering caps pixel density and frame rate on touch/low-power devices, reduces scene detail, and pauses rendering while the page is hidden.
  - Includes a built-in 2D-canvas 3D-projection fallback so 3D visuals remain functional even offline or in environments without WebGL.
- **Interactive CV & Project Explorer**:
  - **Filterable Projects & Research** with an Architecture Detail Modal (`Softengen.com`, `RoutineScraperDIU.com`, `Fishers Safety Network — MARISAFE`, `AI & ML for Climate Change & Sustainability`, `Academic Portfolio — Prof. Dr. Md. Sazedul Hoque`, `Routine Scraper — Python Automation Utility`, and `Personal Developer & Design Portfolio`).
  - **Interactive Skills Constellation** allowing visitors to select any skill and cross-filter matching projects.
  - **Experience, Leadership & Education Timeline** with category filters and a scroll-animated spine.
  - **Command Palette (`Ctrl+K` or `/`)** for quick navigation, project inspection, 3D pulse action, and clipboard actions.
  - **Print / Save PDF CV** button backed by a dedicated `@media print` stylesheet.

## Project Structure

```text
E:\efaz portfolio web\
├── index.html          # Semantic page layout, modals, command palette, and Cyber 3D Lab drawer
├── css/
│   └── styles.css      # Cyber Architect theme palette, glassmorphism, 3D tilt, responsive & print CSS
├── js/
│   ├── data.js         # Structured CV data, Cyber theme metadata, projects, skills, and timeline
│   ├── theme.js        # Early, standalone light/dark theme initialization and toggle
│   ├── scene3d.js      # Three.js WebGL Cyber 3D world + raycasted beacons + 2D-canvas 3D fallback
│   └── main.js         # UI filters, modals, command palette, copy actions, and 3D Lab bindings
└── README.md
```

## How to Open & Preview

Because all scripts use standard non-module loading and UMD Three.js, you can preview the site either way:

- **Direct Browser Open:** Double-click `E:\efaz portfolio web\index.html` to open it in Chrome, Edge, or Firefox.
- **Local Static Server (optional):**
  ```powershell
  cd "E:\efaz portfolio web"
  python -m http.server 8080
  ```
  Then open `http://localhost:8080`.

## Customizing Content

Update your personal details, project URLs, new publications, skills, or timeline entries in `js/data.js`.
