import { WORDMARK_BOX, WORDMARK_LETTERS } from '@/lib/wordmarkLetters';

/** The three light copies of every letter (colours in globals.css). */
const GHOSTS = ['a', 'b', 'c'] as const;
const pct = (v: number) => `${((v / WORDMARK_BOX.width) * 100).toFixed(3)}%`;

function Glyph({ letter }: { letter: (typeof WORDMARK_LETTERS)[number] }) {
  return (
    <svg viewBox={`${letter.x} 0 ${letter.width} ${WORDMARK_BOX.height}`} preserveAspectRatio="none">
      <path d={letter.d} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}

/** "TRANSITION" in the logo's own lettering, each letter ready for the Exposure effect (./exposure.ts). */
export default function HeroTitle({ ref }: { ref: React.Ref<HTMLSpanElement> }) {
  return (
    <span ref={ref} aria-hidden="true" dir="ltr" className="exposure">
      {WORDMARK_LETTERS.map((letter, i) => (
        <span key={i} data-letter className="exposure-letter" style={{ left: pct(letter.x), width: pct(letter.width) }}>
          <span data-core className="exposure-core">
            <Glyph letter={letter} />
          </span>
          {GHOSTS.map((g) => (
            <span key={g} data-ghost className={`exposure-ghost exposure-ghost--${g}`}>
              <Glyph letter={letter} />
            </span>
          ))}
        </span>
      ))}
    </span>
  );
}
