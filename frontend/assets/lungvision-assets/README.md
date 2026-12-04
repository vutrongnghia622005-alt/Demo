# LungVision assets
- logo.svg / favicon.svg: vector redrawn from reference, not pixel-identical.
- hero-lungs-reference.png: cropped from supplied mockup; includes original dark background and grid, not transparent. Use as decorative image only.
- icons/: 19 approximate outline SVGs, currentColor when inline. For production use official Lucide icons with matching names (GitHub may depend on version).

HTML: `<img src="assets/logo.svg" alt="LungVision" width="48" height="48">`
CSS: `.hero {background: linear-gradient(110deg,#07353b,#005b5e); } .hero img {max-width:100%; object-fit:contain;}`
React: `npm install lucide-react` then `import { Home, Image, Layers, Scan, Activity, SlidersHorizontal, Search, RotateCcw } from 'lucide-react';`
