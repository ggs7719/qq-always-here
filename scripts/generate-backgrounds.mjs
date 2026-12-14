import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import sharp from 'sharp';

const OUT_DIR = fileURLToPath(new URL('../public/assets/', import.meta.url));

const livingSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" width="1600" height="1000">
  <defs>
    <linearGradient id="wallGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FDF4E7"/>
      <stop offset="65%" stop-color="#F8E7D2"/>
      <stop offset="100%" stop-color="#EFD6BA"/>
    </linearGradient>
    <linearGradient id="floorGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#DFB88C"/>
      <stop offset="50%" stop-color="#D2A475"/>
      <stop offset="100%" stop-color="#BE8B5A"/>
    </linearGradient>
    <linearGradient id="sunbeam" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFF7D6" stop-opacity="0.58"/>
      <stop offset="55%" stop-color="#FFE9B3" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#FFE4A3" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#DCEEF8"/>
      <stop offset="100%" stop-color="#FFF3D4"/>
    </linearGradient>
    <linearGradient id="pianoWood" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#6B422B"/>
      <stop offset="50%" stop-color="#583420"/>
      <stop offset="100%" stop-color="#452717"/>
    </linearGradient>
    <filter id="softShadow" x="-10%" y="-10%" width="120%" height="120%">
      <feGaussianBlur in="SourceAlpha" stdDeviation="10"/>
      <feOffset dx="0" dy="8"/>
      <feComponentTransfer><feFuncA type="linear" slope="0.18"/></feComponentTransfer>
      <feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <filter id="paperNoise" x="0%" y="0%" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="3" result="noise"/>
      <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.035 0"/>
      <feComposite in2="SourceGraphic" operator="in"/>
    </filter>
  </defs>

  <!-- Wall & Baseboard -->
  <rect width="1600" height="630" fill="url(#wallGrad)"/>
  <rect y="612" width="1600" height="22" fill="#E8D2B8"/>
  <line x1="0" y1="612" x2="1600" y2="612" stroke="#D7BC9E" stroke-width="2"/>

  <!-- Wooden Floor -->
  <rect y="634" width="1600" height="366" fill="url(#floorGrad)"/>
  <g stroke="#B38052" stroke-width="2" opacity="0.35">
    <line x1="0" y1="680" x2="1600" y2="680"/>
    <line x1="0" y1="735" x2="1600" y2="735"/>
    <line x1="0" y1="795" x2="1600" y2="795"/>
    <line x1="0" y1="860" x2="1600" y2="860"/>
    <line x1="0" y1="930" x2="1600" y2="930"/>
    <line x1="220" y1="634" x2="160" y2="680"/>
    <line x1="580" y1="680" x2="540" y2="735"/>
    <line x1="940" y1="634" x2="960" y2="680"/>
    <line x1="1280" y1="735" x2="1320" y2="795"/>
    <line x1="360" y1="795" x2="310" y2="860"/>
    <line x1="780" y1="860" x2="770" y2="930"/>
  </g>

  <!-- Soft Rug in center-left -->
  <ellipse cx="520" cy="790" rx="290" ry="78" fill="#F6EBDC" opacity="0.82"/>
  <ellipse cx="520" cy="790" rx="265" ry="64" fill="none" stroke="#E2C7A8" stroke-width="4" stroke-dasharray="12 8"/>

  <!-- Window (Center-left background) -->
  <g filter="url(#softShadow)">
    <rect x="520" y="120" width="330" height="310" rx="14" fill="#FFFDF8" stroke="#C8A27A" stroke-width="8"/>
    <rect x="536" y="136" width="142" height="134" rx="4" fill="url(#skyGrad)"/>
    <rect x="692" y="136" width="142" height="134" rx="4" fill="url(#skyGrad)"/>
    <rect x="536" y="284" width="142" height="130" rx="4" fill="url(#skyGrad)"/>
    <rect x="692" y="284" width="142" height="130" rx="4" fill="url(#skyGrad)"/>
    <!-- Soft tree leaves outside window -->
    <circle cx="585" cy="235" r="42" fill="#B7D3A8" opacity="0.7"/>
    <circle cx="625" cy="248" r="34" fill="#9FC38E" opacity="0.65"/>
    <circle cx="775" cy="240" r="38" fill="#B7D3A8" opacity="0.6"/>
  </g>
  <!-- Sheer Curtains -->
  <path d="M505 112 Q555 260 522 440 L488 440 Q506 270 492 112 Z" fill="#FFF8EE" opacity="0.88"/>
  <path d="M865 112 Q815 260 848 440 L882 440 Q864 270 878 112 Z" fill="#FFF8EE" opacity="0.88"/>
  <line x1="475" y1="110" x2="895" y2="110" stroke="#B68B62" stroke-width="8" stroke-linecap="round"/>

  <!-- Framed Wall Art -->
  <g transform="translate(260, 175)">
    <rect width="120" height="95" rx="6" fill="#FFFDF8" stroke="#C69C72" stroke-width="6"/>
    <rect x="12" y="12" width="96" height="71" fill="#F2DEC6"/>
    <circle cx="60" cy="48" r="18" fill="#E6A97A" opacity="0.65"/>
    <path d="M24 72 Q52 46 80 68 Q94 58 104 72" fill="#B4C8A4" opacity="0.7"/>
  </g>

  <!-- Cozy Sofa (Left) -->
  <g filter="url(#softShadow)">
    <!-- Backrest -->
    <rect x="105" y="420" width="420" height="155" rx="34" fill="#E8CFC0" stroke="#C9A894" stroke-width="4"/>
    <!-- Seat cushions -->
    <rect x="125" y="518" width="188" height="72" rx="18" fill="#F1DCD0" stroke="#C9A894" stroke-width="3"/>
    <rect x="315" y="518" width="188" height="72" rx="18" fill="#F1DCD0" stroke="#C9A894" stroke-width="3"/>
    <!-- Armrests -->
    <rect x="85" y="472" width="54" height="135" rx="22" fill="#DFC0AE" stroke="#C9A894" stroke-width="3"/>
    <rect x="490" y="472" width="54" height="135" rx="22" fill="#DFC0AE" stroke="#C9A894" stroke-width="3"/>
    <!-- Base & Legs -->
    <rect x="105" y="582" width="420" height="38" rx="12" fill="#D5B29E"/>
    <rect x="130" y="616" width="18" height="30" rx="6" fill="#8A5E42"/>
    <rect x="480" y="616" width="18" height="30" rx="6" fill="#8A5E42"/>
    <!-- Throw Pillows -->
    <rect x="150" y="452" width="76" height="68" rx="18" transform="rotate(-8 188 486)" fill="#F7C59F" stroke="#D9A37B" stroke-width="2.5"/>
    <rect x="405" y="456" width="72" height="64" rx="16" transform="rotate(9 441 488)" fill="#C9D8B6" stroke="#9EB386" stroke-width="2.5"/>
  </g>

  <!-- QQ's Cozy Nest / Plush Dog Bed (Left-center floor in front of sofa) -->
  <g filter="url(#softShadow)" transform="translate(335, 655)">
    <!-- Outer plush bolster rim -->
    <ellipse cx="135" cy="78" rx="134" ry="56" fill="#C99770" stroke="#9F704B" stroke-width="4"/>
    <ellipse cx="135" cy="68" rx="126" ry="48" fill="#E3B996"/>
    <!-- Front dipping entrance -->
    <path d="M55 96 Q135 122 215 96 Q195 112 135 115 Q75 112 55 96 Z" fill="#D5A680"/>
    <!-- Soft inner cushion -->
    <ellipse cx="135" cy="72" rx="94" ry="34" fill="#FFF4E6" stroke="#DFC3A8" stroke-width="3"/>
    <!-- Cozy folded blanket corner inside nest -->
    <path d="M72 64 Q108 50 144 64 Q126 84 88 84 Z" fill="#F6D5B8" opacity="0.85"/>
    <!-- Little bone tag on front rim -->
    <rect x="122" y="103" width="26" height="12" rx="5" fill="#FFFDF8" stroke="#B58967" stroke-width="2"/>
  </g>

  <!-- Upright Wooden Piano (Right) -->
  <g filter="url(#softShadow)">
    <!-- Main body -->
    <rect x="1030" y="290" width="430" height="348" rx="10" fill="url(#pianoWood)" stroke="#381E11" stroke-width="4"/>
    <!-- Upper panel details -->
    <rect x="1056" y="316" width="178" height="118" rx="6" fill="#633C26" stroke="#452717" stroke-width="3"/>
    <rect x="1256" y="316" width="178" height="118" rx="6" fill="#633C26" stroke="#452717" stroke-width="3"/>
    <!-- Keyboard shelf -->
    <rect x="1015" y="458" width="460" height="34" rx="6" fill="#4E2D1B" stroke="#381E11" stroke-width="3"/>
    <!-- Keys -->
    <rect x="1048" y="462" width="394" height="22" rx="2" fill="#FFFDF7"/>
    <g fill="#2C1B12">
      <rect x="1072" y="462" width="9" height="13"/>
      <rect x="1090" y="462" width="9" height="13"/>
      <rect x="1124" y="462" width="9" height="13"/>
      <rect x="1142" y="462" width="9" height="13"/>
      <rect x="1160" y="462" width="9" height="13"/>
      <rect x="1194" y="462" width="9" height="13"/>
      <rect x="1212" y="462" width="9" height="13"/>
      <rect x="1246" y="462" width="9" height="13"/>
      <rect x="1264" y="462" width="9" height="13"/>
      <rect x="1282" y="462" width="9" height="13"/>
      <rect x="1316" y="462" width="9" height="13"/>
      <rect x="1334" y="462" width="9" height="13"/>
      <rect x="1368" y="462" width="9" height="13"/>
      <rect x="1386" y="462" width="9" height="13"/>
      <rect x="1404" y="462" width="9" height="13"/>
    </g>
    <!-- Lower recessed area under piano (where the 2 bowls sit!) -->
    <rect x="1075" y="492" width="340" height="146" fill="#3B2012"/>
    <!-- Piano legs -->
    <rect x="1030" y="492" width="46" height="152" rx="4" fill="#583420"/>
    <rect x="1414" y="492" width="46" height="152" rx="4" fill="#583420"/>
    <!-- Pedals -->
    <rect x="1220" y="618" width="10" height="16" rx="3" fill="#D4AF37"/>
    <rect x="1240" y="618" width="10" height="16" rx="3" fill="#D4AF37"/>
    <rect x="1260" y="618" width="10" height="16" rx="3" fill="#D4AF37"/>
    <!-- Sheet music & small plant on top of piano -->
    <rect x="1185" y="242" width="92" height="48" rx="4" fill="#FFFDF8" stroke="#D8C8B8" stroke-width="2"/>
    <line x1="1231" y1="244" x2="1231" y2="288" stroke="#D8C8B8" stroke-width="2"/>
    <!-- Small potted plant -->
    <path d="M1370 250 L1410 250 L1404 290 L1376 290 Z" fill="#D68B66"/>
    <circle cx="1378" cy="236" r="14" fill="#8FB87E"/>
    <circle cx="1396" cy="228" r="16" fill="#7CA86B"/>
    <circle cx="1406" cy="242" r="12" fill="#9CC48B"/>
  </g>

  <!-- Two Bowls underneath the Piano (Left: Food, Right: Water) -->
  <g filter="url(#softShadow)">
    <!-- Food Bowl (left under piano) -->
    <g transform="translate(1125, 622)">
      <path d="M0 14 L82 14 L74 44 Q41 52 8 44 Z" fill="#F29F67" stroke="#C7743F" stroke-width="3"/>
      <ellipse cx="41" cy="14" rx="41" ry="12" fill="#FFF7EE" stroke="#C7743F" stroke-width="3"/>
      <!-- Kibble -->
      <circle cx="28" cy="14" r="5" fill="#8B5A2B"/>
      <circle cx="40" cy="11" r="5.5" fill="#7A4B22"/>
      <circle cx="52" cy="14" r="5" fill="#966334"/>
      <circle cx="36" cy="17" r="5" fill="#8B5A2B"/>
      <circle cx="47" cy="17" r="4.5" fill="#7A4B22"/>
    </g>
    <!-- Water Bowl (right under piano) -->
    <g transform="translate(1275, 624)">
      <path d="M0 14 L82 14 L74 44 Q41 52 8 44 Z" fill="#7EB6D9" stroke="#538BAE" stroke-width="3"/>
      <ellipse cx="41" cy="14" rx="41" ry="12" fill="#FFFDF9" stroke="#538BAE" stroke-width="3"/>
      <ellipse cx="41" cy="15" rx="33" ry="8" fill="#BAE2F7"/>
      <path d="M24 14 Q36 11 48 14" fill="none" stroke="#FFFFFF" stroke-width="2" opacity="0.8"/>
    </g>
  </g>

  <!-- Afternoon Sunbeams -->
  <polygon points="536,136 834,136 1060,860 360,860" fill="url(#sunbeam)"/>

  <!-- Subtle watercolor paper texture -->
  <rect width="1600" height="1000" filter="url(#paperNoise)" opacity="0.7"/>
