import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { computeTypingMetrics } from '../lib/typingEngine';
import { trackHome } from '../lib/homeContent';

const sample =
  'Typing is a useful skill in the digital world. Keep your eyes on the words and let your fingers find a steady rhythm. Take a short break between rounds. Try to make fewer mistakes before you aim for a faster pace. '.repeat(
    12,
  );

export default function QuickTest({ guest }) {
  const [seconds, setSeconds] = useState(15);
  const [start, setStart] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [text, setText] = useState('');
  const field = useRef(null);
  const done = elapsed >= seconds;
  useEffect(() => {
    if (start === null || done) return;
    const timer = setInterval(() => {
      const t = (performance.now() - start) / 1000;
      setElapsed(Math.min(seconds, t));
      if (t >= seconds) {
        clearInterval(timer);
        trackHome('quick_test_completed');
      }
    }, 150);
    return () => clearInterval(timer);
  }, [start, seconds, done]);
  function reset(run) {
    setElapsed(0);
    setText('');
    setStart(run ? performance.now() : null);
    if (run) requestAnimationFrame(() => field.current?.focus());
  }
  let correct = 0;
  for (let i = 0; i < text.length; i++) if (text[i] === sample[i]) correct++;
  const { wpm, accuracy } = computeTypingMetrics(
    correct,
    text.length,
    Math.max(1, elapsed),
  );
  const offset = Math.floor(text.length / 55) * 55;
  return (
    <div className="zt-test zt-box">
      <div className="zt-row">
        <h2>Quick Typing Test</h2>
        <select
          aria-label="Test duration"
          value={seconds}
          onChange={(e) => {
            reset(false);
            setSeconds(Number(e.target.value));
          }}
        >
          {[15, 30, 60].map((t) => (
            <option value={t} key={t}>
              {t} seconds
            </option>
          ))}
        </select>
        <strong>
          {wpm} WPM&emsp; {text.length ? accuracy : 100}% accuracy&emsp;{' '}
          {Math.ceil(seconds - elapsed)}s left
        </strong>
        <button className="zt-btn" onClick={() => reset(true)}>
          {done ? 'Practice Again' : start === null ? 'Start Test' : 'Restart'}
        </button>
      </div>
      <progress aria-label="Time elapsed" value={elapsed} max={seconds} />
      {done ? (
        <div role="status">
          Finished in {seconds}s · {correct} correct · {text.length - correct}{' '}
          incorrect&emsp;<Link to="/practice">Open Full Practice</Link>&emsp;
          {guest && <Link to="/enroll">Student Enrollment</Link>}
        </div>
      ) : (
        <div className="zt-input">
          <p>
            {sample
              .slice(offset, offset + 110)
              .split('')
              .map((c, i) => {
                const n = i + offset;
                return (
                  <span
                    key={n}
                    className={
                      n === text.length
                        ? 'cursor'
                        : n > text.length
                          ? ''
                          : text[n] === c
                            ? 'right'
                            : 'wrong'
                    }
                  >
                    {c}
                  </span>
                );
              })}
          </p>
          <input
            ref={field}
            aria-label="Type the passage"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder="Type here to begin…"
            value={text}
            maxLength={sample.length}
            onPaste={(e) => e.preventDefault()}
            onChange={(e) => {
              if (start !== null && performance.now() - start >= seconds * 1000)
                return;
              if (start === null) setStart(performance.now());
              setText(e.target.value);
            }}
          />
        </div>
      )}
    </div>
  );
}
