# Aura Femme — Technical Specification

## Project Overview

Single-page premium fashion editorial website featuring:
- Fixed navigation with scroll-aware transparency
- Fullscreen hero with cinematic image
- Three.js liquid glass typography effect with mouse-driven displacement
- GSAP-powered editorial iris reveal with scroll-triggered animation
- Parallax zoom category cards with hover interactions
- 3D wave typography footer using CSS Houdini
- Standard multi-column footer

## Architecture

Vanilla HTML/CSS/JS. No frameworks, no build step. All effects run client-side.

### File Structure

```
/index.html        Single page — all sections inline
/css/style.css     All styles + keyframes + @property
/js/main.js        Three.js scene, GSAP timelines, wave text splitter
/assets/           Generated images (hero, manifesto-bg, lookbook, 4 category images)
```

External dependencies loaded via CDN in HTML `<head>`:
- Three.js (r128+)
- GSAP 3.x + ScrollTrigger plugin
- Google Fonts: Cormorant Garamond (300,400,600), Inter (400,500,600)

## Dependencies

| Package | Version | Source | Purpose |
|---------|---------|--------|---------|
| three | r160+ | CDN | Liquid glass displacement shader |
| gsap | 3.12+ | CDN | Iris reveal timeline, parallax scrub, ScrollTrigger |
| Google Fonts | — | `<link>` | Cormorant Garamond + Inter typefaces |

## Page: Home — Section Breakdown

### Navigation (Global)

- Fixed positioning, `z-index: 50`
- Transparent on load, transitions to solid `#F4F1EC` + `border-bottom: 1px solid rgba(0,0,0,0.08)` when `scrollY > 50`
- Left: "AURA FEMME" wordmark (Inter 14px bold)
- Center: *New Arrivals, Collection, Accessories, Beauty* links
- Right: *Search, Account, Bag (0)* icons/text
- All nav links have underline hover animation (`scaleX(0→1)` from left)

### Hero Section

- `100vh`, `position: relative`, full-bleed background image
- Text block in bottom-left quadrant (max-width 600px, padding 80px)
- H1: Cormorant Garamond 72px Light, line-height 1.1
- Subtitle: Inter 16px Regular
- CTA button: pill-shaped (`border-radius: 9999px`), bg `#0F1F2D`, white text
- **Animation**: GSAP timeline on load — `opacity: 0→1`, `y: 30→0`, stagger 0.15s, duration 1.2s, `ease: power3.out`

### Manifesto Section (Liquid Glass Typography)

- `100vh`, `position: relative`, flex-centered
- Background: `manifesto-bg.jpg` with `filter: grayscale(100%) contrast(120%)`
- Three.js canvas injected into `.liquid-text-container` (70% width, max 900px)
- **Shader material** on `PlaneGeometry(15, 15)`:
  - Fragment shader: samples displacement map, applies circular elevation function at mouse position, offsets UV coordinates
  - Uniforms: `time`, `dispMap`, `dispScale: 0.6`, `dispSpeed: 0.1`, `mousePos` (Vector2)
- **Mouse tracking**: `mousemove` listener maps cursor to `[-0.25, 0.25]` range, lerped into `mousePos` uniform at 0.1 factor per frame
- Procedural displacement texture: 512x512 canvas with cloudy noise gradients → `CanvasTexture` with `RepeatWrapping`

### Editorial Spread (Lookbook — Iris Reveal)

- Two-column layout: 50% text left, 50% image right
- Text: H2 "The Lookbook", paragraph, "View Lookbook" anchor link
- Image container: `aspect-ratio: 4/5`, `overflow: hidden`, `border-radius: 8px`
- **SVG mask**: inline `<svg>` with `<mask id="iris-mask">` containing a `<path id="iris-path">`
- Initial path: `M0.5,0.5` (collapsed point)
- End path: `M0.5,0 L1,0 L1,1 L0,1 L0,0 Z` (full rectangle)
- **GSAP ScrollTrigger**:
  1. `tl.to("#iris-path", { duration: 2, attr: { d: endPath }, ease: "power4.inOut" })`
  2. `.fromTo(".iris-image", { scale: 1.5 }, { scale: 1, duration: 2, ease: "power4.out" }, "<")`
  - Trigger: `.iris-reveal-wrapper`, start: `"top 80%"`, `toggleActions: "play none none none"`

### Featured Categories (Parallax Zoom Grid)

- 4-column horizontal grid of square cards
- Each card: `400px` height, `overflow: hidden`, `border-radius: 8px`
- Image wrapper: `position: absolute`, `inset: 0`, initial `transform: scale(1.2)`
- Image: `opacity: 0.8`
- Title: absolute-positioned bottom-left, white, Inter 24px
- **Scroll-driven zoom**: GSAP ScrollTrigger scrub animates wrapper from `scale(1.2)` → `scale(1)` as card scrolls through viewport
- **Hover**: image scales to 1.1, opacity 1; title translates Y to 0

### Brand Statement Footer (3D Wave Typography)

- `60vh`, navy background (`#0F1F2D`), flex-centered
- Text: "Where Style Meets Soul." in white, Cormorant Garamond
- **CSS Houdini**: `@property --wave-angle` registered with `syntax: '<angle>'`, `initial-value: 0deg`, `inherits: false`
- **Text splitting**: JS splits string into individual `<span class="wave-char">` elements, each with staggered `animation-delay: ${i * 0.1}s`
- **Keyframes**: `wave-rotate` — 0% → 50% (rotate by `--wave-angle`, translateY -15px) → 100%, 3s ease-in-out infinite
- **Fallback**: if Houdini unsupported, letters remain static (acceptable degradation)

### Footer

- `#F4F1EC` background
- 4-column grid: Newsletter signup, Customer Care links, Brand links, Social icons
- Inter 14px body text

## Global Interactions

- **Buttons**: `transition: background-color 0.3s, transform 0.3s cubic-bezier(0.25, 0.1, 0.25, 1)`, hover `scale(1.02)` + slightly lighter bg
- **Links**: `::after` pseudo-element underline, `transform-origin: left`, `scaleX(0→1)` on hover
- **Smooth scroll**: `html { scroll-behavior: smooth; }`

## Asset Requirements

| Asset | Dimensions | Description |
|-------|-----------|-------------|
| `hero.jpg` | 1920x1080 | Cinematic landscape, woman in linen dress on coastline |
| `manifesto-bg.jpg` | 1920x1080 | Monochrome draped silk fabric texture |
| `lookbook.jpg` | 800x1000 | Portrait, model against brutalist wall |
| `cat-dresses.jpg` | 800x800 | Woman in black midi dress at gallery |
| `cat-shoes.jpg` | 800x800 | White leather heels on terrazzo floor |
| `cat-beauty.jpg` | 800x800 | Vanity with frosted glass perfume bottles |
| `cat-accessories.jpg` | 800x800 | Hand holding gold sunglasses against blue sky |

## Performance Notes

- Three.js renderer: `alpha: true`, antialias disabled (shader is fullscreen, no fine geometry)
- Displacement texture: 512x512 canvas (not loaded from file, generated at runtime)
- GSAP ScrollTrigger: `scrub: true` uses scroll position directly, no continuous animation loop
- `will-change: transform` set on parallax wrappers before animation, removed after if needed
- Images: use `object-fit: cover` with explicit container dimensions to prevent layout shift
