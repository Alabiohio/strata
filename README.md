# STRATA — 3D Technology Showroom

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-7.0-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8.3-646CFF?logo=vite&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-0.188-000000?logo=threedotjs&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?logo=tailwindcss&logoColor=white)
![Framer Motion](https://img.shields.io/badge/Framer_Motion-15-0055FF?logo=framer&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)

An immersive 3D digital technology showroom and e-commerce experience for flagship laptops, smartphones, wireless audio, wearables, and precision accessories.

Built by [OHEO LTD](https://oheo.site/) · RC 10052491.

## Features

- **Interactive 3D Showroom**: Real-time Three.js studio scene (`ShowroomCanvas`, `ProductViewer3D`, procedural models) with smooth scroll-driven storytelling.
- **Product Catalog & Detail Views**: Browse featured hardware, inspect individual products in 3D, and view specifications.
- **Shopping Experience**: Slide-over cart drawer, account drawer, search overlay, and full checkout view.
- **Motion & Styling**: Fluid UI transitions with Framer Motion and GSAP, styled with Tailwind CSS v4.

## Tech Stack

- **Framework**: React 19 + TypeScript
- **Build Tool**: Vite 8
- **3D Rendering**: Three.js
- **Animation**: Framer Motion, GSAP
- **Styling**: Tailwind CSS v4
- **Icons**: Lucide React

## Project Structure

```text
src/
├── components/       # UI components (Navbar, HeroOverlay, CartDrawer, CheckoutView, etc.)
├── data/             # Product catalog data (products.ts)
├── three/            # Three.js showroom canvas, product viewer, models, and studio scene
├── types/            # TypeScript definitions (store.ts)
├── App.tsx
├── index.css
└── main.tsx
```

## Getting Started

### Prerequisites

- Node.js (v18+ recommended)

### Installation

```bash
npm install
```

### Development

Start the dev server at `http://localhost:3000`:

```bash
npm run dev
```

### Build & Preview

```bash
npm run build
npm run preview
```

### Type Check

```bash
npm run lint
```

## License

This project is licensed under the [MIT License](LICENSE).
