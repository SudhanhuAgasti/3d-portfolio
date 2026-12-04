# 3D Interactive Portfolio — Sudhanshu Kumar Agasti

A high-performance, 3D scrollytelling personal portfolio engineered with a 300-frame WebP canvas sequence, **Studio Freight Lenis** smooth momentum scrolling, **GSAP ScrollTrigger**, and hardware-accelerated micro-interactions.

---

## 🚀 Tech Stack
- **Frontend:** Vanilla HTML5, Modern CSS3 (Custom properties, glassmorphism, fluid `clamp()` typography, responsive media queries), ES6+ JavaScript
- **3D Animation & Rendering:** High-DPI HTML5 `<canvas>` 2D frame sequencer with `requestAnimationFrame`-coalesced rendering
- **Motion & Scroll Architecture:** Lenis Smooth Scroll (`v1.1.18`) + GSAP (`v3.11`) + ScrollTrigger
- **Typography & Icons:** `Orbitron`, `Syne`, `Outfit`, `JetBrains Mono`, Lucide Icons & Devicon Brand SVGs

---

## ⚡ Performance & Engineering Highlights
- **81% Payload Reduction (70.1 MB ➔ 13.3 MB):** Migrated 300 sequential frames from PNG to optimized `.webp` assets (`male0001.webp` – `male0300.webp`).
- **Progressive Bounded-Concurrency Pipeline:** Streams the first 15 critical frames for fast first-paint (`~1.2s`), prioritizes every 4th keyframe for instant scrubbing, and loads remaining frames via a 6-worker concurrency pool with nearest-loaded frame fallback.
- **60fps Butter-Smooth Scroll:** Lenis `lerp: 0.075` inertia paired with RAF-coalesced canvas redraws to eliminate scroll jank.

---

## 🎨 Key Features
- **Futuristic `Orbitron` Preloader:** Large tabular percentage counter (`00%` – `100%`) with an animated running brand emblem (`custom-logo.png`).
- **10 YoE Glassmorphic Pill Navbar:** Floating pill dock with rolling text hover animations, scroll-spy active section highlighting, and instant 1-click **Download Resume** (`Sudhanshu_Agasti_Resume.pdf`).
- **Interactive Hero Wave Typography:** Per-letter magnetic wave lift on both desktop hover and mobile touch/swipe (`touchstart` / `touchmove`).
- **Horizontal Wavy Technical Arsenal:** Scroll-linked pinned horizontal track (`#skills`) moving right-to-left with sinusoidal wave motion and official brand logos.
- **3D Sticky Stacking Project Cards:** Responsive stacking deck with custom 3D WebP project artwork (`project-mystery.webp`, `project-cms.webp`, `project-sms.webp`), cursor-tracking neon spotlights, and numbered watermarks (`01`–`03`).
- **Ambient Neon Cursor Aura:** Hardware-accelerated trailing emerald-cyan spotlight for pointer devices.

---

## 🛠️ Local Development
Serve the project locally using any static HTTP server:
```bash
npx serve .
# or
python -m http.server 3000
```
Then open `http://localhost:3000` in your browser.
