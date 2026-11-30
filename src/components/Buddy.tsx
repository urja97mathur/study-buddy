// Buddy, ported 1:1 from design/Buddy.dc.html. One SVG, parts shown per mood.
export type Mood = 'wave' | 'talk' | 'listen' | 'think' | 'happy' | 'encourage';

const HEAD: Partial<Record<Mood, string>> = {
  listen: 'rotate(8 110 150)',
  think: 'rotate(-10 110 150)',
  happy: 'translate(0 -4)',
};

const LABEL: Record<Mood, string> = {
  wave: 'Buddy waving hello',
  talk: 'Buddy talking',
  listen: 'Buddy listening, hand to ear',
  think: 'Buddy thinking, head tilted',
  happy: 'Buddy cheering',
  encourage: 'Buddy giving a thumbs up',
};

interface Props {
  mood: Mood;
  size?: number;
  pop?: boolean;
}

export function Buddy({ mood, size = 220, pop = false }: Props) {
  const on = (...moods: Mood[]) => moods.includes(mood);
  const h = Math.round((size * 260) / 220);
  return (
    <svg
      width={size}
      height={h}
      viewBox="0 0 220 260"
      role="img"
      aria-label={LABEL[mood]}
      className={pop ? 'buddy-pop' : undefined}
      style={{ display: 'block', overflow: 'visible', flex: 'none' }}
    >
      <ellipse cx="110" cy="252" rx="64" ry="8" fill="#DCE9FA" />
      <rect x="98" y="150" width="24" height="26" rx="8" fill="#B47A4E" />
      <path d="M62 198 Q62 172 88 168 L132 168 Q158 172 158 198 L164 244 Q164 252 156 252 L64 252 Q56 252 56 244 Z" fill="#2F6FE4" />
      <path d="M86 222 L134 222 L129 242 L91 242 Z" fill="#2559C4" />
      <path d="M90 168 Q110 186 130 168" fill="none" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />

      {on('wave', 'talk', 'listen', 'encourage') && (
        <g>
          <path d="M68 186 Q52 210 58 232" fill="none" stroke="#2F6FE4" strokeWidth="20" strokeLinecap="round" />
          <circle cx="59" cy="237" r="11" fill="#C68A5B" />
        </g>
      )}
      {on('think') && (
        <g>
          <path d="M152 186 Q168 210 162 232" fill="none" stroke="#2F6FE4" strokeWidth="20" strokeLinecap="round" />
          <circle cx="161" cy="237" r="11" fill="#C68A5B" />
        </g>
      )}

      <g transform={HEAD[mood] || 'translate(0 0)'}>
        <circle cx="52" cy="108" r="13" fill="#C68A5B" />
        <circle cx="168" cy="108" r="13" fill="#C68A5B" />
        <circle cx="110" cy="100" r="60" fill="#C68A5B" />
        <path d="M50 104 C44 52 80 30 114 32 C150 34 178 58 170 104 C164 84 148 70 126 70 C112 70 100 76 90 72 C74 68 58 82 50 104 Z" fill="#2B1D16" />
        <path d="M108 34 C104 18 120 10 128 22 C122 24 116 28 114 34 Z" fill="#2B1D16" />
        <ellipse cx="78" cy="124" rx="10" ry="6" fill="#E98C78" opacity="0.55" />
        <ellipse cx="142" cy="124" rx="10" ry="6" fill="#E98C78" opacity="0.55" />

        {on('wave', 'talk', 'listen', 'encourage', 'happy') && (
          <g fill="none" stroke="#2B1D16" strokeWidth="4" strokeLinecap="round">
            <path d="M80 90 Q88 85 96 89" />
            <path d="M124 89 Q132 85 140 90" />
          </g>
        )}
        {on('think') && (
          <g fill="none" stroke="#2B1D16" strokeWidth="4" strokeLinecap="round">
            <path d="M80 92 L96 91" />
            <path d="M124 84 Q132 77 141 83" />
          </g>
        )}

        {on('wave', 'talk', 'listen', 'encourage') && (
          <g>
            <ellipse cx="88" cy="106" rx="7.5" ry="9.5" fill="#0F2A5C" />
            <ellipse cx="132" cy="106" rx="7.5" ry="9.5" fill="#0F2A5C" />
            <circle cx="90.5" cy="102.5" r="2.6" fill="#FFFFFF" />
            <circle cx="134.5" cy="102.5" r="2.6" fill="#FFFFFF" />
          </g>
        )}
        {on('think') && (
          <g>
            <ellipse cx="92" cy="103" rx="7" ry="9" fill="#0F2A5C" />
            <ellipse cx="136" cy="103" rx="7" ry="9" fill="#0F2A5C" />
            <circle cx="95" cy="99" r="2.6" fill="#FFFFFF" />
            <circle cx="139" cy="99" r="2.6" fill="#FFFFFF" />
          </g>
        )}
        {on('happy') && (
          <g fill="none" stroke="#0F2A5C" strokeWidth="5" strokeLinecap="round">
            <path d="M80 108 Q88 97 96 108" />
            <path d="M124 108 Q132 97 140 108" />
          </g>
        )}

        {on('wave', 'encourage') && (
          <path d="M96 128 Q110 142 124 128" fill="none" stroke="#5A2320" strokeWidth="5" strokeLinecap="round" />
        )}
        {on('talk') && (
          <>
            {/* Mouth toggles open/closed ~4x per second while talking */}
            <g className="buddy-mouth-open">
              <ellipse cx="110" cy="132" rx="11" ry="9" fill="#5A2320" />
              <ellipse cx="110" cy="137" rx="6" ry="3.5" fill="#E2747A" />
            </g>
            <path className="buddy-mouth-closed" d="M98 130 Q110 138 122 130" fill="none" stroke="#5A2320" strokeWidth="5" strokeLinecap="round" />
          </>
        )}
        {on('listen') && <ellipse cx="110" cy="132" rx="5" ry="5.5" fill="#5A2320" />}
        {on('think') && <path d="M101 134 Q110 130 120 133" fill="none" stroke="#5A2320" strokeWidth="5" strokeLinecap="round" />}
        {on('happy') && (
          <g>
            <path d="M92 123 Q110 152 128 123 Z" fill="#5A2320" />
            <path d="M100 137 Q110 145 120 137 Q110 132 100 137 Z" fill="#E2747A" />
          </g>
        )}
      </g>

      {on('wave') && (
        <g className="buddy-wave-arm">
          <path d="M152 186 Q182 170 188 132" fill="none" stroke="#2F6FE4" strokeWidth="20" strokeLinecap="round" />
          <circle cx="190" cy="118" r="13" fill="#C68A5B" />
          <path d="M206 98 Q214 112 207 126" fill="none" stroke="#8DB6F0" strokeWidth="4" strokeLinecap="round" />
          <path d="M214 90 Q226 112 215 134" fill="none" stroke="#C7DDF7" strokeWidth="4" strokeLinecap="round" />
        </g>
      )}
      {on('talk') && (
        <g>
          <path d="M152 188 Q178 212 190 192" fill="none" stroke="#2F6FE4" strokeWidth="20" strokeLinecap="round" />
          <circle cx="194" cy="184" r="12" fill="#C68A5B" />
        </g>
      )}
      {on('listen') && (
        <g>
          <path d="M152 186 Q190 170 180 126" fill="none" stroke="#2F6FE4" strokeWidth="20" strokeLinecap="round" />
          <circle cx="179" cy="112" r="13" fill="#C68A5B" />
          <path d="M198 100 Q206 113 198 126" fill="none" stroke="#8DB6F0" strokeWidth="4" strokeLinecap="round" />
          <path d="M207 92 Q219 113 207 134" fill="none" stroke="#C7DDF7" strokeWidth="4" strokeLinecap="round" />
        </g>
      )}
      {on('think') && (
        <g>
          <path d="M68 188 Q80 202 100 178" fill="none" stroke="#2F6FE4" strokeWidth="20" strokeLinecap="round" />
          <circle cx="106" cy="168" r="12" fill="#C68A5B" />
          <g className="buddy-think-dots">
            <circle cx="168" cy="38" r="5" fill="#C7DDF7" />
            <circle cx="183" cy="24" r="7" fill="#A9C9F3" />
            <circle cx="203" cy="11" r="9" fill="#8DB6F0" />
          </g>
        </g>
      )}
      {on('happy') && (
        <g>
          <path d="M68 186 Q40 168 32 134" fill="none" stroke="#2F6FE4" strokeWidth="20" strokeLinecap="round" />
          <circle cx="30" cy="120" r="13" fill="#C68A5B" />
          <path d="M152 186 Q180 168 188 134" fill="none" stroke="#2F6FE4" strokeWidth="20" strokeLinecap="round" />
          <circle cx="190" cy="120" r="13" fill="#C68A5B" />
          <path d="M30 70 L33 79 L42 82 L33 85 L30 94 L27 85 L18 82 L27 79 Z" fill="#8DB6F0" />
          <path d="M196 58 L198.5 65.5 L206 68 L198.5 70.5 L196 78 L193.5 70.5 L186 68 L193.5 65.5 Z" fill="#8DB6F0" />
        </g>
      )}
      {on('encourage') && (
        <g>
          <path d="M152 188 Q184 204 178 168" fill="none" stroke="#2F6FE4" strokeWidth="20" strokeLinecap="round" />
          <rect x="166" y="146" width="24" height="24" rx="9" fill="#C68A5B" />
          <rect x="171" y="128" width="10" height="22" rx="5" fill="#C68A5B" />
        </g>
      )}
    </svg>
  );
}
