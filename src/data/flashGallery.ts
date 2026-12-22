import type { TattooDesign } from '../types/studio';

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

const BAYBAYIN_COMPASS_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" fill="#FFFFFF"/>
  <g transform="translate(256,256)" fill="none" stroke="#111111" stroke-linecap="round" stroke-linejoin="round">
    <circle r="172" stroke-width="2.5"/>
    <circle r="158" stroke-width="1.2" stroke-dasharray="4 6"/>
    <circle r="92" stroke-width="2"/>
    <circle r="38" stroke-width="2.5"/>
    <circle r="8" fill="#111111"/>
    <g stroke-width="2.6">
      <polygon points="0,-210 18,-38 0,-18 -18,-38" fill="#FFFFFF"/>
      <polygon points="0,210 18,38 0,18 -18,38" fill="#FFFFFF"/>
      <polygon points="-210,0 -38,18 -18,0 -38,-18" fill="#FFFFFF"/>
      <polygon points="210,0 38,18 18,0 38,-18" fill="#FFFFFF"/>
    </g>
    <g stroke-width="1.8" transform="rotate(45)">
      <path d="M0,-168 L12,-58 L0,-38 L-12,-58 Z" fill="#111111"/>
      <path d="M0,168 L12,58 L0,38 L-12,58 Z" fill="#111111"/>
      <path d="M-168,0 L-58,12 L-38,0 L-58,-12 Z" fill="#111111"/>
      <path d="M168,0 L58,12 L38,0 L58,-12 Z" fill="#111111"/>
    </g>
    <g stroke-width="1.4">
      <path d="M0,-158 Q28,-128 0,-92 Q-28,-128 0,-158 Z"/>
      <path d="M0,158 Q28,128 0,92 Q-28,128 0,158 Z"/>
      <path d="M-158,0 Q-128,28 -92,0 Q-128,-28 -158,0 Z"/>
      <path d="M158,0 Q128,28 92,0 Q128,-28 158,0 Z"/>
    </g>
    <g fill="#111111">
      <circle cx="0" cy="-125" r="3.5"/>
      <circle cx="0" cy="125" r="3.5"/>
      <circle cx="-125" cy="0" r="3.5"/>
      <circle cx="125" cy="0" r="3.5"/>
    </g>
  </g>
</svg>`;

const SACRED_LOTUS_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" fill="#FFFFFF"/>
  <g transform="translate(256,280)" fill="none" stroke="#111111" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="0" cy="-35" r="145" stroke-width="1.5" stroke-dasharray="3 7"/>
    <path d="M0,-180 C40,-130 42,-65 0,0 C-42,-65 -40,-130 0,-180 Z" stroke-width="3" fill="#FFFFFF"/>
    <path d="M0,-180 C-48,-128 -76,-65 0,0" stroke-width="2"/>
    <path d="M0,-180 C48,-128 76,-65 0,0" stroke-width="2"/>
    <path d="M0,0 C-68,-34 -128,-88 -124,-138 C-86,-126 -38,-72 0,0 Z" stroke-width="2.6" fill="#FFFFFF"/>
    <path d="M0,0 C68,-34 128,-88 124,-138 C86,-126 38,-72 0,0 Z" stroke-width="2.6" fill="#FFFFFF"/>
    <path d="M0,0 C-98,-8 -164,-44 -176,-84 C-128,-90 -58,-54 0,0 Z" stroke-width="2.4" fill="#FFFFFF"/>
    <path d="M0,0 C98,-8 164,-44 176,-84 C128,-90 58,-54 0,0 Z" stroke-width="2.4" fill="#FFFFFF"/>
    <path d="M-128,20 C-74,40 -26,38 0,14 C26,38 74,40 128,20" stroke-width="2.4"/>
    <path d="M0,26 L0,165" stroke-width="1.6"/>
    <path d="M-18,48 L0,76 L18,48" stroke-width="1.6"/>
    <path d="M-32,88 L0,118 L32,88" stroke-width="1.6"/>
    <circle cx="0" cy="145" r="7" fill="#111111"/>
    <circle cx="0" cy="176" r="4" fill="#111111"/>
    <circle cx="0" cy="-205" r="5" fill="#111111"/>
    <line x1="-18" y1="-195" x2="18" y2="-195" stroke-width="1.2"/>
    <path d="M0,-142 L0,-25" stroke-width="1.2"/>
    <path d="M-85,-88 C-56,-56 -28,-32 0,0" stroke-width="1.1"/>
    <path d="M85,-88 C56,-56 28,-32 0,0" stroke-width="1.1"/>
  </g>
</svg>`;

