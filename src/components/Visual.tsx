// Learn-screen visuals (SPEC-ui "Learn screen visuals"). Still until Buddy explains; then animate ~3s.
import type { VisualId } from '../content/types';

const CSS = `
.vis * { transform-box: fill-box; transform-origin: center; }
.vis .anim-only { opacity: 0; }
.vis.on .anim-only { animation: v-fade-in 600ms ease-out both; }
.vis.on .anim-only.d1 { animation-delay: 300ms; } .vis.on .anim-only.d2 { animation-delay: 700ms; }
.vis.on .anim-only.d3 { animation-delay: 1100ms; } .vis.on .anim-only.d4 { animation-delay: 1500ms; }
.vis.on .sparkle { animation: v-sparkle 700ms ease-in-out 4 alternate; }
.vis.on .sparkle:nth-child(2n) { animation-delay: 200ms; }
.vis.on .fan { transform-origin: 0 50%; transform-box: fill-box; animation: v-fan 1.4s ease-out both; }
.vis.on .bounce { animation: v-bounce 600ms ease-in-out 4 alternate; }
.vis.on .drop-blue { animation: v-drop 2.4s ease-in both; }
.vis.on .red-arrive { animation: v-fade-in 800ms ease-out 1.8s both; }
.vis.on .half-left { animation: v-glow 1.4s ease-in-out both; }
.vis.on .half-right { animation: v-glow 1.4s ease-in-out 1.4s both; }
@keyframes v-fade-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes v-sparkle { from { opacity: 0.35; transform: scale(0.8); } to { opacity: 1; transform: scale(1.35); } }
@keyframes v-fan { from { transform: scaleY(0.15); } to { transform: scaleY(1); } }
@keyframes v-bounce { from { transform: translate(0, 0); } to { transform: translate(3px, -4px); } }
@keyframes v-drop { 0% { opacity: 1; } 100% { opacity: 0; transform: translateY(26px); } }
@keyframes v-glow { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
@media (prefers-reduced-motion: reduce) { .vis.on .anim-only { opacity: 1; } }
`;

const LABEL: Record<VisualId, string> = {
  prism: 'A beam of white light enters a prism and fans out into seven colours.',
  'dust-beam': 'A sunbeam comes through a window. Dust specks in the beam bounce light in every direction, so you can see the beam.',
  'sky-scatter':
    'Sunlight enters the air. Tiny air particles bounce blue light in every direction, so blue reaches your eyes from all over the sky. Red light mostly goes straight on.',
  'sunset-path':
    'At noon sunlight takes a short path through the air. At sunset it takes a long path, so blue is scattered away and mostly red reaches you.',
  'cloud-space': 'Big cloud droplets scatter all colours, so clouds look white. Above the air, space has nothing to scatter light, so it looks black.',
};

const T = { fill: '#0F2A5C', fontSize: 17, fontWeight: 700 } as const;

function Arrowhead({ id, color }: { id: string; color: string }) {
  return (
    <marker id={id} viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto-start-reverse">
      <path d="M0 0 L10 5 L0 10 Z" fill={color} />
    </marker>
  );
}

function Sun({ cx, cy, r = 26 }: { cx: number; cy: number; r?: number }) {
  const rays = [0, 45, 90, 135, 180, 225, 270, 315];
  return (
    <g>
      <g stroke="#F5C84C" strokeWidth="3" strokeLinecap="round">
        {rays.map((a) => {
          const rad = (a * Math.PI) / 180;
          const x1 = cx + Math.cos(rad) * (r + 10);
          const y1 = cy + Math.sin(rad) * (r + 10);
          const x2 = cx + Math.cos(rad) * (r + 16);
          const y2 = cy + Math.sin(rad) * (r + 16);
          return <path key={a} d={`M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}`} />;
        })}
      </g>
      <circle cx={cx} cy={cy} r={r} fill="#FFD86B" />
    </g>
  );
}

const RAINBOW = ['#E5484D', '#F2853B', '#F5C84C', '#3DAA5C', '#2F6FE4', '#4B3FC4', '#8B4FD8'];

function Prism() {
  return (
    <>
      <path d="M20 132 L148 124" stroke="#FFF1C2" strokeWidth="16" strokeLinecap="round" />
      <path d="M20 132 L148 124" stroke="#F7D979" strokeWidth="4" strokeLinecap="round" />
      <g className="fan">
        {RAINBOW.map((c, i) => (
          <path key={c} d={`M196 128 L336 ${70 + i * 19}`} stroke={c} strokeWidth="7" strokeLinecap="round" />
        ))}
      </g>
      <path d="M170 56 L226 176 L114 176 Z" fill="#E3F0FF" stroke="#8DB6F0" strokeWidth="4" strokeLinejoin="round" opacity="0.95" />
      <path d="M148 124 L196 128" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" opacity="0.9" />
      <g {...T}>
        <text x="14" y="104">White light</text>
        <text x="130" y="210">Prism</text>
        <text x="240" y="232" fill="#4A5F85" fontWeight="600">7 colours</text>
      </g>
    </>
  );
}

