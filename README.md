# Presidency University – Campus Connect 3D (DSA + AI/ML Competition Project)

A clean, modular 3D Campus Navigation & Shortest-Path Simulation built from scratch for MCA Data Structures & Algorithms demonstrations.

## Quick Start
1. Unzip the archive.
2. Double-click **`index.html`** in Chrome, Edge, or Firefox (internet is needed once to load Three.js from CDN).
3. No build step or backend server is required.

## Project Structure
- `index.html` – Visitor-friendly UI, DSA inspection panels, Welcome modal, 360° Tour modal, and Chatbot.
- `css/styles.css` – Clean responsive styling.
- `js/data.js` – Presidency University campus graph (50+ landmarks, 127 walkways, building footprints, named roads, FAQ knowledge base).
- `js/mapimg.js` – Embedded official campus guide map texture.
- `js/ml_predictor.js` – Activity 5 AI/ML Walking-Time Predictor (models non-linear impact of distance, crowd congestion, weather, pathway type, and rush hours).
- `js/graph.js` – Core DSA engine: Binary `MinHeap`, Weighted Adjacency List, `Dijkstra`, `A*`, K-Shortest Alternative Routes, and Turn-by-Turn Directions.
- `js/scene3d.js` – Three.js 3D campus renderer (buildings, Main Gate, HR Canopy, animated Fountain, trees, crowd, 3D route ribbons, animated chevrons, Graph-Only Top View, and Live Beacon).
- `js/tracker.js` – Real-Time Location Tracking via Browser GPS + Indoor **Simulate Walk** demo mode.
- `js/chatbot.js` – Interactive Campus Assistant that answers campus questions and directly routes on the 3D map.
- `js/app.js` – Main controller syncing the 3D canvas, 2D interactive SVG guide map, and UI.

## Competition Demo Flow (5–6 Minutes)
1. **First-Time Visitor Experience:** Open `index.html` → Welcome modal appears → click **Main Auditorium** to immediately compute and visualize all 3 routes with exact distances and walking times.
2. **DSA Rigor:** Toggle **Graph-only top view**, switch between **Dijkstra** and **A*** to compare nodes visited, and expand **Weighted Adjacency List** & **Edge Table**.
3. **Dynamic Path Closure:** Check **Close-path mode** (or tick a checkbox in the Edge Table) to block a pathway and watch immediate rerouting.
4. **AI/ML Extension (Activity 5):** Switch **Optimize By → Fastest (AI Walk Time)**, raise Crowd Congestion to 75%, set Weather to **Rain / Wet**, and observe walking times recalculate across all routes.
5. **Real-Time Tracking & Chatbot:** Click **🚶 Simulate Walk** to show the pulsing blue live beacon auto-updating `From` and ETAs, then open **💬 Campus Assistant** and ask *"Take me to Library"* or *"Open 360 virtual tour"*.
