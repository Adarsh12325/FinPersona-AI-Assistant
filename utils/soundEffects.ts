// A simple sound utility using the Web Audio API to avoid adding audio files.

// Create a single AudioContext instance to be reused.
let audioContext: AudioContext | null = null;

const getAudioContext = () => {
  if (!audioContext) {
    // Check if the window object is available
    if (typeof window !== 'undefined') {
      audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
  }
  return audioContext;
};

const playSound = (frequency: number, duration: number, type: OscillatorType) => {
  const context = getAudioContext();
  if (!context) return;

  // Create an oscillator and a gain node.
  const oscillator = context.createOscillator();
  const gainNode = context.createGain();

  // Connect the oscillator to the gain node and the gain node to the destination.
  oscillator.connect(gainNode);
  gainNode.connect(context.destination);

  // Configure the oscillator.
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, context.currentTime);

  // Configure the gain to create a short fade-out envelope to avoid clicks.
  gainNode.gain.setValueAtTime(0.3, context.currentTime); // Start with some volume
  gainNode.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration);

  // Start and stop the oscillator.
  oscillator.start(context.currentTime);
  oscillator.stop(context.currentTime + duration);
};

export const playSendSound = () => {
  playSound(600, 0.1, 'triangle');
};

export const playReceiveSound = () => {
  playSound(440, 0.15, 'sine');
};

export const playClickSound = () => {
  playSound(800, 0.05, 'triangle');
};
