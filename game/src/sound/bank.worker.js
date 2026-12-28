// Computes the sound bank away from the main thread and hands the buffers over.
import { NAMES, make } from './bank.js';
onmessage = e => { for (const n of NAMES) { const b = make(n, e.data.sr); postMessage(b, b.ch.map(c => c.buffer)); } postMessage({ done: true }); };
