// Pronunciation through the browser's built-in speech synthesis (free, works offline on most devices).
export function speak(text: string, variety: 'BrE' | 'AmE' = 'BrE', rate = 0.92) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  const u = new SpeechSynthesisUtterance(text);
  const lang = variety === 'AmE' ? 'en-US' : 'en-GB';
  u.lang = lang;
  u.rate = rate;
  const voices = window.speechSynthesis.getVoices();
  const v = voices.find((x) => x.lang === lang) || voices.find((x) => x.lang.startsWith('en'));
  if (v) u.voice = v;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
  return true;
}
export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window;
