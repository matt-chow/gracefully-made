// The ⚙️ panel: binds the controls in #settings to the local settings.
import { hourNow, save, setHour, setPaused, settings } from './settings.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

export function initSettings(close: () => void) {
  const hour = $<HTMLInputElement>('set-hour'), out = $('set-hour-out'), pause = $<HTMLInputElement>('set-pause');
  const season = $<HTMLSelectElement>('set-season'), weather = $<HTMLSelectElement>('set-weather');
  const fade = $<HTMLInputElement>('set-fade'), zoom = $<HTMLInputElement>('set-zoom');
  const fmt = (h: number) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`;
  const sync = () => {
    if (document.activeElement !== hour) hour.value = String(hourNow());
    out.textContent = fmt(hourNow());
  };
  Object.assign(pause, { checked: settings.paused });
  Object.assign(fade, { checked: settings.hudFade });
  season.value = settings.season;
  weather.value = settings.weather;
  zoom.value = String(settings.zoom);
  hour.oninput = () => { setHour(+hour.value); sync(); };
  pause.onchange = () => setPaused(pause.checked);
  season.onchange = () => save({ season: season.value as typeof settings.season });
  weather.onchange = () => save({ weather: weather.value as typeof settings.weather });
  fade.onchange = () => save({ hudFade: fade.checked });
  zoom.oninput = () => save({ zoom: +zoom.value });
  $('settings-close').onclick = close;
  setInterval(sync, 1000);
  sync();
}
