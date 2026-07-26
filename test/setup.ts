import '@testing-library/jest-dom';

// Web Audio API のモック
class AudioContextMock {
  state = 'suspended';
  createOscillator() {
    return {
      type: 'sine',
      connect: () => {},
      start: () => {},
      stop: () => {},
      frequency: { value: 440 },
    };
  }
  createGain() {
    return {
      connect: () => {},
      gain: {
        setValueAtTime: () => {},
        exponentialRampToValueAtTime: () => {},
        linearRampToValueAtTime: () => {},
      },
    };
  }
  resume() {
    this.state = 'running';
    return Promise.resolve();
  }
  close() {
    return Promise.resolve();
  }
  destination = {};
}

(globalThis as any).AudioContext = AudioContextMock as any;
(globalThis as any).webkitAudioContext = AudioContextMock as any;

// requestAnimationFrame のモック
(globalThis as any).requestAnimationFrame = (callback: FrameRequestCallback) => {
  return setTimeout(() => callback(Date.now()), 16) as any;
};
(globalThis as any).cancelAnimationFrame = (id: number) => {
  clearTimeout(id);
};
