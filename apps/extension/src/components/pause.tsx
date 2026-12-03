import { type Challenge, checkTyping, newChallenge, PAUSE_OPTIONS_MS } from "@undoom/engine";
import { type ChangeEvent, useEffect, useState } from "react";
import { formatCountdown, formatMinutes } from "@/lib/format";

type Step =
  | { kind: "choose" }
  | { kind: "wait"; durationMs: number; challenge: Challenge; endsAt: number }
  | { kind: "type"; durationMs: number; challenge: Challenge };

/** Pick a length, keep the page in view through the wait, then type the text without pasting. */
export function PauseChallenge(props: { title: string; pausesToday: number; onPause: (durationMs: number) => void }) {
  const [step, setStep] = useState<Step>({ kind: "choose" });
  const [typed, setTyped] = useState("");
  const [typo, setTypo] = useState(false);
  const [now, setNow] = useState(Date.now);

  // Leaving the page starts over, so the wait can't run in the background.
  useEffect(() => {
    const restart = () => {
      setStep({ kind: "choose" });
      setTyped("");
      setTypo(false);
    };
    const onVisibility = () => document.hidden && restart();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", restart);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", restart);
    };
  }, []);

  useEffect(() => {
    if (step.kind !== "wait") return;
    const timer = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= step.endsAt) setStep({ kind: "type", durationMs: step.durationMs, challenge: step.challenge });
    }, 250);
    return () => clearInterval(timer);
  }, [step]);

  function choose(durationMs: number) {
    const challenge = newChallenge(props.pausesToday);
    setNow(Date.now());
    setStep({ kind: "wait", durationMs, challenge, endsAt: Date.now() + challenge.waitMs });
  }

  function type(event: ChangeEvent<HTMLInputElement>) {
    if (step.kind !== "type") return;
    const value = event.target.value;
    // One character per keystroke; anything bigger is a paste, drop or autofill.
    if (value.length > typed.length + 1) return;
    const result = checkTyping(step.challenge, value);
    if (result === "done") return props.onPause(step.durationMs);
    setTypo(result === "typo");
    setTyped(result === "typo" ? "" : value);
  }

  const block = (event: { preventDefault: () => void }) => event.preventDefault();

  return (
    <div className="pause-challenge">
      <h2>{props.title}</h2>
      <p className="muted">Usage during the pause doesn't count. A fresh session starts when it ends.</p>
      {step.kind === "choose" && (
        <div className="presets">
          {PAUSE_OPTIONS_MS.map((ms) => (
            <button key={ms} type="button" onClick={() => choose(ms)}>
              {formatMinutes(ms)}
            </button>
          ))}
        </div>
      )}
      {step.kind === "wait" && (
        <p>
          Stay on this page for <strong className="count">{formatCountdown(step.endsAt - now)}</strong>. Leaving it starts over.
        </p>
      )}
      {step.kind === "type" && (
        <>
          <p className="muted small">Type this to pause for {formatMinutes(step.durationMs)}. Spaces are optional.</p>
          <code className="challenge-text">{step.challenge.text}</code>
          <input
            className="full"
            aria-label="Type the text above"
            autoFocus
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            value={typed}
            onChange={type}
            onPaste={block}
            onDrop={block}
          />
          <p className="muted small">
            {typed.replaceAll(" ", "").length} / {step.challenge.text.replaceAll(" ", "").length}
          </p>
          {typo && <p className="error">Typo. Start again from the beginning.</p>}
        </>
      )}
    </div>
  );
}
