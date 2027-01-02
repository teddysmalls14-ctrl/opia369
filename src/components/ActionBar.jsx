import { useEffect, useRef, useState, useCallback } from 'react';

// Hook: guarda y restaura la posición del scroll por artículo
export function useScrollMemory(articleId) {
  const key = `scroll:${articleId}`;

  useEffect(() => {
    const saved = localStorage.getItem(key);
    if (saved) {
      const y = parseInt(saved, 10);
      if (!isNaN(y)) window.scrollTo(0, y);
    }
    const onScroll = () => localStorage.setItem(key, String(window.scrollY));
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [key]);
}

// Hook: lista de artículos guardados en localStorage
export function useSavedArticles() {
  const [saved, setSaved] = useState(() => {
    try { return JSON.parse(localStorage.getItem('savedArticles') || '[]'); }
    catch { return []; }
  });

  const toggleSave = useCallback((article) => {
    setSaved(prev => {
      const exists = prev.find(a => a.id === article.id);
      const next = exists
        ? prev.filter(a => a.id !== article.id)
        : [...prev, { id: article.id, title: article.title, url: article.url, scrollY: window.scrollY, savedAt: Date.now() }].slice(0, 200);
      localStorage.setItem('savedArticles', JSON.stringify(next));
      return next;
    });
  }, []);

  const isSaved = useCallback((id) => saved.some(a => a.id === id), [saved]);
  return { saved, toggleSave, isSaved };
}

// Lectura en voz alta con acento dominicano (es-DO)
function speakArticle(text, setSpeaking) {
  if (!('speechSynthesis' in window)) return;
  const synth = window.speechSynthesis;
  if (synth.speaking) { synth.cancel(); setSpeaking(false); return; }
  const utter = new SpeechSynthesisUtterance(text);
  const voices = synth.getVoices();
  const esDO = voices.find(v => v.lang === 'es-DO') || voices.find(v => v.lang.startsWith('es'));
  if (esDO) utter.voice = esDO;
  utter.lang = 'es-DO';
  utter.rate = 1;
  utter.onend = () => setSpeaking(false);
  synth.speak(utter);
  setSpeaking(true);
}

// Copiar enlace al portapapeles
async function copyLink(url) {
  try {
    await navigator.clipboard.writeText(url);
    return true;
  } catch {
    const ta = document.createElement('textarea);
    ta.value = url;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy);
    document.body.removeChild(ta);
    return true;
  }
}

// Compartir: API nativa con fallback a copiar
async function shareArticle({ title, url, text }) {
  if (navigator.share) {
    try { await navigator.share({ title, text, url }); return; } catch { /* cancelado */ }
  }
  await copyLink(url);
}

const ICONS = {
  like: '👍', comment: '💬', share: '🔗', save: '💾', speaker: '🔊', copy: '📋', report: '⚠️', follow: '➕', close: '✕'
};

export default function ActionBar({ article, onClose, onReport, onFollow }) {
  const { id, title, url, text } = article;
  const { toggleSave, isSaved } = useSavedArticles();
  const [speaking, setSpeaking] = useState(false);
  const [copied, setCopied] = useState(false);
  const liked = useRef(false);

  useScrollMemory(id);

  const flash = (setter) => { setter(true); setTimeout(() => setter(false), 1500); };

  const btn = (label, icon, onClick, active = false) => (
    <button
      key={label}
      onClick={onClick}
      className="flex flex-col items-center gap-1 text-neutral-300 active:text-white transition-colors"
      aria-label={label}
    >
      <span className="text-xl">{icon}</span>
      <span className="text-xs">{label}</span>
      {active && <span className="w-1 h-1 rounded-full bg-orange-500" />}
    </button>
  );

  return (
    <div className="fixed bottom-0 inset-x-0 z-50 flex justify-around items-center bg-neutral-900 border-t border-neutral-700 pb-safe pt-2">
      {btn('Me gusta', ICONS.like, () => { liked.current = !liked.current; }, liked.current)}
      {btn('Comentar', ICONS.comment, () => {})}
      {btn('Compartir', ICONS.share, () => shareArticle({ title, url, text }))}
      {btn('Guardar', ICONS.save, () => toggleSave(article), isSaved(id))}
      {btn(speaking ? 'Parar' : 'Escuchar', ICONS.speaker, () => speakArticle(text, setSpeaking), speaking)}
      {btn(copied ? 'Copiado' : 'Copiar', ICONS.copy, async () => { await copyLink(url); flash(setCopied); })}
      {btn('Reportar', ICONS.report, () => onReport && onReport(article))}
      {btn('Seguir', ICONS.follow, () => onFollow && onFollow(article))}
      {onClose && btn('Cerrar', ICONS.close, onClose)}
    </div>
  );
}