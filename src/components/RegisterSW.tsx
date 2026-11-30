'use client';
import { useEffect } from 'react';
import { withBase } from '@/lib/base-path';

export default function RegisterSW() {
  useEffect(() => {
    if (!('serviceWorker' in navigator) || process.env.NODE_ENV !== 'production') return;
    navigator.serviceWorker.register(withBase('/sw.js'), { scope: withBase('/') }).catch(() => { /* офлайн-режим просто не включится */ });
  }, []);
  return null;
}
