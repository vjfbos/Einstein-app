import { useEffect, useState } from 'react';
import { useApp } from './store/app';
import { useTheme } from './hooks';
import { applyTheme } from './themes';
import { setSoundEnabled, unlockAudio } from './audio/sound';
import { Background } from './components/art/Background';
import { Bee } from './components/art/Bee';
import { Home } from './screens/Home';
import { Session } from './screens/Session';
import { Placement } from './screens/Placement';
import { ItemPreview } from './screens/ItemPreview';
import { GamePreview } from './games/Preview';
import { Bakery, Collection, Stickers, GameBoxPage } from './screens/Rewards';
import { Parents } from './screens/Parents';

export type Screen = 'home' | 'sessie' | 'bakkerij' | 'bijen' | 'stickers' | 'doos' | 'ouders';

const previewGame = new URLSearchParams(window.location.search).get('spel');
const previewParams = new URLSearchParams(window.location.search);
const previewItem = ['som', 'uitleg', 'bijen', 'smileys'].some((k) => previewParams.has(k)) ? previewParams : null;

export function App() {
  const ready = useApp((s) => s.ready);
  const init = useApp((s) => s.init);
  const placementDone = useApp((s) => s.placementDone);
  const domainsChecked = useApp((s) => s.domainsChecked);
  const sound = useApp((s) => s.settings.sound);
  const updateSettings = useApp((s) => s.updateSettings);
  const theme = useTheme();
  const [screen, setScreen] = useState<Screen>('home');
  const needCheck = (!placementDone || !domainsChecked) && screen !== 'ouders';

  useEffect(() => {
    void init();
  }, [init]);
  useEffect(() => applyTheme(theme), [theme]);
  useEffect(() => setSoundEnabled(sound), [sound]);
  useEffect(() => {
    const once = () => unlockAudio();
    window.addEventListener('pointerdown', once, { once: true });
    return () => window.removeEventListener('pointerdown', once);
  }, []);

  const go = (s: Screen) => {
    setScreen(s);
    window.scrollTo(0, 0);
  };

  return (
    <div className={`app theme-${theme.id}`}>
      <Background theme={theme} />
      <button
        type="button"
        className="sound-toggle"
        onClick={() => updateSettings({ sound: !sound })}
        aria-label={sound ? 'Geluid uit' : 'Geluid aan'}
        aria-pressed={sound}
      >
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden>
          <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
          {sound ? (
            <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
          ) : (
            <path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          )}
        </svg>
      </button>
      {previewGame ? (
        <div className="app-content"><GamePreview id={previewGame} /></div>
      ) : previewItem ? (
        <div className="app-content"><ItemPreview params={previewItem} /></div>
      ) : (
      <div className="app-content" key={needCheck ? 'check' : screen}>
        {!ready ? (
          <div className="loading"><Bee size={120} /></div>
        ) : needCheck ? (
          <Placement part={placementDone ? 'nieuw' : 'all'} onDone={() => go('home')} />
        ) : screen === 'sessie' ? (
          <Session onExit={() => go('home')} />
        ) : screen === 'bakkerij' ? (
          <Bakery onBack={() => go('home')} />
        ) : screen === 'bijen' ? (
          <Collection onBack={() => go('home')} />
        ) : screen === 'doos' ? (
          <GameBoxPage onBack={() => go('home')} />
        ) : screen === 'stickers' ? (
          <Stickers onBack={() => go('home')} />
        ) : screen === 'ouders' ? (
          <Parents onBack={() => go('home')} />
        ) : (
          <Home go={go} />
        )}
      </div>
      )}
    </div>
  );
}
