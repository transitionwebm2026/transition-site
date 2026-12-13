/**
 * "Scroll down"-type hint: the words, and a bouncing arrow pointing down under them (client: every such hint gets
 * one, so visitors see there is more below). Same look as the hero's cue.
 */
export default function ScrollCue({ label, className = '' }: { label: string; className?: string }) {
  return (
    <div className={`flex flex-col items-center gap-1.5 text-center ${className}`}>
      <span className="font-mono text-[11px] tracking-[0.22em] text-ink/85 uppercase">{label}</span>
      <svg aria-hidden="true" viewBox="0 0 24 24" className="scroll-arrow size-5 text-amber">
        <path d="M12 4v15M6 13.5l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
