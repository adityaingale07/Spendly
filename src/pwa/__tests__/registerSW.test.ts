import { describe, expect, it, vi } from 'vitest';
import { registerServiceWorker } from '@/pwa/registerSW';

describe('registerServiceWorker', () => {
  it('safely returns without throwing when navigator.serviceWorker is unavailable in test env', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(() => registerServiceWorker()).not.toThrow();
    warnSpy.mockRestore();
  });
});