const MINIMAL_SNAKE_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" fill="#FFFFFF"/>
  <g fill="none" stroke="#111111" stroke-linecap="round" stroke-linejoin="round">
    <path d="M256,64 L276,94 L272,126 L256,144 L240,126 L236,94 Z" stroke-width="3.2" fill="#FFFFFF"/>
    <circle cx="247" cy="100" r="2.8" fill="#111111"/>
    <circle cx="265" cy="100" r="2.8" fill="#111111"/>
    <path d="M256,64 L256,42 M256,42 L248,30 M256,42 L264,30" stroke-width="2"/>
    <path d="M256,144 C326,162 342,216 256,246 C170,276 172,334 256,356 C322,374 316,422 256,456" stroke-width="28" stroke="#111111"/>
    <path d="M256,144 C326,162 342,216 256,246 C170,276 172,334 256,356 C322,374 316,422 256,456" stroke-width="21" stroke="#FFFFFF"/>
    <path d="M256,144 C326,162 342,216 256,246 C170,276 172,334 256,356 C322,374 316,422 256,456" stroke-width="1.8" stroke="#111111" stroke-dasharray="2 11"/>
    <path d="M168,144 A118,118 0 0 1 344,144" stroke-width="1.4" stroke-dasharray="3 6"/>
    <circle cx="256" cy="256" r="184" stroke-width="1.4" opacity="0.55"/>
    <line x1="256" y1="456" x2="256" y2="480" stroke-width="3"/>
    <circle cx="156" cy="212" r="4" fill="#111111"/>
    <circle cx="356" cy="298" r="4" fill="#111111"/>
    <path d="M166,380 L182,366 L198,380 L182,394 Z" stroke-width="1.6"/>
  </g>
</svg>`;

const TRIBAL_SUN_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" fill="#FFFFFF"/>
  <g transform="translate(256,256)" fill="#111111" stroke="#111111" stroke-linecap="round" stroke-linejoin="round">
    <circle r="76" fill="none" stroke-width="10"/>
    <circle r="54" fill="#111111"/>
    <circle r="38" fill="#FFFFFF"/>
    <circle r="18" fill="#111111"/>
    <g id="rays">
      ${Array.from({ length: 8 }, (_, i) => {
        const angle = i * 45;
        return `<g transform="rotate(${angle})">
          <path d="M0,-92 C22,-118 -26,-156 8,-204 C-14,-166 -46,-132 -14,-90 Z"/>
          <path d="M24,-84 L48,-132 L34,-82 Z" fill="none" stroke-width="3"/>
        </g>`;
      }).join('')}
    </g>
  </g>
</svg>`;

const SWORD_WING_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" fill="#FFFFFF"/>
  <g transform="translate(256,256)" fill="none" stroke="#111111" stroke-linecap="round" stroke-linejoin="round">
    <!-- Vertical blade -->
    <polygon points="0,-200 18,-160 12,56 -12,56 -18,-160" stroke-width="3" fill="#FFFFFF"/>
    <line x1="0" y1="-194" x2="0" y2="54" stroke-width="1.8"/>
    <!-- Crossguard -->
    <path d="M-76,66 Q0,48 76,66 Q44,82 0,74 Q-44,82 -76,66 Z" stroke-width="3" fill="#FFFFFF"/>
    <!-- Hilt & Pommel -->
    <rect x="-10" y="76" width="20" height="72" rx="4" stroke-width="3" fill="#FFFFFF"/>
    <line x1="-10" y1="94" x2="10" y2="102" stroke-width="2"/>
    <line x1="-10" y1="112" x2="10" y2="120" stroke-width="2"/>
    <line x1="-10" y1="130" x2="10" y2="138" stroke-width="2"/>
    <polygon points="0,148 18,172 0,196 -18,172" stroke-width="3" fill="#111111"/>
    <!-- Left wing -->
    <path d="M-24,46 C-92,16 -144,-36 -192,-96 C-152,-76 -92,-56 -32,-26" stroke-width="2.6"/>
    <path d="M-26,30 C-98,4 -146,-28 -178,-64" stroke-width="2"/>
    <path d="M-28,12 C-92,-12 -136,-32 -162,-44" stroke-width="1.8"/>
    <path d="M-22,62 C-76,44 -116,24 -148,-4" stroke-width="2"/>
    <!-- Right wing -->
    <path d="M24,46 C92,16 144,-36 192,-96 C152,-76 92,-56 32,-26" stroke-width="2.6"/>
    <path d="M26,30 C98,4 146,-28 178,-64" stroke-width="2"/>
    <path d="M28,12 C92,-12 136,-32 162,-44" stroke-width="1.8"/>
    <path d="M22,62 C76,44 116,24 148,-4" stroke-width="2"/>
    <!-- Halo -->
    <circle cx="0" cy="-98" r="56" stroke-width="1.6" stroke-dasharray="4 5"/>
    <circle cx="0" cy="-98" r="42" stroke-width="1.4"/>
  </g>
