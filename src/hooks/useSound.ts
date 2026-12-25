import { useCallback, useEffect, useRef } from 'react';

/**
 * Tiny synthesized operation sounds. No audio files, no BGM, no narration.
 * The AudioContext is created lazily on the first user gesture.
 */
export function useSound(enabled: boolean) {
  const enabledRef = useRef(enabled);
  const ctxRef = useRef<AudioContext | null>(null);
  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);

  const getCtx = useCallback(() => {
    if (!enabledRef.current) return null;
    try {
      if (!ctxRef.current) {
        const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return null;
        ctxRef.current = new Ctor();
      }
      if (ctxRef.current.state === 'suspended') void ctxRef.current.resume();
      return ctxRef.current;
    } catch {
      return null;
    }
  }, []);

  const tone = useCallback((freq: number, dur: number, type: OscillatorType, gain: number, delay = 0) => {
    const ctx = getCtx();
    if (!ctx) return;
    try {
      const t = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0001, gain), t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.04);
    } catch {
      // audio is optional; ignore
    }
  }, [getCtx]);

  const click = useCallback(() => tone(420, 0.05, 'square', 0.018), [tone]);
  const lever = useCallback(() => {
    tone(130, 0.16, 'sawtooth', 0.03);
    tone(170, 0.12, 'square', 0.02, 0.11);
  }, [tone]);
  const tick = useCallback(() => tone(1100, 0.028, 'square', 0.012), [tone]);
  const reveal = useCallback(() => {
    tone(520, 0.09, 'triangle', 0.028);
    tone(760, 0.14, 'triangle', 0.028, 0.08);
  }, [tone]);
  const hidden = useCallback(() => {
    tone(90, 0.24, 'sawtooth', 0.035);
    tone(180, 0.28, 'sawtooth', 0.025, 0.08);
    tone(300, 0.32, 'triangle', 0.025, 0.19);
  }, [tone]);

  useEffect(() => () => {
    try { void ctxRef.current?.close(); } catch { /* ignore */ }
  }, []);

  return { click, lever, tick, reveal, hidden };
}
