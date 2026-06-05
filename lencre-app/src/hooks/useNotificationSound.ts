'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const STORAGE_KEY = 'lencre-admin-notif-muted';

let audioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (audioContext) return audioContext;
  const Ctor = (window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext) as typeof AudioContext | undefined;
  if (!Ctor) return null;
  audioContext = new Ctor();
  return audioContext;
}

function readMuted(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function writeMuted(muted: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, muted ? '1' : '0');
  } catch {
    // ignore
  }
}

export function useNotificationSound() {
  const [muted, setMutedState] = useState<boolean>(false);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    setMutedState(readMuted());
  }, []);

  const playTone = useCallback(
    (ctx: AudioContext, freq: number, startTime: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(0.18, startTime + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.02);
    },
    []
  );

  const play = useCallback(() => {
    if (muted) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      const now = ctx.currentTime;
      playTone(ctx, 880, now, 0.12);
      playTone(ctx, 1320, now + 0.11, 0.18);
    } catch (err) {
      console.warn('Notification sound failed:', err);
    }
  }, [muted, playTone]);

  const setMuted = useCallback((value: boolean) => {
    setMutedState(value);
    writeMuted(value);
  }, []);

  const toggleMute = useCallback(() => {
    setMutedState((prev) => {
      const next = !prev;
      writeMuted(next);
      return next;
    });
  }, []);

  return { muted, setMuted, toggleMute, play };
}

export function useSoundOnCountIncrease(count: number, play: () => void) {
  const prevRef = useRef<number | null>(null);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (!initializedRef.current) {
      initializedRef.current = true;
      prevRef.current = count;
      return;
    }
    if (prevRef.current !== null && count > prevRef.current) {
      play();
    }
    prevRef.current = count;
  }, [count, play]);
}