</svg>`;

const WAVE_KOI_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" fill="#FFFFFF"/>
  <g transform="translate(256,256)" fill="none" stroke="#111111" stroke-linecap="round" stroke-linejoin="round">
    <circle r="176" stroke-width="3.2"/>
    <circle r="164" stroke-width="1.2"/>
    <!-- Great spiral waves -->
    <path d="M-160,30 C-110,-60 -20,-90 20,-20 C40,15 12,48 -14,34 C-32,24 -28,-4 -8,-8" stroke-width="3"/>
    <path d="M-150,70 C-80,10 10,-20 75,35 C120,74 140,28 164,18" stroke-width="2.6"/>
    <path d="M-128,118 C-40,56 44,68 128,116" stroke-width="2.4"/>
    <path d="M-98,144 C-20,106 38,108 98,142" stroke-width="2"/>
    <!-- Sun disc -->
    <circle cx="66" cy="-78" r="42" stroke-width="2.6"/>
    <line x1="-112" y1="-98" x2="-34" y2="-98" stroke-width="1.8"/>
    <line x1="-90" y1="-118" x2="-10" y2="-118" stroke-width="1.4"/>
    <!-- Wave crests / foam dots -->
    <circle cx="38" cy="-42" r="4" fill="#111111"/>
    <circle cx="22" cy="-64" r="3" fill="#111111"/>
    <circle cx="-18" cy="-58" r="3.5" fill="#111111"/>
    <circle cx="118" cy="-10" r="3.5" fill="#111111"/>
    <!-- Rising fish tail arc -->
    <path d="M-54,-88 C-16,-142 54,-142 86,-88" stroke-width="1.4" stroke-dasharray="3 6"/>
    <path d="M-104,-20 Q-66,-64 -18,-36" stroke-width="2"/>
  </g>
</svg>`;

const CYBERSIGIL_CROSS_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" fill="#FFFFFF"/>
  <g transform="translate(256,256)" fill="#111111" stroke="#111111" stroke-linecap="round" stroke-linejoin="round">
    <path d="M0,-212 C12,-142 32,-92 8,-22 C74,-34 128,-54 184,-24 C128,-4 76,4 12,18 C32,96 20,148 0,214 C-20,148 -32,96 -12,18 C-76,4 -128,-4 -184,-24 C-128,-54 -74,-34 -8,-22 C-32,-92 -12,-142 0,-212 Z" fill="none" stroke-width="5"/>
    <path d="M0,-184 L8,-26 L152,-24 L10,-12 L0,186 L-10,-12 L-152,-24 L-8,-26 Z"/>
    <path d="M-38,-68 C-78,-98 -108,-112 -142,-104 C-102,-82 -74,-62 -28,-38" fill="none" stroke-width="3.2"/>
    <path d="M38,-68 C78,-98 108,-112 142,-104 C102,-82 74,-62 28,-38" fill="none" stroke-width="3.2"/>
    <path d="M-34,32 C-72,62 -98,86 -124,116 C-84,84 -58,64 -24,44" fill="none" stroke-width="3"/>
    <path d="M34,32 C72,62 98,86 124,116 C84,84 58,64 24,44" fill="none" stroke-width="3"/>
    <polygon points="0,-42 12,-20 0,2 -12,-20" fill="#FFFFFF" stroke="#111111" stroke-width="3"/>
    <circle cx="0" cy="-20" r="4" fill="#111111"/>
  </g>
</svg>`;

const ANGEL_888_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" fill="#FFFFFF"/>
  <g transform="translate(256,256)" fill="none" stroke="#111111" stroke-linecap="round" stroke-linejoin="round">
    <ellipse cx="0" cy="0" rx="196" ry="52" stroke-width="2" transform="rotate(-14)"/>
    <ellipse cx="0" cy="0" rx="184" ry="44" stroke-width="1.2" stroke-dasharray="4 6" transform="rotate(14)"/>
    <path d="M0,-128 L6,-106 L28,-100 L6,-94 L0,-72 L-6,-94 L-28,-100 L-6,-106 Z" fill="#111111"/>
    <path d="M0,74 L5,92 L22,97 L5,102 L0,120 L-5,102 L-22,97 L-5,92 Z" fill="#111111"/>
    <g stroke-width="5.5" transform="translate(0,4)">
      <circle cx="-94" cy="-20" r="24"/>
      <circle cx="-94" cy="24" r="26"/>
      <circle cx="0" cy="-20" r="24"/>
      <circle cx="0" cy="24" r="26"/>
      <circle cx="94" cy="-20" r="24"/>
      <circle cx="94" cy="24" r="26"/>
    </g>
    <circle cx="-154" cy="-42" r="3.5" fill="#111111"/>
    <circle cx="154" cy="40" r="3.5" fill="#111111"/>
    <line x1="-186" y1="0" x2="-142" y2="0" stroke-width="1.4"/>
    <line x1="142" y1="0" x2="186" y2="0" stroke-width="1.4"/>
  </g>
</svg>`;