function DustBeam() {
  const specks: [number, number, number][] = [
    [120, 92, 4], [146, 118, 3], [168, 104, 5], [182, 140, 3.5], [204, 132, 4], [212, 164, 3], [236, 160, 5], [252, 186, 3.5], [140, 150, 3], [196, 178, 3], [270, 204, 4],
  ];
  return (
    <>
      <rect x="22" y="18" width="80" height="80" rx="10" fill="#FFFFFF" stroke="#0F2A5C" strokeWidth="3" />
      <path d="M62 18 V98 M22 58 H102" stroke="#0F2A5C" strokeWidth="3" />
      <path d="M70 70 L102 44 L322 214 L238 236 Z" fill="#FFE9A8" opacity="0.75" />
      <g fill="#B08A4E">
        {specks.map(([x, y, r], i) => (
          <circle key={i} className="sparkle" cx={x} cy={y} r={r} />
        ))}
      </g>
      <g fill="none" stroke="#2F6FE4" strokeWidth="3.5" strokeLinecap="round" markerEnd="url(#ah-db)">
        <path className="anim-only d1" d="M168 104 L150 76" />
        <path className="anim-only d2" d="M204 132 L232 112" />
        <path className="anim-only d3" d="M236 160 L222 196" />
        <path className="anim-only d4" d="M146 118 L120 128" />
      </g>
      <path d="M40 236 H330" stroke="#C7DDF7" strokeWidth="4" strokeLinecap="round" />
      <g {...T}>
        <text x="120" y="34">Sunbeam</text>
        <text x="250" y="110" fill="#4A5F85" fontWeight="600">Dust</text>
      </g>
    </>
  );
}

function SkyScatter() {
  // Copied from design/Learn.dc.html, plus extra arrows that appear when Buddy explains.
  return (
    <>
      <g stroke="#F5C84C" strokeWidth="3" strokeLinecap="round">
        <path d="M44 8 L44 2" /><path d="M44 80 L44 86" /><path d="M8 44 L2 44" /><path d="M80 44 L86 44" />
        <path d="M18 18 L13 13" /><path d="M70 70 L75 75" /><path d="M70 18 L75 13" /><path d="M18 70 L13 75" />
      </g>
      <circle cx="44" cy="44" r="26" fill="#FFD86B" />
      <path d="M68 60 L164 120" stroke="#FFF1C2" strokeWidth="16" strokeLinecap="round" />
      <path d="M68 60 L164 120" stroke="#F7D979" strokeWidth="4" strokeLinecap="round" />
      <path d="M204 148 L334 214" stroke="#F2B8A6" strokeWidth="5" strokeLinecap="round" strokeDasharray="2 9" />
      <g fill="none" stroke="#2F6FE4" strokeWidth="4" strokeLinecap="round" markerEnd="url(#ah)">
        <path d="M182 104 L182 62" />
        <path d="M204 116 L246 90" />
        <path d="M212 134 L262 140" />
        <path d="M158 112 L124 86" />
        <path d="M154 142 L114 156" />
        <path d="M164 160 L102 202" />
        <path d="M196 160 L214 196" />
      </g>
      <g fill="none" stroke="#2F6FE4" strokeWidth="3.5" strokeLinecap="round" markerEnd="url(#ah)" opacity="0.8">
        <path className="anim-only d1" d="M250 84 L290 70" />
        <path className="anim-only d1" d="M120 80 L100 50" />
        <path className="anim-only d2" d="M268 142 L310 120" />
        <path className="anim-only d2" d="M110 158 L80 140" />
        <path className="anim-only d3" d="M290 70 L318 40" />
        <path className="anim-only d3" d="M100 204 L76 196" />
        <path className="anim-only d4" d="M216 198 L250 222" />
        <path className="anim-only d4" d="M182 60 L200 22" />
      </g>
      <g fill="#7F97C2">
        <circle cx="176" cy="124" r="7" /><circle cx="191" cy="137" r="5" /><circle cx="170" cy="145" r="6" />
        <circle cx="187" cy="113" r="4" /><circle cx="200" cy="125" r="6" /><circle cx="162" cy="131" r="4" /><circle cx="196" cy="151" r="4" />
      </g>
      <path d="M40 214 Q64 194 88 214 Q64 234 40 214 Z" fill="#FFFFFF" stroke="#0F2A5C" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="64" cy="214" r="7.5" fill="#0F2A5C" />
      <circle cx="66.5" cy="211.5" r="2.2" fill="#FFFFFF" />
      <g {...T}>
        <text x="82" y="26">Sunlight</text>
        <text x="216" y="34">Blue bounces</text>
        <text x="216" y="54">every way</text>
        <text x="46" y="246">You</text>
        <text x="214" y="242" fill="#4A5F85" fontWeight="600">Red goes on</text>
      </g>
    </>
  );
}

