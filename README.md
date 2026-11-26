# SmartBus Live Tracking

Standalone **Uffizio SmartBus — Live Tracking** module built with TanStack Start, React 19, TypeScript, Tailwind CSS v4, and Leaflet.

## Features
- **Live Fleet & Trip Tracking (`/tracking`)**: Interactive Leaflet map with real-time animated running buses, route polylines (Defined Path vs. Actual Path), numbered checkpoints, and vehicle status pills (`Running`, `Completed`, `Upcoming`, `Fail`).
- **Flexible Floating Left Panel**: Full-height Trips & Video sidebar with horizontal drag-to-expand resizing (minimum `560px` Trips / `340px` Video), auto-layout `Trip` / `Vehicle` columns, ellipsis truncation, and pale-yellow hover tooltips.
- **Video Module**: School → Campus → Bus → `CH1`/`CH2` tree with active/inactive device indicators and looping cabin dashcam playback (`public/videos/cabin-driver-loop.mp4`).
- **Vehicle & Trip Detail Drawer**: Trip info, driver contact, `Number Of Trips` EST/ACT timelines, student attendance, OBD engine parameters, and bottom **Checkpoint List** drawer.

## Getting Started

```bash
npm install
npm run dev
```

Open `http://localhost:3000/tracking` (or `/` which redirects to `/tracking`).

## Build & Test

```bash
npm run build
npm test
```
