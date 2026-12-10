import { createContext, useCallback, useContext, useMemo, useRef } from "react";
import { useLocalStorage } from "../hooks/useLocalStorage";

/* Sound on/off. Stored in localStorage because it is a per-browser preference. */
const SettingsContext = createContext(null);
export const useSettings = () => useContext(SettingsContext);

export function SettingsProvider({ children }) {
  const [soundOn, setSoundOn] = useLocalStorage("bolbet-sound", true);
  const audioRef = useRef(null);

  // A short beep made by the browser itself, so we need no sound files.
  const play = useCallback(frequency => {
    if (!soundOn) return;
    try {
      if (!audioRef.current) audioRef.current = new (window.AudioContext || window.webkitAudioContext)();
      const audio = audioRef.current;
      const wave = audio.createOscillator();
      const volume = audio.createGain();
      wave.frequency.value = frequency;
      volume.gain.value = 0.05;
      wave.connect(volume);
      volume.connect(audio.destination);
      wave.start();
      wave.stop(audio.currentTime + 0.12);
    } catch (e) { /* browsers may block sound until the first click */ }
  }, [soundOn]);

  const toggleSound = useCallback(() => setSoundOn(on => !on), [setSoundOn]);
  const value = useMemo(() => ({ soundOn, toggleSound, play }), [soundOn, toggleSound, play]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}