function SunsetPath() {
  return (
    <>
      {/* atmosphere band and Earth */}
      <path d="M-20 250 Q175 40 370 250" fill="#D6E8FF" />
      <path d="M20 250 Q175 110 330 250" fill="#7FB36A" />
      <circle cx="175" cy="146" r="5" fill="#0F2A5C" />
      {/* noon: sun overhead, short path */}
      <Sun cx={175} cy={30} r={16} />
      <path d="M175 52 L175 136" stroke="#F7D979" strokeWidth="4" strokeLinecap="round" />
      {/* sunset: sun at the horizon, long path through the air */}
      <Sun cx={36} cy={170} r={16} />
      <path d="M58 168 L104 160" stroke="#F7D979" strokeWidth="4" strokeLinecap="round" />
      <path d="M104 160 L165 148" stroke="#F2B8A6" strokeWidth="4" strokeLinecap="round" />
      <path className="red-arrive anim-only" d="M104 160 L165 148" stroke="#E5484D" strokeWidth="5" strokeLinecap="round" markerEnd="url(#ah-red)" />
      <g fill="#2F6FE4">
        <circle className="drop-blue" cx="78" cy="164" r="4" />
        <circle className="drop-blue" cx="96" cy="161" r="4" style={{ animationDelay: '300ms' }} />
        <circle className="drop-blue" cx="116" cy="158" r="4" style={{ animationDelay: '600ms' }} />
        <circle className="drop-blue" cx="136" cy="154" r="4" style={{ animationDelay: '900ms' }} />
      </g>
      <g {...T}>
        <text x="196" y="34">Noon: short path</text>
        <text x="8" y="140">Sunset: long path</text>
        <text x="190" y="152" fill="#4A5F85" fontWeight="600">You</text>
      </g>
    </>
  );
}

function CloudSpace() {
  return (
    <>
      <g className="half-left">
        <rect x="8" y="10" width="160" height="230" rx="20" fill="#EAF4FF" />
        <path d="M44 120 Q44 92 72 94 Q80 70 106 78 Q130 70 136 96 Q158 98 154 122 Q152 140 130 140 L62 140 Q44 140 44 120 Z" fill="#FFFFFF" stroke="#8DB6F0" strokeWidth="3" />
        <g stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round">
          <path d="M98 150 L98 190" /><path d="M70 146 L52 180" /><path d="M126 146 L144 180" /><path d="M60 98 L36 80" /><path d="M136 88 L158 70" />
        </g>
        <g stroke="#C7DDF7" strokeWidth="2" strokeLinecap="round">
          <path d="M98 150 L98 190" /><path d="M70 146 L52 180" /><path d="M126 146 L144 180" />
        </g>
        <text x="30" y="224" {...T}>All colours</text>
      </g>
      <g className="half-right">
        <rect x="182" y="10" width="160" height="230" rx="20" fill="#0F1630" />
        <rect x="182" y="150" width="160" height="90" rx="0" fill="#8DB6F0" />
        <path d="M182 150 Q262 128 342 150 L342 240 L182 240 Z" fill="#5E95E8" />
        <rect x="182" y="226" width="160" height="14" fill="#7FB36A" />
        <g fill="#FFFFFF">
          <circle cx="210" cy="40" r="2" /><circle cx="300" cy="30" r="2.5" /><circle cx="260" cy="70" r="1.8" /><circle cx="320" cy="96" r="2" /><circle cx="226" cy="104" r="1.6" />
        </g>
        <text x="236" y="58" fill="#FFFFFF" fontSize="17" fontWeight="700">Space</text>
        <text x="226" y="200" fill="#0F2A5C" fontSize="17" fontWeight="700">Air</text>
      </g>
    </>
  );
}

const DRAW: Record<VisualId, () => JSX.Element> = {
  prism: Prism,
  'dust-beam': DustBeam,
  'sky-scatter': SkyScatter,
  'sunset-path': SunsetPath,
  'cloud-space': CloudSpace,
};

export function Visual({ id, animate, height }: { id: VisualId; animate: boolean; height?: number }) {
  const Draw = DRAW[id];
  return (
    <div className="visual-box" style={height ? { height } : undefined}>
      <style>{CSS}</style>
      <svg
        key={animate ? 'on' : 'off'}
        className={`vis${animate ? ' on' : ''}`}
        width="350"
        height="250"
        viewBox="0 0 350 250"
        role="img"
        aria-label={LABEL[id]}
        style={{ display: 'block', fontFamily: "'Baloo 2', system-ui, sans-serif", overflow: 'hidden' }}
      >
        <defs>
          <Arrowhead id="ah" color="#2F6FE4" />
          <Arrowhead id="ah-db" color="#2F6FE4" />
          <Arrowhead id="ah-red" color="#E5484D" />
        </defs>
        <Draw />
      </svg>
    </div>
  );
}