const MECHA_LOTUS_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" fill="#FFFFFF"/>
  <g transform="translate(256,256)" fill="none" stroke="#111111" stroke-linecap="round" stroke-linejoin="round">
    <polygon points="0,-196 170,-98 170,98 0,196 -170,98 -170,-98" stroke-width="2.2"/>
    <polygon points="0,-156 135,-78 135,78 0,156 -135,78 -135,-78" stroke-width="1.4" stroke-dasharray="5 5"/>
    <circle r="110" stroke-width="2"/>
    <circle r="68" stroke-width="1.4"/>
    ${Array.from({ length: 12 }, (_, i) => {
      const a = i * 30;
      return `<g transform="rotate(${a})">
        <path d="M0,-148 L18,-90 L0,-38 L-18,-90 Z" stroke-width="2" fill="${i % 2 === 0 ? '#FFFFFF' : 'none'}"/>
        <line x1="0" y1="-196" x2="0" y2="-156" stroke-width="2"/>
      </g>`;
    }).join('')}
    <circle r="22" fill="#FFFFFF" stroke-width="3"/>
    <polygon points="0,-14 12,0 0,14 -12,0" fill="#111111"/>
  </g>
</svg>`;

const NEO_HOURGLASS_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" fill="#FFFFFF"/>
  <g transform="translate(256,256)" fill="none" stroke="#111111" stroke-linecap="round" stroke-linejoin="round">
    <line x1="-108" y1="-174" x2="108" y2="-174" stroke-width="6"/>
    <line x1="-98" y1="-158" x2="98" y2="-158" stroke-width="2.4"/>
    <line x1="-108" y1="174" x2="108" y2="174" stroke-width="6"/>
    <line x1="-98" y1="158" x2="98" y2="158" stroke-width="2.4"/>
    <line x1="-92" y1="-158" x2="-92" y2="158" stroke-width="3"/>
    <line x1="92" y1="-158" x2="92" y2="158" stroke-width="3"/>
    <path d="M-74,-158 C-74,-76 -16,-36 0,0 C16,-36 74,-76 74,-158" stroke-width="3.2"/>
    <path d="M-74,158 C-74,76 -16,36 0,0 C16,36 74,76 74,158" stroke-width="3.2"/>
    <path d="M-50,-110 L50,-110 C42,-72 16,-40 0,-18 C-16,-40 -42,-72 -50,-110 Z" fill="#111111"/>
    <path d="M-56,158 Q0,92 56,158 Z" fill="#111111"/>
    <line x1="0" y1="0" x2="0" y2="112" stroke-width="2" stroke-dasharray="3 6"/>
    <path d="M0,-206 L6,-190 L22,-184 L6,-178 L0,-162 L-6,-178 L-22,-184 L-6,-190 Z" fill="#111111"/>
    <circle cx="-132" cy="-54" r="5" fill="#111111"/>
    <circle cx="132" cy="54" r="5" fill="#111111"/>
  </g>
</svg>`;

const BAYBAYIN_SUN_2026_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" fill="#FFFFFF"/>
  <g transform="translate(256,256)" fill="none" stroke="#111111" stroke-linecap="round" stroke-linejoin="round">
    <circle r="64" stroke-width="4.5"/>
    <circle r="48" stroke-width="1.8"/>
    <circle r="22" fill="#111111"/>
    ${Array.from({ length: 8 }, (_, i) => {
      const a = i * 45;
      return `<g transform="rotate(${a})">
        <path d="M0,-76 L14,-138 L0,-204 L-14,-138 Z" fill="#111111"/>
        <path d="M-18,-86 L-28,-132 L-12,-112" stroke-width="2.5"/>
        <path d="M18,-86 L28,-132 L12,-112" stroke-width="2.5"/>
      </g>`;
    }).join('')}
    <circle r="154" stroke-width="1.6" stroke-dasharray="3 9"/>
  </g>
</svg>`;

const HORIZON_STAR_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" fill="#FFFFFF"/>
  <g transform="translate(256,256)" fill="none" stroke="#111111" stroke-linecap="round" stroke-linejoin="round">
    <rect x="-152" y="-196" width="304" height="392" rx="152" stroke-width="2.6"/>
    <rect x="-140" y="-184" width="280" height="368" rx="140" stroke-width="1.2"/>
    <path d="M-136,42 Q-68,6 0,42 T136,42" stroke-width="2.4"/>
    <path d="M-136,78 Q-68,42 0,78 T136,78" stroke-width="2"/>
    <path d="M-126,112 Q-62,80 0,112 T126,112" stroke-width="1.6"/>
    <path d="M-104,144 Q-52,118 0,144 T104,144" stroke-width="1.4"/>
    <circle cx="0" cy="-64" r="56" stroke-width="2.6"/>
    <path d="M-42,-64 A42,42 0 1 1 28,-32" stroke-width="1.4"/>
    <path d="M0,-158 L5,-142 L20,-137 L5,-132 L0,-116 L-5,-132 L-20,-137 L-5,-142 Z" fill="#111111"/>
    <path d="M-78,-108 L-75,-98 L-65,-95 L-75,-92 L-78,-82 L-81,-92 L-91,-95 L-81,-98 Z" fill="#111111"/>
    <path d="M84,-100 L87,-92 L95,-89 L87,-86 L84,-78 L81,-86 L73,-89 L81,-92 Z" fill="#111111"/>
  </g>
</svg>`;