</svg>`;

const parkSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" width="1600" height="1000">
  <defs>
    <linearGradient id="parkSky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#CFEAF9"/>
      <stop offset="65%" stop-color="#EBF6EC"/>
      <stop offset="100%" stop-color="#FFF5D9"/>
    </linearGradient>
    <linearGradient id="grassGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#B9DAA0"/>
      <stop offset="50%" stop-color="#A4CD88"/>
      <stop offset="100%" stop-color="#8BB86D"/>
    </linearGradient>
    <linearGradient id="pathGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#EBD9BE"/>
      <stop offset="50%" stop-color="#F2E4CC"/>
      <stop offset="100%" stop-color="#E6D2B5"/>
    </linearGradient>
  </defs>
  <rect width="1600" height="520" fill="url(#parkSky)"/>
  <!-- Soft clouds -->
  <g fill="#FFFFFF" opacity="0.82">
    <ellipse cx="320" cy="160" rx="110" ry="38"/>
    <ellipse cx="380" cy="145" rx="75" ry="36"/>
    <ellipse cx="1180" cy="190" rx="130" ry="42"/>
    <ellipse cx="1240" cy="172" rx="85" ry="38"/>
  </g>
  <!-- Distant hills -->
  <path d="M0 490 Q380 410 780 475 Q1200 410 1600 480 L1600 540 L0 540 Z" fill="#C7E0B2"/>
  <!-- Main Grass -->
  <rect y="500" width="1600" height="500" fill="url(#grassGrad)"/>
  <!-- Walking Path -->
  <path d="M0 680 Q480 620 820 675 Q1180 730 1600 660 L1600 810 Q1180 880 800 820 Q460 765 0 830 Z" fill="url(#pathGrad)"/>
  <!-- Trees -->
  <g>
    <rect x="210" y="340" width="38" height="200" rx="12" fill="#8C6245"/>
    <circle cx="229" cy="270" r="115" fill="#88B973"/>
    <circle cx="165" cy="310" r="85" fill="#9BC986"/>
    <circle cx="295" cy="305" r="88" fill="#7CAB67"/>
  </g>
  <g>
    <rect x="1310" y="320" width="42" height="220" rx="12" fill="#8C6245"/>
    <circle cx="1331" cy="245" r="125" fill="#88B973"/>
    <circle cx="1260" cy="285" r="90" fill="#9BC986"/>
    <circle cx="1405" cy="290" r="85" fill="#7CAB67"/>
  </g>
  <!-- Park Bench -->
  <g transform="translate(940, 485)">
    <rect x="10" y="20" width="180" height="14" rx="4" fill="#C68E5D" stroke="#8C5D38" stroke-width="2"/>
    <rect x="10" y="40" width="180" height="14" rx="4" fill="#C68E5D" stroke="#8C5D38" stroke-width="2"/>
    <rect x="6" y="62" width="188" height="16" rx="4" fill="#D59D6B" stroke="#8C5D38" stroke-width="2"/>
    <rect x="24" y="16" width="12" height="82" rx="4" fill="#6F4B32"/>
    <rect x="164" y="16" width="12" height="82" rx="4" fill="#6F4B32"/>
  </g>
</svg>`;

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  await sharp(Buffer.from(livingSvg))
    .webp({ quality: 88 })
    .toFile(join(OUT_DIR, 'bg-living.webp'));
  await sharp(Buffer.from(parkSvg))
    .webp({ quality: 88 })
    .toFile(join(OUT_DIR, 'bg-park.webp'));
  console.log('Generated bg-living.webp and bg-park.webp');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
