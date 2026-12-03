import { useEffect, useState } from 'react';
import Icon from './Icon';

/**
 * Same language switcher as the live site: Google Translate, English page translated on the fly.
 * The choice is stored in Google's "googtrans" cookie, then the page reloads translated.
 */
const LANGS = [['en', 'English'], ['hi', 'Hindi'], ['kn', 'Kannada'], ['ta', 'Tamil'], ['te', 'Telugu'], ['ml', 'Malayalam'], ['ne', 'Nepali']];

function currentLang() {
  const m = document.cookie.match(/(?:^|;\s*)googtrans=\/en\/([a-z-]+)/);
  return m ? m[1] : 'en';
}

let loaded = false;
function loadTranslate() {
  if (loaded) return;
  loaded = true;
  window.googleTranslateElementInit = () => {
    // eslint-disable-next-line no-new
    new window.google.translate.TranslateElement({ pageLanguage: 'en', autoDisplay: false }, 'google_translate_element');
  };
  const s = document.createElement('script');
  s.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
  s.async = true;
  document.body.appendChild(s);
}

export default function LanguagePicker() {
  const [lang, setLang] = useState('en');
  useEffect(() => {
    const l = currentLang();
    setLang(l);
    if (l !== 'en') loadTranslate(); // only load Google's script when a translation is active
  }, []);

  const onChange = (e) => {
    const v = e.target.value;
    const host = window.location.hostname;
    const expire = 'expires=Thu, 01 Jan 1970 00:00:00 GMT';
    if (v === 'en') {
      document.cookie = `googtrans=; ${expire}; path=/`;
      document.cookie = `googtrans=; ${expire}; path=/; domain=.${host}`;
    } else {
      document.cookie = `googtrans=/en/${v}; path=/`;
      document.cookie = `googtrans=/en/${v}; path=/; domain=.${host}`;
    }
    window.location.reload();
  };

  return (
    <label className="lang">
      <Icon name="globe" size={16} />
      <span className="sr-only">Language</span>
      <select value={lang} onChange={onChange} aria-label="Choose language">
        {LANGS.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
      </select>
      <div id="google_translate_element" hidden />
    </label>
  );
}