export const BUILTIN_DESIGNS: TattooDesign[] = [
  // --- 2026–2027 TRENDING COLLECTION ---
  {
    id: 'trend-2026-cybersigil-wings',
    title: 'Cybersigilism Thorn Wings',
    style: 'Cybersigilism',
    src: '/src/assets/images/tattoo_cybersigilism_2026_1797865913254.jpg',
    aspectRatio: 0.75,
    defaultWidthCm: 15,
    source: 'builtin',
    trending: true,
    yearTag: '2026',
    tags: ['2026', '2027', 'cybersigil', 'cybersigilism', 'wings', 'thorns', 'star', 'y2k', 'back', 'chest', 'spine', 'astig'],
    description: 'Sharp 2026 symmetrical cybersigilism wings and thorns converging into a star sigil.',
    stencilTip: 'Use Stencil Line mode at threshold 150 so razor-sharp tips stay ultra crisp.',
    epsonTip: 'Epson L3210 · Grayscale · High Quality · Center Crosshair ON for symmetry.',
    createdAt: 1797865913254,
  },
  {
    id: 'trend-2026-ornamental-spine',
    title: 'Ornamental Diamond Sternum',
    style: 'Fine Line',
    src: '/src/assets/images/tattoo_ornamental_spine_2026_1797865913424.jpg',
    aspectRatio: 0.75,
    defaultWidthCm: 11,
    source: 'builtin',
    trending: true,
    yearTag: '2026',
    tags: ['2026', '2027', 'ornamental', 'sternum', 'spine', 'chains', 'diamond', 'lotus', 'moon', 'micro', 'fine line', 'minimalist'],
    description: 'Trending filigree diamond centerpiece with hanging beaded chains, moons, and lotus charms.',
    stencilTip: 'Print with Center Crosshair enabled for perfectly straight spine or sternum alignment.',
    epsonTip: 'Epson L3210 · High Quality (skip Draft mode for fine chain links).',
    createdAt: 1797865913424,
  },
  {
    id: 'trend-2026-hannya-blackwork',
    title: 'Dark Hannya & Spider Lilies',
    style: 'Blackwork',
    src: '/src/assets/images/tattoo_dark_samurai_hannya_2026_1797865913776.jpg',
    aspectRatio: 0.75,
    defaultWidthCm: 14,
    source: 'builtin',
    trending: true,
    yearTag: '2026',
    tags: ['2026', '2027', 'hannya', 'oni', 'mask', 'samurai', 'japanese', 'spider lily', 'higanbana', 'dark', 'sleeve', 'calf', 'astig'],
    description: 'Neo-Japanese dark blackwork Hannya Oni mask woven with spider lilies and flowing smoke.',
    stencilTip: 'Switch to Stencil Line + Contrast +25 to automatically whiten background before printing.',
    epsonTip: 'Epson L3210 · Plain / Matte Paper · Poster Tile for full sleeve/calf.',
    createdAt: 1797865913776,
  },
  {
    id: 'trend-2026-sumie-koi',
    title: 'Sumi-e Ink Flow Koi',
    style: 'Japanese',
    src: '/src/assets/images/tattoo_abstract_koi_2026_1797865914412.jpg',
    aspectRatio: 0.75,
    defaultWidthCm: 13,
    source: 'builtin',
    trending: true,
    yearTag: '2026',
    tags: ['2026', '2027', 'koi', 'fish', 'sumi-e', 'brushstroke', 'abstract', 'japanese', 'sleeve', 'forearm', 'water', 'wave'],
    description: '2026 abstract calligraphy koi rising through dynamic sweeping black ink water currents.',
    stencilTip: 'Mirror Horizontal before printing so the koi flows naturally upward along the arm.',
    epsonTip: 'Epson L3210 · Grayscale · Draft Ink Save preserves solid brushstroke flow.',
    createdAt: 1797865914412,
  },
  {
    id: 'trend-2026-surreal-eye',
    title: 'Surreal Eye & Butterflies',
    style: 'Fine Line',
    src: '/src/assets/images/tattoo_surreal_eye_2026_1797865915236.jpg',
    aspectRatio: 1,
    defaultWidthCm: 12,
    source: 'builtin',
    trending: true,
    yearTag: '2027',
    tags: ['2026', '2027', 'eye', 'surreal', 'micro realism', 'butterfly', 'butterflies', 'moon', 'crescent', 'stars', 'forearm', 'shoulder'],
    description: 'Micro-realism surrealist eye inside a crescent moon portal surrounded by butterflies.',
    stencilTip: 'Use Carbon Blue preview at threshold 140 to inspect eyelashes and fine wing dotwork.',
    epsonTip: 'Epson L3210 · High Quality · Avoid Draft mode.',
    createdAt: 1797865915236,
  },
  {
    id: 'trend-2026-y2k-heart',
    title: 'Y2K Cyber Flame Heart',
    style: 'Cybersigilism',
    src: '/src/assets/images/tattoo_y2k_flame_heart_2026_1797865914296.jpg',
    aspectRatio: 1,
    defaultWidthCm: 11,
    source: 'builtin',
    trending: true,
    yearTag: '2027',
    tags: ['2026', '2027', 'y2k', 'heart', 'flame', 'tribal', 'cyber', 'star', 'halo', 'chrome', 'chest', 'arm', 'astig'],
    description: 'Bold 2026–2027 neo-tribal Y2K sacred heart wrapped in sharp cyber flames and star halo.',
    stencilTip: 'Great for 7RL/9RL crisp blackwork lining; resize easily to 7–15 cm.',
    epsonTip: 'Epson L3210 & Thermal Stencil printer ready.',
    createdAt: 1797865914296,
  },
  {
    id: 'svg-cybersigil-cross',
    title: 'Cyber Thorn Cross',
    style: 'Cybersigilism',
    src: svgToDataUrl(CYBERSIGIL_CROSS_SVG),
    aspectRatio: 1,
    defaultWidthCm: 11,
    source: 'svg',
    trending: true,
    yearTag: '2026',
    tags: ['2026', '2027', 'cybersigil', 'cross', 'gothic', 'thorns', 'sharp', 'vector', 'forearm', 'neck'],
    description: 'Razor-sharp vector cyber-gothic cross with sweeping symmetrical spikes.',
    stencilTip: 'Vector SVG stays razor-sharp from 4 cm finger/neck up to 25 cm back piece.',
    epsonTip: 'Thermal & Epson L3210 · 100% Scale.',
    createdAt: 1797865910000,
  },
  {
    id: 'svg-angel-888',
    title: '888 Orbital Angel Number',
    style: 'Minimalist',
    src: svgToDataUrl(ANGEL_888_SVG),
    aspectRatio: 1,
    defaultWidthCm: 8,
    source: 'svg',
    trending: true,
    yearTag: '2026',
    tags: ['2026', '2027', '888', 'angel number', 'minimalist', 'number', 'orbit', 'collarbone', 'wrist', 'fine line'],
    description: 'Minimalist 2026 angel number 888 framed with angled starlight orbits.',
    stencilTip: 'Remember to toggle Mirror ON so the numbers transfer right-way-up on skin!',
    epsonTip: 'Use Multi-Copy Grid to print 4–6 copies on one A4 stencil sheet.',
    createdAt: 1797865909000,
  },
  {
    id: 'svg-mecha-lotus',
    title: 'Hexagon Cyber Lotus',
    style: 'Geometric',
    src: svgToDataUrl(MECHA_LOTUS_SVG),
    aspectRatio: 1,
    defaultWidthCm: 12,
    source: 'svg',
    trending: true,
    yearTag: '2027',
    tags: ['2026', '2027', 'lotus', 'geometric', 'mandala', 'sacred', 'cyber', 'hexagon', 'elbow', 'shoulder'],
    description: 'Modern cyber-botanical sacred lotus locked inside a double hexagonal prism.',
    stencilTip: 'Ideal for elbow, knee, shoulder cap, or upper back placement.',
    epsonTip: 'Epson L3210 · High Quality · Grayscale.',
    createdAt: 1797865908000,
  },
  {
    id: 'svg-neo-hourglass',
    title: 'Time Sigil Hourglass',
    style: 'Blackwork',
    src: svgToDataUrl(NEO_HOURGLASS_SVG),
    aspectRatio: 1,
    defaultWidthCm: 10,
    source: 'svg',
    trending: true,
    yearTag: '2026',
    tags: ['2026', 'hourglass', 'time', 'blackwork', 'minimal', 'forearm', 'sleeve', 'astig'],
    description: 'Minimalist high-contrast blackwork hourglass topped with a four-point sparkle star.',
    stencilTip: 'Clean high-contrast silhouette transfers easily with minimal ink.',
    epsonTip: 'Epson L3210 · Draft Ink Save compatible.',
    createdAt: 1797865907000,
  },
  {
    id: 'svg-baybayin-sun-2026',
    title: 'Pinoy Modern Sunburst',
    style: 'Blackwork',
    src: svgToDataUrl(BAYBAYIN_SUN_2026_SVG),
    aspectRatio: 1,
    defaultWidthCm: 11,
    source: 'svg',
    trending: true,
    yearTag: '2026',
    tags: ['2026', '2027', 'pinoy', 'filipino', 'sun', 'sunburst', 'tribal', 'heritage', 'baybayin', 'arm', 'chest'],
    description: 'Bold modern Filipino sunburst emblem with symmetrical neo-tribal rays.',
    stencilTip: 'Toggle Draft Ink Save when printing bold blackwork fills on Epson L3210.',
    epsonTip: 'Epson L3210 & Thermal ready.',
    createdAt: 1797865906000,
  },
  {
    id: 'svg-horizon-star',
    title: 'Portal Waves & Starlight',
    style: 'Fine Line',
    src: svgToDataUrl(HORIZON_STAR_SVG),
    aspectRatio: 1,
    defaultWidthCm: 10,
    source: 'svg',
    trending: true,
    yearTag: '2027',
    tags: ['2026', '2027', 'portal', 'waves', 'ocean', 'sun', 'stars', 'minimal', 'fine line', 'calf', 'forearm'],
    description: 'Framed arched window holding rolling ocean waves, glowing sun, and twinkling stars.',
    stencilTip: 'Perfect as a micro-piece on outer forearm, bicep, or ankle.',
    epsonTip: 'Epson L3210 · A5 Half-Sheet or A4.',
    createdAt: 1797865905000,
  },

  // --- CLASSIC STUDIO FLASH ---
  {
    id: 'builtin-botanical-moth',
    title: 'Luna Moth & Peony',
    style: 'Fine Line',
    src: '/src/assets/images/tattoo_fine_line_botanical_1797864616108.jpg',
    aspectRatio: 0.75,
    defaultWidthCm: 12,
    source: 'builtin',
    yearTag: 'Classic',
    tags: ['moth', 'peony', 'flower', 'botanical', 'fern', 'fine line', 'nature', 'arm', 'thigh'],
    description: 'Fine line botanical composition with delicate fern leaves and stippled peony petals.',
    stencilTip: 'Use Stencil Line mode at threshold 145–155 to keep wing veins sharp.',
    epsonTip: 'Epson L3210 · Plain Paper · High Quality · Grayscale.',
    createdAt: 1700000001000,
  },
  {
    id: 'builtin-japanese-dragon',
    title: 'Irezumi Coiled Dragon',
    style: 'Japanese',
    src: '/src/assets/images/tattoo_japanese_dragon_1797864618674.jpg',
    aspectRatio: 0.75,
    defaultWidthCm: 14,
    source: 'builtin',
    yearTag: 'Classic',
    tags: ['dragon', 'irezumi', 'japanese', 'clouds', 'sleeve', 'back', 'scales', 'astig'],
    description: 'Traditional coiled dragon weaving through classic spiral wind clouds.',
    stencilTip: 'Enable Mirror Horizontal before transferring to arm or calf sleeve.',
    epsonTip: 'Epson L3210 · Matte / Plain · A4 Portrait or Poster Tile for full sleeve.',
    createdAt: 1700000002000,
  },
  {
    id: 'builtin-rose-dagger',
    title: 'Lion Dagger & Rose',
    style: 'Traditional',
    src: '/src/assets/images/tattoo_traditional_rose_dagger_1797864616659.jpg',
    aspectRatio: 0.75,
    defaultWidthCm: 11,
    source: 'builtin',
    yearTag: 'Classic',
    tags: ['dagger', 'sword', 'rose', 'lion', 'traditional', 'neo-traditional', 'forearm', 'shin'],
    description: 'Neo-traditional ornate dagger piercing a blooming rose with thorn stem.',
    stencilTip: 'Keep line boldness around 45–60% for crisp 7RL/9RL outlining.',
    epsonTip: 'Epson L3210 · Grayscale · 100% Actual Size.',
    createdAt: 1700000003000,
  },
  {
    id: 'builtin-geometric-wolf',
    title: 'Sacred Geometry Wolf',
    style: 'Geometric',
    src: '/src/assets/images/tattoo_geometric_wolf_1797864618936.jpg',
    aspectRatio: 1,
    defaultWidthCm: 13,
    source: 'builtin',
    yearTag: 'Classic',
    tags: ['wolf', 'mandala', 'geometric', 'animal', 'sacred', 'dotwork', 'shoulder', 'chest', 'astig'],
    description: 'Symmetrical wolf portrait transitioning into sacred triangles and mandala halo.',
    stencilTip: 'Toggle Carbon Blue preview to check dotwork spacing prior to printing.',
    epsonTip: 'Epson L3210 · High Quality · Avoid Draft mode for fine dotwork.',
    createdAt: 1700000004000,
  },
  {
    id: 'builtin-celestial-compass',
    title: 'Celestial Sun & Moon',
    style: 'Minimalist',
    src: '/src/assets/images/tattoo_minimalist_celestial_1797864619472.jpg',
    aspectRatio: 1,
    defaultWidthCm: 10,
    source: 'builtin',
    yearTag: 'Classic',
    tags: ['compass', 'sun', 'moon', 'stars', 'celestial', 'minimalist', 'travel', 'arm'],
    description: 'Minimalist compass featuring sun rays, crescent moon, and star orbits.',
    stencilTip: 'Use Grid Multi-Copy to print 2–4 sizes on a single A4 stencil sheet.',
    epsonTip: 'Epson L3210 · Plain Paper · Grayscale · Fast & sharp.',
    createdAt: 1700000005000,
  },
  {
    id: 'svg-baybayin-compass',
    title: 'Pinoy Sun Compass',
    style: 'Geometric',
    src: svgToDataUrl(BAYBAYIN_COMPASS_SVG),
    aspectRatio: 1,
    defaultWidthCm: 11,
    source: 'svg',
    yearTag: 'Classic',
    tags: ['pinoy', 'compass', 'sun', 'baybayin', 'geometric', 'heritage', 'minimal'],
    description: 'Clean vector directional compass inspired by heritage sunburst symmetry.',
    stencilTip: 'Infinite vector sharpness at any cm size.',
    epsonTip: 'Prints razor-sharp on Epson L3210 and Thermal Stencil printers.',
    createdAt: 1700000006000,
  },
  {
    id: 'svg-sacred-lotus',
    title: 'Sacred Lotus Crest',
    style: 'Fine Line',
    src: svgToDataUrl(SACRED_LOTUS_SVG),
    aspectRatio: 1,
    defaultWidthCm: 10,
    source: 'svg',
    yearTag: 'Classic',
    tags: ['lotus', 'flower', 'spine', 'sternum', 'fine line', 'minimal', 'ornamental'],
    description: 'Minimal ornamental lotus flower with spine alignment dots.',
    stencilTip: 'Use the Center Crosshair print option for straight sternum/spine placement.',
    epsonTip: 'Epson L3210 · Grayscale · Draft Ink Save friendly.',
    createdAt: 1700000007000,
  },
  {
    id: 'svg-minimal-snake',
    title: 'Coiled Serpent Line',
    style: 'Minimalist',
    src: svgToDataUrl(MINIMAL_SNAKE_SVG),
    aspectRatio: 1,
    defaultWidthCm: 9,
    source: 'svg',
    yearTag: 'Classic',
    tags: ['snake', 'serpent', 'minimalist', 'wrist', 'forearm', 'ankle', 'fine line'],
    description: 'Modern continuous-flow serpent framed in a fine broken circle.',
    stencilTip: 'Ideal for inner forearm, wrist, or ankle wrap.',
    epsonTip: 'Thermal & Epson L3210 ready.',
    createdAt: 1700000008000,
  },
  {
    id: 'svg-tribal-sun',
    title: 'Polynesian Tribal Sun',
    style: 'Blackwork',
    src: svgToDataUrl(TRIBAL_SUN_SVG),
    aspectRatio: 1,
    defaultWidthCm: 12,
    source: 'svg',
    yearTag: 'Classic',
    tags: ['tribal', 'polynesian', 'sun', 'blackwork', 'shoulder', 'arm'],
    description: 'High-contrast bold blackwork tribal flame sun emblem.',
    stencilTip: 'Turn on Draft Ink Save to print bold fills with less black ink.',
    epsonTip: 'Epson L3210 · High Quality · Plain Paper.',
    createdAt: 1700000009000,
  },
  {
    id: 'svg-sword-wing',
    title: 'Winged Relic Blade',
    style: 'Traditional',
    src: svgToDataUrl(SWORD_WING_SVG),
    aspectRatio: 1,
    defaultWidthCm: 12,
    source: 'svg',
    yearTag: 'Classic',
    tags: ['sword', 'blade', 'wings', 'angel', 'traditional', 'tricep', 'shin', 'forearm'],
    description: 'Crisp linework sword with spread wings and dotted halo.',
    stencilTip: 'Great for triceps, forearm, or shin placement.',
    epsonTip: 'Epson L3210 · A5 Half-Sheet or A4.',
    createdAt: 1700000010000,
  },
  {
    id: 'svg-wave-sun',
    title: 'Horizon Wave Emblem',
    style: 'Japanese',
    src: svgToDataUrl(WAVE_KOI_SVG),
    aspectRatio: 1,
    defaultWidthCm: 10,
    source: 'svg',
    yearTag: 'Classic',
    tags: ['wave', 'japanese', 'ocean', 'sun', 'irezumi', 'circle', 'minimal'],
    description: 'Minimal Japanese wave crest and rising sun inside a double ring.',
    stencilTip: 'Keep Scale at 100% and trim along crop marks.',
    epsonTip: 'Epson L3210 & Thermal compatible.',
    createdAt: 1700000011000,
  },
];
