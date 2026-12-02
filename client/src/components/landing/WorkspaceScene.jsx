import React from 'react';
import { motion } from 'framer-motion';
import LaptopDashboardScreen from './LaptopDashboardScreen';

const ROOM_EASE = [0.22, 1, 0.36, 1];

/**
 * Right-side Student Workspace Ensemble integrated physically onto the room floor:
 * - Terracotta potted indoor plant (foreground left of desk)
 * - Ribbed matte-charcoal ergonomic chair (midground behind desk, echoing reference texture)
 * - Solid walnut mid-century study desk with beveled edges & tapered legs
 * - Hardcover books, closed linen notebook, ceramic mug, brass pen holder
 * - Prominent open Space-Black Ultrabook displaying the live bright ACE Dashboard
 */
export default function WorkspaceScene({ parallaxX = 0, parallaxY = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 1.0, delay: 0.25, ease: ROOM_EASE }}
      className="relative w-full max-w-[660px] mx-auto select-none"
    >
      {/* Proportional 16:11 Workspace Stage */}
      <div className="relative w-full aspect-[16/11] sm:aspect-[16/10.5]">
        {/* Soft Floor Contact Shadows directly beneath chair casters, desk legs, & plant pot */}
        <div
          className="absolute bottom-[3%] left-[4%] w-[90%] h-[10%] rounded-[50%] pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.45) 48%, rgba(0,0,0,0) 78%)',
            filter: 'blur(8px)',
          }}
        />

        {/* ─── 1. Ergonomic Ribbed Charcoal Chair (Background Layer behind Desk) ─ */}
        <motion.div
          style={{ x: parallaxX * 0.25, y: parallaxY * 0.2 }}
          className="absolute right-[10%] bottom-[5%] w-[36%] h-[74%] z-10 pointer-events-none"
        >
          <svg
            viewBox="0 0 260 360"
            className="w-full h-full overflow-visible drop-shadow-[0_18px_28px_rgba(0,0,0,0.75)]"
            fill="none"
          >
            <defs>
              <linearGradient id="chairShell" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#322E2B" />
                <stop offset="50%" stopColor="#201D1B" />
                <stop offset="100%" stopColor="#12100F" />
              </linearGradient>
              <linearGradient id="chairHighlight" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#463E38" />
                <stop offset="100%" stopColor="#191614" />
              </linearGradient>
              <linearGradient id="metalPost" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#151517" />
                <stop offset="45%" stopColor="#3B3B40" />
                <stop offset="100%" stopColor="#111113" />
              </linearGradient>
            </defs>

            {/* Chair Backrest Outer Shell */}
            <path
              d="M52 52 C52 24, 208 24, 208 52 L216 178 C216 205, 198 220, 174 222 L86 222 C62 220, 44 205, 44 178 Z"
              fill="url(#chairShell)"
              stroke="rgba(255,225,190,0.09)"
              strokeWidth="1.5"
            />

            {/* Signature Vertical Pleated Ribs (Direct visual nod to reference armchair!) */}
            {[68, 86, 104, 122, 140, 158, 176, 192].map((xPos, idx) => (
              <g key={xPos}>
                <path
                  d={`M${xPos} 40 Q${xPos + (idx < 4 ? -2 : 2)} 130 ${xPos} 214`}
                  stroke="rgba(0,0,0,0.58)"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <path
                  d={`M${xPos + 3} 42 Q${xPos + 3 + (idx < 4 ? -2 : 2)} 130 ${xPos + 3} 212`}
                  stroke="rgba(255,232,205,0.06)"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </g>
            ))}

            {/* Curved Sculpted Armrests */}
            <path
              d="M44 136 C26 142, 22 164, 24 204 L48 216 L54 150 Z"
              fill="url(#chairHighlight)"
            />
            <path
              d="M216 136 C234 142, 238 164, 236 204 L212 216 L206 150 Z"
              fill="url(#chairHighlight)"
            />

            {/* Seat Cushion Silhouette peeking below desk */}
            <rect x="48" y="218" width="164" height="36" rx="14" fill="#171412" />

            {/* Pneumatic Cylinder */}
            <rect x="122" y="254" width="16" height="58" rx="3" fill="url(#metalPost)" />

            {/* Matte-Black 5-Star Pedestal & Casters resting on floor */}
            <path
              d="M130 308 L64 342 L58 340 L122 302 Z"
              fill="#19191C"
            />
            <path
              d="M130 308 L196 342 L202 340 L138 302 Z"
              fill="#19191C"
            />
            <path
              d="M126 308 L126 348 L134 348 L134 308 Z"
              fill="#1D1D20"
            />
            <circle cx="60" cy="346" r="7" fill="#0F0F11" />
            <circle cx="130" cy="352" r="7" fill="#0F0F11" />
            <circle cx="200" cy="346" r="7" fill="#0F0F11" />
          </svg>
        </motion.div>

        {/* ─── 2. Solid Walnut Mid-Century Study Desk (Center Foreground) ─────── */}
        <motion.div
          style={{ x: parallaxX * 0.35, y: parallaxY * 0.25 }}
          className="absolute left-[11%] right-[3%] bottom-[4%] h-[42%] z-20 pointer-events-none"
        >
          {/* Tapered Walnut Desk Legs */}
          <svg viewBox="0 0 600 220" className="w-full h-full overflow-visible" fill="none">
            <defs>
              <linearGradient id="walnutTop" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#6E4E37" />
                <stop offset="48%" stopColor="#523826" />
                <stop offset="100%" stopColor="#352317" />
              </linearGradient>
              <linearGradient id="walnutFront" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#462F20" />
                <stop offset="50%" stopColor="#362317" />
                <stop offset="100%" stopColor="#24170F" />
              </linearGradient>
              <linearGradient id="walnutLeg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2A1B12" />
                <stop offset="100%" stopColor="#1B110B" />
              </linearGradient>
            </defs>

            {/* Left Angled Legs (Front & Back depth) */}
            <path d="M56 64 L34 214 L46 214 L72 64 Z" fill="url(#walnutLeg)" />
            <path d="M108 50 L98 188 L108 188 L120 50 Z" fill="#170E09" />

            {/* Right Angled Legs (Front & Back depth) */}
            <path d="M542 64 L564 214 L552 214 L526 64 Z" fill="url(#walnutLeg)" />
            <path d="M490 50 L500 188 L490 188 L478 50 Z" fill="#170E09" />

            {/* Under-desk Apron & Slim Drawer */}
            <path
              d="M36 52 L564 52 L554 78 L46 78 Z"
              fill="#231710"
              stroke="rgba(0,0,0,0.4)"
              strokeWidth="1"
            />
            {/* Minimalist Brass Drawer Pull */}
            <rect x="275" y="64" width="50" height="3.5" rx="1.75" fill="#9E7E52" opacity="0.85" />

            {/* Walnut Tabletop 3D Perspective Slab */}
            <polygon
              points="44,10 556,10 584,46 16,46"
              fill="url(#walnutTop)"
              stroke="rgba(255,215,165,0.22)"
              strokeWidth="1.2"
            />
            {/* Subtle Wood Grain Lines on Desk Top */}
            <line x1="65" y1="20" x2="540" y2="20" stroke="rgba(28,16,8,0.18)" strokeWidth="1" />
            <line x1="40" y1="30" x2="555" y2="30" stroke="rgba(28,16,8,0.15)" strokeWidth="1" />
            <line x1="28" y1="39" x2="570" y2="39" stroke="rgba(255,220,175,0.08)" strokeWidth="0.8" />

            {/* Thick Beveled Front Edge */}
            <rect
              x="16"
              y="46"
              width="568"
              height="12"
              rx="2"
              fill="url(#walnutFront)"
            />
            <line
              x1="16"
              y1="46.5"
              x2="584"
              y2="46.5"
              stroke="rgba(255,220,175,0.28)"
              strokeWidth="1"
            />

            {/* Soft Screen Glow Reflection Pool on Wooden Tabletop */}
            <ellipse
              cx="300"
              cy="32"
              rx="145"
              ry="14"
              fill="rgba(255,140,40,0.14)"
            />
          </svg>
        </motion.div>

        {/* ─── 3. Desk Accessories (Books, Notebook, Pen Holder, Mug) ─────────── */}
        <motion.div
          style={{ x: parallaxX * 0.35, y: parallaxY * 0.25 }}
          className="absolute left-[15%] right-[6%] bottom-[38%] h-[20%] z-30 pointer-events-none"
        >
          {/* Left Side: Stacked Hardcover Books & Linen Notebook */}
          <div className="absolute left-[2%] bottom-[6%] w-[20%] h-[78%]">
            <svg viewBox="0 0 130 85" className="w-full h-full overflow-visible drop-shadow-[0_6px_8px_rgba(0,0,0,0.55)]">
              {/* Bottom Book (Dark Olive Slate) */}
              <polygon points="8,58 98,54 114,68 20,74" fill="#2A3631" />
              <polygon points="8,58 20,74 20,83 8,67" fill="#1E2723" />
              <polygon points="20,74 114,68 114,77 20,83" fill="#DFD7C8" />
              <rect x="20" y="79" width="94" height="3" fill="#222C28" transform="skewY(-3.5)" />

              {/* Top Notebook (Warm Rust / Leather Spine) */}
              <polygon points="18,40 94,37 108,50 28,54" fill="#8C492B" />
              <polygon points="28,54 108,50 108,57 28,61" fill="#ECE6DA" />
              <polygon points="18,40 28,54 28,61 18,47" fill="#69331B" />
              {/* Gold elastic bookmark band */}
              <line x1="76" y1="38" x2="90" y2="51" stroke="#D5A257" strokeWidth="2.5" />
            </svg>
          </div>

          {/* Right Side: Matte Cup Pen Holder + Pens + Ceramic Coffee Mug */}
          <div className="absolute right-[2%] bottom-[6%] w-[21%] h-[88%]">
            <svg viewBox="0 0 130 95" className="w-full h-full overflow-visible drop-shadow-[0_6px_10px_rgba(0,0,0,0.55)]">
              {/* Pen 1 */}
              <line x1="42" y1="38" x2="32" y2="8" stroke="#D4AF37" strokeWidth="3.5" strokeLinecap="round" />
              {/* Pen 2 */}
              <line x1="50" y1="38" x2="54" y2="4" stroke="#E5E7EB" strokeWidth="3.2" strokeLinecap="round" />
              {/* Pen 3 */}
              <line x1="57" y1="40" x2="68" y2="12" stroke="#FF6B00" strokeWidth="3" strokeLinecap="round" />

              {/* Matte Brass / Espresso Pen Holder Cylinder */}
              <path d="M34 34 L66 34 L63 72 C63 76, 37 76, 37 72 Z" fill="#232225" />
              <ellipse cx="50" cy="34" rx="16" ry="4" fill="#131315" stroke="#423F45" strokeWidth="1" />
              <path d="M35 38 Q50 42 65 38" stroke="rgba(255,215,170,0.16)" strokeWidth="1" fill="none" />

              {/* Warm Ceramic Coffee Mug */}
              <path d="M84 48 L112 48 L110 74 C110 78, 86 78, 86 74 Z" fill="#D9CFC1" />
              <ellipse cx="98" cy="48" rx="14" ry="3.5" fill="#B7AA98" />
              <ellipse cx="98" cy="48.5" rx="11" ry="2.2" fill="#3B2316" />
              <path d="M111 53 C121 53, 121 67, 110 67" stroke="#CFC4B4" strokeWidth="3.2" fill="none" />
            </svg>
          </div>
        </motion.div>

        {/* ─── 4. Terracotta Potted Plant on Herringbone Floor (Echoing Reference) ─ */}
        <motion.div
          style={{ x: parallaxX * 0.45, y: parallaxY * 0.3 }}
          className="absolute left-[1%] bottom-[2%] w-[20%] h-[48%] z-30 pointer-events-none"
        >
          <svg
            viewBox="0 0 130 220"
            className="w-full h-full overflow-visible drop-shadow-[0_14px_16px_rgba(0,0,0,0.75)]"
            fill="none"
          >
            <defs>
              <linearGradient id="terracottaPot" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#B86239" />
                <stop offset="45%" stopColor="#944726" />
                <stop offset="100%" stopColor="#5D2A15" />
              </linearGradient>
            </defs>

            {/* Gentle Botanical Stems & Leaves */}
            <motion.g
              animate={{ rotate: [0, 1.2, 0, -0.8, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
              style={{ originX: '65px', originY: '132px' }}
            >
              {/* Main Stems */}
              <path d="M65 135 Q62 85 52 38" stroke="#365A32" strokeWidth="3" strokeLinecap="round" />
              <path d="M65 135 Q70 80 82 32" stroke="#2B4828" strokeWidth="2.8" strokeLinecap="round" />
              <path d="M65 135 Q45 96 28 72" stroke="#2D4A29" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M65 135 Q88 94 104 68" stroke="#31522D" strokeWidth="2.5" strokeLinecap="round" />

              {/* Layered Leaves */}
              {[
                { cx: 52, cy: 36, rx: 14, ry: 7, rot: -35, col: '#569450' },
                { cx: 40, cy: 58, rx: 13, ry: 6, rot: -55, col: '#477D43' },
                { cx: 82, cy: 32, rx: 14, ry: 7, rot: 28, col: '#5FA357' },
                { cx: 92, cy: 52, rx: 12, ry: 6, rot: 45, col: '#40703B' },
                { cx: 28, cy: 70, rx: 12, ry: 6, rot: -25, col: '#4F894A' },
                { cx: 104, cy: 66, rx: 12, ry: 6, rot: 30, col: '#4A8245' },
                { cx: 64, cy: 64, rx: 14, ry: 7, rot: -12, col: '#63A85A' },
                { cx: 74, cy: 84, rx: 13, ry: 6, rot: 18, col: '#3E6B39' },
                { cx: 52, cy: 86, rx: 13, ry: 6, rot: -20, col: '#497F44' },
                { cx: 64, cy: 106, rx: 12, ry: 6, rot: 8, col: '#355B31' },
              ].map((leaf, i) => (
                <ellipse
                  key={i}
                  cx={leaf.cx}
                  cy={leaf.cy}
                  rx={leaf.rx}
                  ry={leaf.ry}
                  fill={leaf.col}
                  transform={`rotate(${leaf.rot} ${leaf.cx} ${leaf.cy})`}
                />
              ))}
            </motion.g>

            {/* Terracotta Pot */}
            <path d="M35 134 L95 134 L86 206 C85 210, 45 210, 44 206 Z" fill="url(#terracottaPot)" />
            <rect
              x="31"
              y="124"
              width="68"
              height="12"
              rx="3"
              fill="#B35C34"
              stroke="rgba(255,215,175,0.16)"
              strokeWidth="0.8"
            />
            <ellipse cx="65" cy="124" rx="31" ry="4.5" fill="#2A1C15" />
          </svg>
        </motion.div>

        {/* ─── 5. HERO CENTERPIECE: Physical Open Laptop with Bright ACE Screen ── */}
        <motion.div
          style={{ x: parallaxX * 0.35, y: parallaxY * 0.25 }}
          className="absolute left-[18%] right-[12%] sm:left-[26%] sm:right-[19%] bottom-[38.5%] z-40"
        >
          {/* Ambient Screen Spill Illumination */}
          <div
            className="absolute -inset-4 rounded-3xl pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(255, 165, 90, 0.24) 0%, rgba(255, 255, 255, 0.12) 45%, transparent 72%)',
              filter: 'blur(18px)',
            }}
          />

          {/* Laptop Upper Display Lid */}
          <div className="relative mx-auto w-[92%] aspect-[16/10.3] bg-[#16171B] rounded-t-xl sm:rounded-t-2xl p-[5px] sm:p-[7px] border border-white/20 shadow-[0_-4px_28px_rgba(255,155,70,0.18),0_12px_25px_rgba(0,0,0,0.65)]">
            {/* Webcam Notch / Dot */}
            <div className="absolute top-[2px] sm:top-[3px] left-1/2 -translate-x-1/2 flex items-center gap-1 z-20">
              <span className="w-1 h-1 rounded-full bg-gray-600" />
              <span className="w-[3px] h-[3px] rounded-full bg-[#57C76F]/70" />
            </div>

            {/* Bright Live ACE Dashboard Retina Display */}
            <div className="relative w-full h-full rounded-[6px] sm:rounded-[9px] overflow-hidden bg-white shadow-inner">
              <LaptopDashboardScreen />

              {/* Subtle Physical Diagonal Glass Screen Reflection */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'linear-gradient(125deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.03) 34%, transparent 52%)',
                }}
              />
            </div>
          </div>

          {/* Aluminum Hinge Bar */}
          <div className="mx-auto w-[92%] h-[3px] sm:h-[4px] bg-gradient-to-r from-[#2D2F36] via-[#4D515B] to-[#2D2F36]" />

          {/* Perspective Lower Keyboard Deck Seated on Wooden Desk */}
          <div
            className="mx-auto w-[104%] h-7 sm:h-9 bg-gradient-to-b from-[#2B2D33] to-[#1A1B1F] rounded-b-lg sm:rounded-b-xl border-x border-b border-white/15 shadow-[0_10px_18px_rgba(0,0,0,0.85)] relative flex flex-col items-center justify-center px-4 sm:px-6"
            style={{
              transform: 'perspective(480px) rotateX(46deg)',
              transformOrigin: 'top center',
            }}
          >
            {/* Subtle Key Rows */}
            <div className="w-[82%] space-y-[2px] opacity-40">
              <div className="h-[2px] bg-white/40 rounded-sm" />
              <div className="h-[2px] bg-white/35 rounded-sm" />
              <div className="h-[2px] bg-white/35 rounded-sm" />
            </div>
            {/* Precision Trackpad */}
            <div className="w-[26%] h-[7px] sm:h-[9px] mt-[3px] rounded-[3px] bg-white/10 border border-white/15" />
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
