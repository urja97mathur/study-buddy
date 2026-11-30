// Dev-only page (/#gallery): Buddy's six moods and the mic button states, for visual checks.
import { Buddy, type Mood } from '../components/Buddy';
import { MicButton, type MicState } from '../components/MicButton';
import { Bubble } from '../components/Shell';

const MOODS: Mood[] = ['wave', 'talk', 'listen', 'think', 'happy', 'encourage'];
const STATES: MicState[] = ['idle', 'listening', 'processing', 'disabled'];
const labels = { mic: 'Tap to speak', micStop: 'Stop', keyboard: 'Type', placeholder: 'Type here', send: 'Send' };

export function Gallery() {
  return (
    <div style={{ padding: 16, overflowY: 'auto', height: '100%' }}>
      <h1 style={{ fontSize: 28, fontWeight: 800 }}>Buddy</h1>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
        {MOODS.map((m) => (
          <div key={m} style={{ background: 'var(--sky-50)', borderRadius: 20, padding: 8, textAlign: 'center' }}>
            <Buddy mood={m} size={110} />
            <p style={{ fontWeight: 700 }}>{m}</p>
          </div>
        ))}
      </div>
      <h1 style={{ fontSize: 28, fontWeight: 800, marginTop: 16 }}>Bubbles</h1>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20, padding: '8px 0' }}>
        <Bubble variant="top" text="What's your name?" onHear={() => {}} hearLabel="Hear it" />
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, width: '100%' }}>
          <Buddy mood="listen" size={96} />
          <Bubble variant="side" text="So why does blue bounce more?" onHear={() => {}} hearLabel="Hear it" />
        </div>
      </div>
      <h1 style={{ fontSize: 28, fontWeight: 800, marginTop: 16 }}>Mic</h1>
      {STATES.map((s) => (
        <MicButton key={s} state={s} caption={s} labels={labels} showKeyboard={s === 'idle'} />
      ))}
    </div>
  );
}
