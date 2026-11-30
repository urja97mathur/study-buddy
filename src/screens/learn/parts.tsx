// Pieces shared by the Learn and Practise screens.
import type { ReactNode } from 'react';
import { Buddy, type Mood } from '../../components/Buddy';
import { TickIcon } from '../../components/icons';
import { t, type Lang } from '../../content';
import { useApp } from '../../app/AppContext';
import { useSpeaking } from '../../voice/speak';

/** Buddy's mood: listen while recording, think while checking, then any override, then talk while speaking. */
export function useLoopMood(v: { listening: boolean; processing: boolean }, override: Mood | null, idle: Mood = 'listen'): Mood {
  const speaking = useSpeaking();
  if (v.listening) return 'listen';
  if (v.processing) return 'think';
  if (override) return override;
  return speaking ? 'talk' : idle;
}

export function ProgressDots({ total, current, label }: { total: number; current: number; label: string }) {
  return (
    <div role="img" aria-label={label} style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 'none' }}>
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          style={{
            width: i === current ? 26 : 10,
            height: 10,
            borderRadius: 5,
            background: i <= current ? 'var(--blue-600)' : 'var(--sky-200)',
            transition: 'width 200ms ease',
          }}
        />
      ))}
    </div>
  );
}

/** The dashed "You're saying" box with the live transcript and caret. */
export function SayingBox({ final, interim, live, label }: { final: string; interim: string; live: boolean; label: string }) {
  if (!final && !interim) return null;
  return (
    <div
      style={{
        margin: '10px 20px 0',
        padding: '12px 18px 14px',
        borderRadius: 22,
        border: '2px dashed var(--rec-300)',
        background: 'var(--white)',
        display: 'flex',
        flexDirection: 'column',
        gap: 4,
        maxHeight: 132,
        overflowY: 'auto',
        flex: 'none',
      }}
    >
      <p style={{ fontSize: 17, fontWeight: 700, color: 'var(--rec-800)' }}>{label}</p>
      <p style={{ fontSize: 19, lineHeight: 1.4, fontWeight: 500 }} aria-live="polite">
        {final}
        {interim && <span style={{ color: 'var(--slate-500)', fontStyle: 'italic' }}> {interim}</span>}
        {live && (
          <span
            aria-hidden
            style={{ display: 'inline-block', width: 3, height: 20, marginLeft: 3, verticalAlign: -3, borderRadius: 2, background: 'var(--rec-600)', animation: 'caret 1s steps(1) infinite' }}
          />
        )}
      </p>
      <style>{'@keyframes caret { 50% { opacity: 0 } }'}</style>
    </div>
  );
}

/** Tiny footer line: AI check on / key not set. */
export function AiNote() {
  const { ai, lang } = useApp();
  return (
    <p className="note" style={{ flex: 'none', padding: '0 16px 10px', marginTop: -14 }}>
      {t(ai ? 'learn.aiOn' : 'learn.aiOff', lang)}
    </p>
  );
}

export function IdeaRow({ label, got, notYet, gotLabel, notYetLabel }: { label: string; got: boolean; notYet?: string; gotLabel: string; notYetLabel: string }) {
  if (got)
    return (
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
        <span role="img" aria-label={gotLabel} style={{ flex: 'none', width: 36, height: 36, borderRadius: 18, background: 'var(--blue-600)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <TickIcon />
        </span>
        <p style={{ margin: '4px 0 0', fontSize: 19, lineHeight: 1.3, fontWeight: 600 }}>{label}</p>
      </div>
    );
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, padding: 12, margin: '0 -12px', borderRadius: 20, background: 'var(--sky-50)' }}>
      <span role="img" aria-label={notYetLabel} style={{ flex: 'none', width: 36, height: 36, borderRadius: 18, border: '3px dashed var(--sky-300)', background: 'var(--white)' }} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginTop: 4 }}>
        <p style={{ fontSize: 19, lineHeight: 1.3, fontWeight: 600 }}>{label}</p>
        {notYet && <p style={{ fontSize: 17, lineHeight: 1.3, fontWeight: 500, color: 'var(--slate-600)' }}>{notYet}</p>}
      </div>
    </div>
  );
}

/** Question card: English (exam language) big, student's language underneath. */
export function QuestionCard({ en, local, lang, label, hearLabel, onHear, extra }: { en: string; local: string; lang: Lang; label: string; hearLabel: string; onHear: () => void; extra?: ReactNode }) {
  return (
    <div className="card" style={{ padding: '20px 20px 24px', boxShadow: '0 5px 0 var(--sky-100)', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <p style={{ fontSize: 18, fontWeight: 700, color: 'var(--blue-600)' }}>{label}</p>
        <button
          type="button"
          onClick={onHear}
          style={{ height: 44, padding: '0 14px', borderRadius: 22, border: 0, background: 'var(--sky-100)', display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 17, fontWeight: 600 }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2F6FE4" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M11 5 6 9H3v6h3l5 4z" />
            <path d="M15.5 8.5a5 5 0 0 1 0 7" />
            <path d="M18.5 5.5a9 9 0 0 1 0 13" />
          </svg>
          {hearLabel}
        </button>
      </div>
      <p lang="en" style={{ fontSize: en.length > 70 ? 24 : 28, lineHeight: 1.3, fontWeight: 700 }}>
        {en}
      </p>
      {lang !== 'en' && (
        <p lang={lang} style={{ fontSize: 18, lineHeight: 1.35, fontWeight: 500, color: 'var(--slate-600)' }}>
          {local}
        </p>
      )}
      {extra}
    </div>
  );
}

export function BuddyRow({ mood, size, children }: { mood: Mood; size: number; children: ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0 20px' }}>
      <div style={{ flex: 'none' }}>
        <Buddy mood={mood} size={size} />
      </div>
      {children}
    </div>
  );
}

let praiseCounter = 0;
/** Rotate praise variants across the session. */
export const nextPraise = () => praiseCounter++;
