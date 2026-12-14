import { useEffect, useState } from 'react';
import type { Language } from './content';
import { journeyText } from './journeys';

const langTags: Record<Language, string> = { en: 'en-IN', bn: 'bn-IN', hi: 'hi-IN' };

/** Optional non-autoplay browser text-to-speech aid that never hides readable text or assumes a voice exists. */
export function SpeechControl({ text, language }: { text: string; language: Language }) {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance === 'function';
  const [speaking, setSpeaking] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    setSpeaking(false);
    setNotice('');
    if (supported) window.speechSynthesis.cancel();
    return () => { if (supported) window.speechSynthesis.cancel(); };
  }, [text, language, supported]);

  function toggle() {
    if (!supported) { setNotice(journeyText(language, 'audioUnavailable')); return; }
    const synth = window.speechSynthesis;
    if (speaking) { synth.cancel(); setSpeaking(false); return; }
    setNotice('');
    const voices = synth.getVoices();
    const match = voices.find(v => v.lang.toLowerCase().startsWith(language));
    if (voices.length > 0 && !match && language !== 'en') {
      setNotice(journeyText(language, 'audioNoVoice'));
      return;
    }
    try {
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = match?.lang ?? langTags[language];
      if (match) utterance.voice = match;
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => { setSpeaking(false); setNotice(journeyText(language, 'audioNoVoice')); };
      setSpeaking(true);
      synth.speak(utterance);
    } catch {
      setSpeaking(false);
      setNotice(journeyText(language, 'audioUnavailable'));
    }
  }

  return <div className="speech-aid">
    <button type="button" className="button subtle speech-btn" aria-pressed={speaking} onClick={toggle}>
      {speaking ? journeyText(language, 'stopAudio') : journeyText(language, 'listen')}
    </button>
    {notice && <p className="small" role="status">{notice}</p>}
  </div>;
}
