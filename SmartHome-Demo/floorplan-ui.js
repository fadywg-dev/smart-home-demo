// Original dashboard interaction and style, adapted to the local simulator.
export function enable_floor_swipes(svg, hass) {
const browser = svg.ownerDocument.defaultView;
const device = browser.navigator;
const appleMobile = /iPad|iPhone|iPod/.test(device.userAgent) ||
  (/Macintosh/.test(device.userAgent) && device.maxTouchPoints > 1);
svg.toggleAttribute('data-floorplan-apple-touch', appleMobile);
const layers = Array.from(svg.querySelectorAll('[data-floor-layer]'));
const layerName = layer => layer.getAttribute('data-floor-layer');
const swipeLayers = layers.filter(layer => layerName(layer) !== 'backyard');
let active = layers.find(layer => layer.hasAttribute('data-floor-active'));
let pendingFloor;
let outgoing;
let swapTimer;

function finishSwap() {
  browser.clearTimeout(swapTimer);
  svg.classList.remove('floorplan-swapping');
  active.removeAttribute('data-floor-transition');
  outgoing.removeAttribute('data-floor-transition');
  outgoing = undefined;
  if (pendingFloor) {
    const floor = pendingFloor;
    pendingFloor = undefined;
    svg.switchFloor(floor);
  }
}

svg.switchFloor = floor => {
  const next = layers.find(layer => layerName(layer) === floor);
  if (!next) return;
  if (outgoing) {
    pendingFloor = floor;
    return;
  }
  if (svg.closeRoomControls) svg.closeRoomControls(false);
  if (next === active) return;
  const previous = active;
  active = next;
  if (floor !== 'backyard' && layerName(previous) !== 'backyard' &&
      !appleMobile && !browser.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const towardBasement = layers.indexOf(next) > layers.indexOf(previous);
    outgoing = previous;
    next.style.setProperty('--floor-slide-start', towardBasement ? '96px' : '-96px');
    previous.style.setProperty('--floor-slide-end', towardBasement ? '-96px' : '96px');
    next.setAttribute('data-floor-transition', 'in');
    previous.setAttribute('data-floor-transition', 'out');
    svg.classList.add('floorplan-swapping');
    swapTimer = browser.setTimeout(finishSwap, 750);
  }
  previous.removeAttribute('data-floor-active');
  next.setAttribute('data-floor-active', '');
  svg.classList.toggle('show-basement', floor === 'basement');
  for (const button of svg.querySelectorAll('.floor-switch[data-floor]')) {
    button.setAttribute('aria-pressed', String(button.getAttribute('data-floor') === floor));
  }
};
svg.addEventListener('animationend', event => {
  if (outgoing && event.animationName === 'floor-swap-in' && event.target === active) finishSwap();
});

svg.classList.add('floorplan-swipe');
let start;
let completed;
svg.addEventListener('pointerdown', (event) => {
  completed = undefined;
  start = undefined;
  if (event.pointerType !== 'touch' || !event.isPrimary ||
      event.target.closest('.floor-switch, .zone-control, .temperature-control, .zone-toolbar, .garage-control')) return;
  start = { id: event.pointerId, x: event.clientX, y: event.clientY };
});
svg.addEventListener('pointercancel', () => { start = undefined; });
svg.addEventListener('pointerup', (event) => {
  if (!start || event.pointerId !== start.id) return;
  const dx = event.clientX - start.x;
  const dy = event.clientY - start.y;
  start = undefined;
  if (Math.abs(dx) < 64 || Math.abs(dx) < 1.4 * Math.abs(dy)) return;
  const from = pendingFloor ? layers.find(layer => layerName(layer) === pendingFloor) : active;
  const index = swipeLayers.indexOf(from);
  if (index < 0) return;
  completed = { x: event.clientX, y: event.clientY, time: Date.now() };
  const next = swipeLayers[index + (dx < 0 ? 1 : -1)];
  if (next) svg.switchFloor(layerName(next));
});
svg.addEventListener('click', (event) => {
  if (!completed || !event.detail || Date.now() - completed.time > 400 ||
      Math.hypot(event.clientX - completed.x, event.clientY - completed.y) > 40) return;
  completed = undefined;
  event.stopImmediatePropagation();
}, true);

}

export function enable_dashboard_shell(svg, hass) {
const doc = svg.ownerDocument;
const host = svg.parentElement;
const originalBar = svg.querySelector('[aria-label="Choose a floor"]');
const launcher = svg.querySelector('#floorplan-all-controls');
if (!originalBar || !launcher || svg.dashboardShell) return;

const style = doc.createElement('style');
style.textContent = [
  '.dashboard-shell{--dash-bg:#111b26;--dash-nav:#172432;--dash-card:#263646;--dash-raised:#304456;--dash-text:#f3f6f9;--dash-muted:#b4c3cf;--dash-accent:#f4c46b;--dash-inactive:#8496a6;--dash-line:#afc8df24;--dash-warm:linear-gradient(120deg,#9b7743,#5d4733 72%,#4b382b);--dash-warm-text:#fff5e5;',
  'box-sizing:border-box;min-width:0;overflow:hidden;color:var(--dash-text);background:var(--dash-bg);border:1px solid var(--dash-line);border-radius:18px;font:14px/1.35 system-ui,sans-serif;}',
  '.dashboard-shell .dashboard-header{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:10px 14px;background:linear-gradient(115deg,#1c2b39,#101923 68%);border-bottom:1px solid var(--dash-line);}',
  '.dashboard-shell .dashboard-brand{display:flex;align-items:center;gap:10px;font-size:16px;font-weight:700;}',
  '.dashboard-shell .dashboard-brand-mark{display:grid;place-items:center;width:38px;height:38px;border-radius:12px;background:var(--dash-raised);color:var(--dash-accent);}',
  '.dashboard-shell .dashboard-tabs{display:flex;flex-wrap:wrap;gap:6px;}',
  '.dashboard-shell .dashboard-main{display:flex;gap:8px;padding:8px;}',
  '.dashboard-shell .dashboard-rail{display:flex;flex-direction:column;gap:6px;min-width:52px;padding:4px;background:var(--dash-nav);border:1px solid var(--dash-line);border-radius:14px;}',
  '.dashboard-shell .dashboard-stage{position:relative;align-self:flex-start;flex:1 1 0;min-width:0;background:#0d151d;border-radius:12px;}',
  '.dashboard-shell .dashboard-map{overflow:hidden;overflow:clip;border-radius:inherit;}',
  '.dashboard-shell .dashboard-map>svg{display:block;width:100%;height:auto!important;transform-box:border-box;transform-origin:0 0;transform:var(--room-zoom,none);transition:transform 300ms ease-in-out;}',
  '.dashboard-shell[data-ground-room-zoom][data-ground-floor] .dashboard-map>svg{will-change:transform;}',
  '.dashboard-shell .dashboard-button{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:44px;min-width:44px;padding:0 12px;border:1px solid var(--dash-line);border-radius:12px;background:var(--dash-card);color:var(--dash-text);font:600 13px/1.2 system-ui,sans-serif;cursor:pointer;transition:background 180ms ease,color 180ms ease,border-color 180ms ease;}',
  '.dashboard-shell .dashboard-button:hover{background:var(--dash-raised);}',
  '.dashboard-shell .dashboard-tabs .dashboard-button{touch-action:manipulation;}',
  '.dashboard-shell .dashboard-button:focus-visible{outline:2px solid var(--dash-accent);outline-offset:2px;}',
  '.dashboard-shell .dashboard-rail .dashboard-button{justify-content:flex-start;padding:0 10px;color:var(--dash-muted);}',
  '.dashboard-shell .dashboard-rail:not([data-expanded]) .dashboard-button span{display:none;}',
  '.dashboard-shell .dashboard-icon{width:20px;height:20px;flex:0 0 20px;}',
  '.dashboard-shell .dashboard-utilities{display:flex;align-items:center;gap:6px;}',
  '.dashboard-shell .dashboard-utilities .dashboard-button{padding:0 10px;}',
  '.dashboard-shell .dashboard-utilities .dashboard-button span{display:none;}',
  '.dashboard-shell .dashboard-utilities .dashboard-weather{justify-content:flex-start;gap:7px;background:transparent;border-color:transparent;border-inline-end-color:var(--dash-line);border-radius:0;white-space:nowrap;text-align:start;}',
  '.dashboard-shell .dashboard-utilities .dashboard-weather:hover,.dashboard-shell .dashboard-utilities .dashboard-weather[aria-expanded="true"]{background:#30445680;border-color:var(--dash-line);border-radius:10px;color:var(--dash-text);}',
  '.dashboard-shell .dashboard-utilities .dashboard-weather span,.dashboard-shell .dashboard-weather strong,.dashboard-shell .dashboard-weather small{display:block;}',
  '.dashboard-shell .dashboard-weather .dashboard-icon{color:var(--dash-accent);}',
  '.dashboard-shell .dashboard-weather strong{font-size:14px;line-height:1.15;}',
  '.dashboard-shell .dashboard-weather small{font-size:11px;color:var(--dash-muted);}',
  '@media(max-width:640px){.dashboard-shell .dashboard-utilities .dashboard-weather{padding:0 5px;gap:4px;}.dashboard-shell .dashboard-weather .dashboard-icon{width:16px;height:16px;flex-basis:16px;}}',
  '.dashboard-shell .dashboard-clock{display:grid;gap:1px;white-space:nowrap;padding:0 9px;color:var(--dash-text);font-variant-numeric:tabular-nums;border-inline-end:1px solid var(--dash-line);}',
  '.dashboard-shell .dashboard-clock time:first-child{display:block;font-weight:700;font-size:14px;line-height:1.15;}',
  '.dashboard-shell .dashboard-clock time:last-child{display:block;color:var(--dash-muted);font-size:11px;line-height:1.35;}',
  '.dashboard-shell .dashboard-tabs .dashboard-button{border-radius:999px;background:linear-gradient(155deg,#233443,#16222e);}',
  '.dashboard-shell .dashboard-button[aria-pressed="true"],.dashboard-shell .dashboard-button[aria-expanded="true"][data-dashboard-all]{background:var(--dash-warm);color:var(--dash-warm-text);border-color:#f4c46bb3;box-shadow:0 0 10px #f4c46b24,inset 0 1px 0 #ffe6b940;}',
  '.dashboard-shell .dashboard-garage-card{background:linear-gradient(155deg,#304151,#202d3a);box-shadow:inset 0 1px 0 #a7bed018;}',
  '@media(max-width:640px){.dashboard-shell .dashboard-tabs{order:1;}.dashboard-shell .dashboard-clock{padding:0 4px;}}',
  '.dashboard-shell .dashboard-button[data-planned]{cursor:default;opacity:.48;}',
  '.dashboard-shell .dashboard-rail[data-expanded] [data-planned]::after{content:"Planned";font-size:10px;color:var(--dash-muted);}',
  '.dashboard-shell .dashboard-garage{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding:0 8px 8px;max-width:560px;margin:auto;}',
  '.dashboard-shell:not([data-ground-floor]) .dashboard-garage{display:none;}',
  '.dashboard-shell .dashboard-garage-card{min-width:0;height:100%;padding:8px 10px;justify-content:flex-start;text-align:start;}',
  '.dashboard-shell .garage-card-title{min-width:0;overflow-wrap:anywhere;}',
  '.dashboard-shell .garage-card-status{display:block;color:#ffc2a9;font-size:12px;margin-top:2px;}',
  '.dashboard-shell .garage-card-status::before{content:"";display:inline-block;width:7px;height:7px;margin-right:5px;border-radius:50%;background:currentColor;}',
  '.dashboard-shell [data-door-state="closed"] .garage-card-status{color:#9dd4b1;}',
  '.dashboard-shell [data-door-state="open"] .garage-card-status{color:#f4c46b;}',
  '.dashboard-shell .dashboard-garage-card::after{content:"";width:6px;height:6px;flex:0 0 6px;margin-inline-start:auto;border:solid var(--dash-muted);border-width:0 1.5px 1.5px 0;transform:rotate(45deg);}',
  '@media(max-width:640px){.dashboard-shell .dashboard-header{padding:8px;gap:6px;}.dashboard-shell .dashboard-tabs{width:100%;}.dashboard-shell .dashboard-tabs .dashboard-button{padding:0 7px;}.dashboard-shell .dashboard-tabs .dashboard-icon{display:none;}.dashboard-shell .dashboard-main{flex-direction:column;gap:4px;padding:4px;}.dashboard-shell .dashboard-rail{align-self:flex-start;flex-direction:row;max-width:100%;flex-wrap:wrap;}.dashboard-shell .dashboard-stage{width:100%;}}',
  '@media(prefers-reduced-motion:reduce){.dashboard-shell .dashboard-button,.dashboard-shell .dashboard-map>svg{transition:none;}}'
].join('');
const shell = doc.createElement('section');
shell.className = 'dashboard-shell';
shell.toggleAttribute('data-apple-touch', svg.hasAttribute('data-floorplan-apple-touch'));
shell.setAttribute('aria-label', 'Home Assistant floorplan');
shell.innerHTML = '<header class="dashboard-header"><div class="dashboard-brand"><span class="dashboard-brand-mark"></span>Home Assistant</div>' +
  '<nav class="dashboard-tabs" aria-label="Floors"></nav></header><div class="dashboard-main">' +
  '<nav class="dashboard-rail" aria-label="Dashboard"></nav><div class="dashboard-stage"></div></div>';

const icons = {
  home: 'M3 10.5 12 3l9 7.5v9.3a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
  floors: 'm3 8 9-5 9 5-9 5z M3 12l9 5 9-5 M3 16l9 5 9-5',
  controls: 'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z',
  menu: 'M4 6h16 M4 12h16 M4 18h16',
  climate: 'M10 14.8V5a2 2 0 0 1 4 0v9.8a4 4 0 1 1-4 0z M12 10v7',
  camera: 'M3 7h4l2-2h6l2 2h4v13H3z M15 13a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  scene: 'M8 5h8v3H8z M7 6H5v15h14V6h-2 M8 12h8m-8 4h8',
  media: 'M4 5h16v14H4z M10 9l5 3-5 3z',
  bell: 'M5 17h14l-2-3V9a5 5 0 0 0-10 0v5z M10 20q2 2 4 0',
  garage: 'M3 21V9l9-5 9 5v12z M7 21V11h10v10 M7 14h10m-10 3h10',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2',
  moon: 'M20 15a8 8 0 0 1-11-11A8.5 8.5 0 1 0 20 15z',
  cloud: 'M7 18h11a3.5 3.5 0 0 0 0-7h-1a5 5 0 0 0-9.7 1H7a3 3 0 1 0 0 6z',
  rain: 'M7 15h11a3 3 0 1 0-1-5 5 5 0 0 0-9.7 0H7a2.5 2.5 0 0 0 0 5z M9 18l-1 3m5-3-1 3m5-3-1 3',
  snow: 'M7 15h11a3 3 0 1 0-1-5 5 5 0 0 0-9.7 0H7a2.5 2.5 0 0 0 0 5z M8 19h.1m4 2h.1m4-2h.1',
  storm: 'M7 15h11a3 3 0 1 0-1-5 5 5 0 0 0-9.7 0H7a2.5 2.5 0 0 0 0 5z m6 1-2 3h3l-2 3',
  fog: 'M7 14h11a3 3 0 1 0-1-5 5 5 0 0 0-9.7 0H7a2.5 2.5 0 0 0 0 5z M3 18h18m-16 3h14',
  wind: 'M3 8h12a2 2 0 1 0-2-2m-9 6h15a2 2 0 1 1-2 2M3 16h8a2 2 0 1 1-2 2',
  weather: 'M8 16h10a3 3 0 1 0-.8-5.9A4.8 4.8 0 0 0 8 11a2.5 2.5 0 0 0 0 5z M3 10l2 1m2-7 1 2m4-3v2'
};
function icon(name) {
  const graphic = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  graphic.setAttribute('viewBox', '0 0 24 24');
  graphic.setAttribute('class', 'dashboard-icon');
  graphic.setAttribute('aria-hidden', 'true');
  const path = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', icons[name]);
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '1.65');
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');
  graphic.append(path);
  return graphic;
}
function button(label, symbol, action) {
  const control = doc.createElement('button');
  control.type = 'button';
  control.className = 'dashboard-button';
  control.setAttribute('aria-label', label);
  const text = doc.createElement('span');
  text.textContent = label;
  control.append(icon(symbol), text);
  control.addEventListener('click', action);
  return control;
}
const tabs = shell.querySelector('.dashboard-tabs');
const rail = shell.querySelector('.dashboard-rail');
const stage = shell.querySelector('.dashboard-stage');
const map = doc.createElement('div');
map.className = 'dashboard-map';
shell.querySelector('.dashboard-brand-mark').append(icon('home'));
function allControls() {
  const control = button('All Controls', 'controls', () => {
    if (svg.openRoomControls) svg.openRoomControls(launcher, control);
  });
  control.setAttribute('data-dashboard-all', '');
  control.setAttribute('aria-expanded', 'false');
  return control;
}
const originals = Array.from(originalBar.querySelectorAll('[data-floor]'));
if (!originals.length) return;
const floorButtons = originals.map(original => {
  const floor = original.getAttribute('data-floor');
  const control = button(original.getAttribute('aria-label'), 'floors', () => svg.switchFloor(floor));
  control.setAttribute('data-dashboard-floor', floor);
  tabs.append(control);
  return control;
});
function syncFloor() {
  originals.forEach((original, index) => {
    floorButtons[index].setAttribute('aria-pressed', original.getAttribute('aria-pressed'));
  });
  shell.toggleAttribute('data-ground-floor', originals.some(original =>
    original.getAttribute('data-floor') === 'ground' && original.getAttribute('aria-pressed') === 'true'));
}
const observer = new doc.defaultView.MutationObserver(syncFloor);
originals.forEach(original => observer.observe(original, {attributes:true, attributeFilter:['aria-pressed']}));
syncFloor();
const toggle = button('Expand navigation', 'menu', () => {
  const expanded = rail.toggleAttribute('data-expanded');
  toggle.setAttribute('aria-expanded', String(expanded));
  const label = expanded ? 'Collapse navigation' : 'Expand navigation';
  toggle.setAttribute('aria-label', label);
  toggle.querySelector('span').textContent = label;
});
toggle.setAttribute('aria-expanded', 'false');
const home = button('Floorplan', 'home', () => {
  if (svg.closeRoomControls) svg.closeRoomControls(false);
  svg.switchFloor('ground');
});
rail.append(toggle, home, allControls());
const header = shell.querySelector('.dashboard-header');
const utilities = doc.createElement('div');
utilities.className = 'dashboard-utilities';
const weatherIcons = {
  sunny: 'sun', 'clear-night': 'moon', cloudy: 'cloud', partlycloudy: 'weather',
  rainy: 'rain', pouring: 'rain', hail: 'snow', snowy: 'snow', 'snowy-rainy': 'snow',
  lightning: 'storm', 'lightning-rainy': 'storm', fog: 'fog', windy: 'wind', 'windy-variant': 'wind'
};
svg.dashboardWeatherEntity = 'weather.demo_home';
svg.dashboardWeatherAvailable = entity =>
  Boolean(entity && entity.state && entity.state !== 'unavailable' && entity.state !== 'unknown');
svg.dashboardWeatherNumber = value =>
  typeof value === 'string' && value.trim() ? Number(value) : value;
svg.dashboardWeatherIcon = condition => icon(weatherIcons[condition] || 'weather');
svg.dashboardWeatherLabel = condition => {
  if (!condition || condition === 'unknown' || condition === 'unavailable') return '';
  const text = condition === 'partlycloudy' ? 'partly cloudy' : condition.replace(/-/g, ' ');
  return text[0].toUpperCase() + text.slice(1);
};
const weatherButton = button('Weather', 'weather', () => {
  if (svg.openRoomControls) svg.openRoomControls(launcher, weatherButton, 'weather');
});
weatherButton.classList.add('dashboard-weather');
weatherButton.setAttribute('data-dashboard-all', '');
weatherButton.setAttribute('data-temperature', 'outdoor');
weatherButton.setAttribute('aria-haspopup', 'dialog');
weatherButton.setAttribute('aria-expanded', 'false');
weatherButton.lastElementChild.innerHTML = '<strong>—</strong><small>Loading weather</small>';
const weatherValue = weatherButton.querySelector('strong');
const weatherCaption = weatherButton.querySelector('small');
let headerCondition;

const clockGroup = doc.createElement('div');
clockGroup.className = 'dashboard-clock';
const time = doc.createElement('time');
const date = doc.createElement('time');
clockGroup.append(time, date);
function updateClock() {
  const now = new Date();
  time.dateTime = now.toISOString();
  date.dateTime = time.dateTime;
  time.textContent = now.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});
  date.textContent = now.toLocaleDateString([], {weekday:'short',month:'short',day:'numeric'});
}
updateClock();
const clock = doc.defaultView.setInterval(() => {
  if (!svg.isConnected) doc.defaultView.clearInterval(clock);
  else updateClock();
}, 15000);
utilities.append(weatherButton, clockGroup);
const notifications = button('Notifications', 'bell', () => {
  notifications.dispatchEvent(new doc.defaultView.CustomEvent('hass-show-notifications', {bubbles:true,composed:true}));
});
utilities.append(notifications);
header.append(utilities);

let currentHass;
function markPlanned(control, planned) {
  control.disabled = planned;
  control.toggleAttribute('data-planned', planned);
  control.title = planned ? control.getAttribute('aria-label') + ' · Planned' : '';
}
function shortcut(label, glyph, mode) {
  const control = button(label, glyph, () => {
    if (svg.openRoomControls) svg.openRoomControls(launcher, control, mode);
  });
  control.setAttribute('data-dashboard-all', '');
  control.setAttribute('aria-expanded', 'false');
  return control;
}
const climate = shortcut('Climate', 'climate', 'climate');
const cameras = shortcut('Cameras', 'camera', 'camera');
const scenes = shortcut('Scenes', 'scene', 'scene');
const media = shortcut('Mini Player', 'media', 'media');
rail.append(climate, media, cameras, scenes);

const dock = doc.createElement('section');
dock.className = 'dashboard-garage';
dock.setAttribute('aria-label', 'Garage doors');
const garage = Array.from(svg.querySelectorAll('#ground-garage-controls .garage-control')).map(original => {
  const control = button(original.getAttribute('aria-label'), 'garage', () => {
    if (svg.openRoomControls) svg.openRoomControls(original, control);
  });
  const title = control.lastElementChild;
  title.className = 'garage-card-title';
  const status = doc.createElement('span');
  status.className = 'garage-card-status';
  title.append(status);
  control.classList.add('dashboard-garage-card');
  control.setAttribute('data-dashboard-all', '');
  control.setAttribute('aria-expanded', 'false');
  control.setAttribute('data-garage-opener', original.id);
  dock.append(control);
  return {original,control,status};
});
stage.append(dock);
const embeddedGarage = svg.querySelector('#ground-garage-controls');
if (embeddedGarage && garage.length === 2) {
  embeddedGarage.style.display = 'none';
  embeddedGarage.setAttribute('aria-hidden', 'true');
}
function syncGarage() {
  for (const item of garage) {
    const text = ['closed','open','opening','closing'].find(value => item.original.classList.contains('garage-' + value)) || 'unavailable';
    if (item.control.getAttribute('data-door-state') === text) continue;
    item.control.setAttribute('data-door-state', text);
    item.status.textContent = text[0].toUpperCase() + text.slice(1);
  }
}
const doorObserver = new doc.defaultView.MutationObserver(syncGarage);
garage.forEach(item => doorObserver.observe(item.original, {attributes:true, attributeFilter:['class']}));
syncGarage();

svg.updateDashboardTemperatures = nextHass => {
  if (!nextHass || !nextHass.states) return;
  const source = nextHass.states[svg.dashboardWeatherEntity];
  const attrs = (source && source.attributes) || {};
  const settings = nextHass.config && nextHass.config.unit_system;
  const available = svg.dashboardWeatherAvailable(source);
  const condition = available ? source.state : '';
  const unit = attrs.temperature_unit || (settings && settings.temperature);
  const temperature = svg.dashboardWeatherNumber(attrs.temperature);
  const value = available && Number.isFinite(temperature)
    ? Math.round(temperature) + (unit ? ' ' + unit : '') : '—';
  const caption = source
    ? svg.dashboardWeatherLabel(condition) || 'Weather unavailable'
    : 'Weather entity missing';
  if (weatherValue.textContent !== value) weatherValue.textContent = value;
  if (weatherCaption.textContent !== caption) weatherCaption.textContent = caption;
  if (headerCondition !== condition) {
    headerCondition = condition;
    weatherButton.firstElementChild.replaceWith(svg.dashboardWeatherIcon(condition));
  }
  if (svg.updateDashboardWeather) svg.updateDashboardWeather(nextHass);
};
svg.updateDashboardTemperatures(hass);
svg.updateDashboardShortcuts = nextHass => {
  if (nextHass) currentHass = nextHass;
  const states = currentHass && currentHass.states;
  const ids = states ? Object.keys(states) : [];
  markPlanned(cameras, !ids.some(id => id.startsWith('camera.')));
  markPlanned(scenes, !ids.some(id => id.startsWith('scene.')));
};
svg.updateDashboardShortcuts(hass);
svg.dashboardShell = shell;
host.append(style, shell);
stage.prepend(map);
map.append(svg);
originalBar.style.visibility = 'hidden';
originalBar.setAttribute('aria-hidden', 'true');

}

export function enable_room_controls(svg, hass) {
const doc = svg.ownerDocument;
const host = svg.parentElement;
const view = doc.defaultView;
const launcher = svg.querySelector('#floorplan-all-controls');
const layout = svg.dashboardShell && svg.dashboardShell.querySelector('.dashboard-main');
if (!layout || !launcher || svg.openRoomControls) return;

// Each entry is [room label, [[device label, entity ID], ...], thermostat slot (optional)].
const rooms = {
  kitchen: ['Kitchen', [['Main', 'switch.demo_kitchen_main'], ['Line', 'switch.demo_kitchen_line'], ['Sconce', 'switch.demo_kitchen_sconce']]],
  living1: ['Living Room 1', [['Main 1', 'switch.demo_living_room_1_main_1'], ['Main 2', 'switch.demo_living_room_1_main_2'], ['Sconce', 'switch.demo_living_room_1_sconce'], ['Side', 'switch.demo_living_room_side']]],
  living2: ['Living Room 2', [['Main', 'switch.demo_living_2_main'], ['Sconce', 'switch.demo_living_2_sconce']], 'living2'],
  mudroom: ['Mudroom', [['Light', 'switch.demo_garage_entrance']]],
  office: ['Office', [['Main', 'switch.demo_office_main'], ['Sconce', 'switch.demo_office_sconce']]],
  office_bath: ['Office Bath', [['Main', 'switch.demo_office_bath_main'], ['Sconce', 'switch.demo_office_bath_sconce']]],
  pantry: ['Pantry', [['Light', 'switch.demo_pantry_room']]],
  dining: ['Dining', [['Main', 'switch.demo_dining_main'], ['Sconce', 'switch.demo_dining_sconce']]],
  guest_bath: ['Center Bath', [['Main', 'switch.demo_bath_guest_main'], ['Sconce', 'switch.demo_bathroom_guest_sconce']]],
  hallway1: ['Hallway 1', [['Light', 'light.demo_hallway_1']]],
  hallway2: ['Hallway 2', [['Light', 'switch.demo_hallway_2']]],
  outdoor_entrance: ['Outdoor Light', [['Light 1', 'switch.demo_outdoor_entrance_1'], ['Light 2', 'switch.demo_outdoor_entrance_2']]],
  backyard: ['Backyard', [['Main', 'switch.demo_backyard_main']]],
  basement_living: ['Basement Living', [['Main', 'switch.demo_basement_main']], 'basement_living'],
  basement_theater: ['Home Theater', [['Main', 'switch.demo_basement_home_theater_main'], ['Sconce', 'switch.demo_basement_home_theater_sconce']]],
  basement_bathroom: ['Basement Bathroom', [['Main', 'switch.demo_basement_bath_main'], ['Sconces', 'switch.demo_basement_bath_sconces']]],
  basement_stairs: ['Basement Stairs', [['Light', 'switch.demo_basement_entrance']]],
  floor1_bedroom_5_dressing: ['Bedroom 5 Dressing', [['Light', 'switch.demo_bedroom_5_dressing']]],
  floor1_bedroom_5_bath: ['Bedroom 5 Bathroom', [['Main', 'switch.demo_bedroom_5_bath_main'], ['Sconces', 'switch.demo_bedroom_5_bath_sconces'], ['Shower', 'switch.demo_bedroom_5_bath_shower']]],
  floor1_bedroom_3_bath: ['Bedroom 3 Bathroom', [['Main', 'switch.demo_bedroom_3_bath_main'], ['Sconces', 'switch.demo_bedroom_3_bath_sconces'], ['Shower', 'switch.demo_bedroom_3_bath_shower']]],
  floor1_laundry: ['Laundry Room', [['Main', 'switch.demo_laundry_room_main']]],
  floor1_bedroom_3: ['Bedroom 3', [['Main', 'switch.demo_bedroom_3_main'], ['Sconces', 'switch.demo_bedroom_3_sconces']]],
  floor1_bathroom_up: ['Bathroom Up', [['Main 1', 'switch.demo_bathroom_upstairs_main_1'], ['Sconces', 'switch.demo_bathroom_sconces']]],
  floor1_master_bath: ['Master Bathroom', [['Main 1', 'switch.demo_master_bedroom_bath_main_1'], ['Main 2', 'switch.demo_master_bedroom_bathroom_main_2'], ['Mirror 1', 'switch.demo_master_bedroom_bath_mirror_1'], ['Mirror 2', 'switch.demo_master_bedroom_bath_mirror_2']]],
  floor1_master_dressing: ['Master Dressing', [['Light', 'switch.demo_master_bedroom_dressing']]],
  floor1_bedroom_5: ['Bedroom 5', [['Main', 'switch.demo_bedroom_5_main'], ['Main Lines', 'switch.demo_bedroom_5_main_lines'], ['Sconces', 'switch.demo_bedroom_5_sconces']], 'floor1_bedroom_5'],
  floor1_hallway_up: ['Hallway Up', [['Light', 'switch.demo_hallway_upstairs']], 'floor1_hallway_up'],
  floor1_bedroom_4: ['Bedroom 4', [['Main', 'switch.demo_bedroom_4_main'], ['Sconces', 'switch.demo_bedroom_4_sconces']]],
  floor1_bedroom_2: ['Bedroom 2', [['Main', 'switch.demo_bedroom_2_main'], ['Sconces', 'switch.demo_bedroom_2_sconces']]],
  floor1_master_bedroom: ['Master Bedroom', [['Main', 'switch.demo_master_bedroom_main'], ['Sconces', 'switch.demo_master_bedroom_sconces']]],
  garage: ['Garage', [['Garage Door 1', 'cover.demo_garage_door_1_garage_door'], ['Garage Door 2', 'cover.demo_garage_door_2_garage_door']]]
};

if (view.getComputedStyle(host).position === 'static') host.style.position = 'relative';
const style = doc.createElement('style');
style.textContent = [
  '.floorplan-controls{--panel-bg:rgba(23,32,42,.85);--panel-border:rgba(207,222,237,.24);--panel-text:#f7fafe;--panel-muted:#bbc7d4;--panel-active:#f4bd58;--panel-radius:16px;--panel-motion:220ms;',
  'position:absolute;z-index:2;left:0;top:0;width:350px;',
  'box-sizing:border-box;display:flex;flex-direction:column;overflow:hidden;color:var(--panel-text);background:var(--panel-bg);border:1px solid var(--panel-border);border-radius:var(--panel-radius);',
  'box-shadow:0 12px 32px #0005;font:14px/1.45 system-ui,sans-serif;opacity:0;visibility:hidden;pointer-events:none;transform:translateY(-6px);',
  'transition:opacity var(--panel-motion) ease,transform var(--panel-motion) ease,visibility var(--panel-motion);}',
  '.floorplan-controls.is-visible{opacity:1;visibility:visible;pointer-events:auto;transform:none;}',
  '@supports (backdrop-filter:blur(5px)) or (-webkit-backdrop-filter:blur(5px)){.floorplan-controls{-webkit-backdrop-filter:blur(5px);backdrop-filter:blur(5px);}}',
  '.floorplan-controls header,.floorplan-controls summary,.floorplan-controls .control-row,.floorplan-controls footer{display:flex;align-items:center;justify-content:space-between;gap:10px;}',
  '.floorplan-controls header{padding:10px 12px;border-bottom:1px solid var(--panel-border);}',
  '.floorplan-controls h2{font:600 16px/1.4 system-ui,sans-serif;margin:0;color:inherit;}',
  '.floorplan-controls .panel-body{min-height:0;overflow:auto;overscroll-behavior:contain;padding:8px 12px 12px;}',
  '.floorplan-controls summary{cursor:pointer;min-height:44px;font-weight:650;list-style:none;}',
  '.floorplan-controls summary::-webkit-details-marker{display:none;}',
  '.floorplan-controls summary::after{content:"";width:7px;height:7px;border:solid currentColor;border-width:0 1.5px 1.5px 0;transform:rotate(-45deg);margin:0 5px 0 2px;}',
  '.floorplan-controls details[open] summary::after{transform:rotate(45deg);}',
  '.floorplan-controls[data-single-room] summary{display:none;}',
  '.floorplan-controls .room-status{margin-left:auto;color:var(--panel-muted);font-size:12px;text-align:right;}',
  '.floorplan-controls .light-group-controls{margin:0 0 8px;padding:8px 9px;border:1px solid var(--dash-line);border-radius:10px;background:var(--dash-card);}',
  '.floorplan-controls .light-group-heading{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;}',
  '.floorplan-controls .light-group-heading h3{margin:0;font-size:13px;}',
  '.floorplan-controls .light-group-buttons{display:flex;gap:5px;}',
  '.floorplan-controls .light-group-buttons button{font-size:12px;padding:4px 9px;}',
  '.floorplan-controls .light-group-buttons [data-light-command="turn_on"]:not(:disabled){background:#f4c46b22;border-color:#f4c46b60;color:var(--panel-active);}',
  '.floorplan-controls[data-room-directory] .floor-room-group + .floor-room-group{margin-top:14px;}',
  '.floorplan-controls .entry-device-controls{margin:12px 0 16px;padding:9px;border:1px solid var(--dash-line);border-radius:10px;background:var(--dash-nav);}',
  '.floorplan-controls .entry-device-controls h3{margin:0 0 6px;font-size:13px;}',
  '.floorplan-controls .entry-device-controls .entrance-lock{margin:0 0 6px;}',
  '.floorplan-controls .entry-device-controls summary{display:none;}',
  '.floorplan-controls[data-room-directory] .floor-room-list{margin-inline-start:8px;padding-inline-start:8px;border-inline-start:1px solid var(--dash-line);}',
  '.dashboard-shell .floorplan-controls .floor-room-toggle{display:inline-flex;align-items:center;gap:8px;padding:4px 2px;border:0;background:transparent;font-weight:650;text-align:start;}',
  '.floorplan-controls .floor-room-toggle::before{content:"";width:6px;height:6px;border:solid var(--panel-muted);border-width:0 1.5px 1.5px 0;transform:rotate(-45deg);}',
  '.floorplan-controls .floor-room-toggle[aria-expanded="true"]::before{transform:rotate(45deg);}',
  '.floorplan-controls .control-row{padding:3px 0;border-top:1px solid var(--panel-border);}',
  '.floorplan-controls button{cursor:pointer;background:#ffffff10;border:1px solid var(--panel-border);color:var(--panel-text);border-radius:9px;font:inherit;padding:5px 10px;min-height:40px;}',
  '.floorplan-controls button:focus-visible,.floorplan-controls summary:focus-visible{outline:2px solid var(--panel-active);outline-offset:2px;}',
  '.floorplan-controls .close-controls{width:40px;font-size:21px;line-height:1;}',
  '.floorplan-controls .device-state{min-width:96px;color:var(--panel-muted);}',
  '.floorplan-controls .device-state[aria-pressed="true"]{color:var(--panel-active);background:#f4bd5818;border-color:#f4bd5870;}',
  '.floorplan-controls button:disabled{cursor:default;opacity:.6;}',
  '.floorplan-controls footer{justify-content:flex-start;margin-top:10px;}',
  '.floorplan-controls:not([data-single-room]) details+details{border-top:1px solid var(--panel-border);}',
  '.floorplan-controls .cover-state{margin-left:auto;color:var(--panel-muted);}',
  '.floorplan-controls .control-row[hidden]{display:none;}',
  '.floorplan-controls .thermostat-slot{margin-top:10px;padding:4px;border:1px solid var(--dash-line);border-radius:12px;background:var(--dash-card);color:var(--dash-text);color-scheme:dark;',
  '--ha-card-background:var(--dash-card);--ha-card-border-width:0;--ha-card-box-shadow:none;--primary-text-color:var(--dash-text);--secondary-text-color:var(--dash-muted);--disabled-text-color:var(--dash-inactive);--divider-color:var(--dash-line);--primary-color:var(--dash-accent);--accent-color:var(--dash-accent);}',
  '.floorplan-controls .control-error:empty{display:none;}',
  '.floorplan-controls .control-error{color:#ffb5ad;margin:8px 0 0;}',
  '.dashboard-shell .dashboard-drawer-slot{--drawer-width:clamp(300px,29vw,350px);position:relative;flex:0 0 0;min-width:0;height:0;overflow:hidden;margin-inline-start:-8px;transition:flex-basis 220ms ease,margin-inline-start 220ms ease;}',
  '.dashboard-shell .dashboard-drawer-slot[data-open]{flex-basis:var(--drawer-width);height:auto;margin-inline-start:0;}',
  '.dashboard-shell .dashboard-drawer-slot .floorplan-controls{position:relative;inset:auto;width:var(--drawer-width);max-height:var(--drawer-height,70vh);min-height:0;background:linear-gradient(152deg,rgba(46,61,76,.96),rgba(19,30,41,.96) 54%);transform:translateX(14px);}',
  '.dashboard-shell .dashboard-drawer-slot .floorplan-controls.is-visible{transform:none;}',
  '.floorplan-controls[data-climate-menu] details+details{border-top:0;}',
  '.floorplan-controls[data-climate-menu] details > :not(.thermostat-slot){display:none;}',
  '.floorplan-controls[data-climate-menu] .thermostat-slot{margin:0 0 10px;}',
  '.dashboard-shell .floorplan-controls header{padding:12px 14px;flex-shrink:0;}',
  '.dashboard-shell .floorplan-controls h2{font-size:18px;line-height:1.25;overflow-wrap:anywhere;}',
  '.dashboard-shell .floorplan-controls .drawer-status{margin:4px 0 0;color:var(--panel-active);font-size:12px;}',
  '.dashboard-shell .floorplan-controls .drawer-status:empty{display:none;}',
  '.dashboard-shell .floorplan-controls .panel-body{padding:10px 14px 14px;}',
  '.dashboard-shell .floorplan-controls .control-row{gap:6px;flex-wrap:wrap;padding:4px 0;}',
  '.dashboard-shell .floorplan-controls button{min-height:44px;}',
  '.dashboard-shell .floorplan-controls .close-controls{width:44px;flex:0 0 44px;}',
  '.dashboard-shell .floorplan-controls footer{flex-wrap:wrap;}',
  '.dashboard-stage .zone-control.icon-status-partial-on .zone-control-bg{fill:#322a22;stroke:#c99955;}',
  '.dashboard-stage .zone-control.icon-status-all-on .zone-control-bg{fill:#443321;stroke:#f4c46b;}',
  '.dashboard-stage .zone-control.icon-status-unavailable .zone-control-bg{stroke:#d77c72;}',
  '.dashboard-stage .zone-control[aria-expanded="true"] .zone-control-bg{stroke:#f4c46b;stroke-width:3;}',
  '.dashboard-shell .floorplan-controls .light-card{display:grid;grid-template-columns:36px minmax(0,1fr) auto;column-gap:9px;row-gap:3px;margin:0 0 6px;padding:7px;border:1px solid #ffffff0b;border-radius:12px;background:var(--dash-card);}',
  '.floorplan-controls .light-card[data-on]{background:linear-gradient(120deg,#393b3a,#29313a);border-color:#f4c46b2e;}',
  '.floorplan-controls .light-card[data-unavailable]{background:#29333d;}',
  '.floorplan-controls .light-icon{display:grid;place-items:center;width:36px;height:36px;border-radius:10px;background:#ffffff0d;color:var(--dash-inactive);}',
  '.floorplan-controls .light-card[data-on] .light-icon{background:#f4c46b26;color:var(--dash-accent);}',
  '.floorplan-controls .light-icon svg{width:20px;height:20px;}',
  '.floorplan-controls .light-card strong,.floorplan-controls .light-status{display:block;overflow-wrap:anywhere;}',
  '.floorplan-controls .light-card strong{font-size:13px;}',
  '.floorplan-controls .light-status{color:var(--dash-muted);font-size:12px;}',
  '.floorplan-controls .light-card[data-unavailable] .light-status{color:#ffc2a9;}',
  '.dashboard-shell .floorplan-controls .light-toggle{display:grid;place-items:center;width:50px;min-width:44px;min-height:44px;padding:0;border:none;background:transparent;}',
  '.floorplan-controls .light-track{width:38px;height:22px;padding:3px;border-radius:12px;background:#536777;transition:background 180ms ease;}',
  '.floorplan-controls .light-track::before{content:"";display:block;width:16px;height:16px;border-radius:50%;background:#f3f6f9;transition:transform 180ms ease;}',
  '.floorplan-controls .light-toggle[aria-checked="true"] .light-track{background:linear-gradient(110deg,#ffcf78,#e6a444);}',
  '.floorplan-controls .light-toggle[aria-checked="true"] .light-track::before{transform:translateX(16px);}',
  '.floorplan-controls .light-brightness{display:block;grid-column:2 / -1;width:100%;margin:0;min-height:32px;accent-color:var(--dash-accent);}',
  '.floorplan-controls .light-brightness[hidden]{display:none;}',
  '.floorplan-controls .appliance-card,.floorplan-controls .entrance-lock{margin-top:12px;padding:10px;border:1px solid var(--panel-border);border-radius:12px;background:var(--dash-card);}',
  '.floorplan-controls .entrance-lock .control-row{border-top:0;}',
  '.floorplan-controls .entrance-lock-state{display:block;color:var(--dash-muted);}',
  '.floorplan-controls .appliance-card h3{margin:0 0 8px;font-size:15px;}',
  '.floorplan-controls .appliance-status{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 10px;margin:0 0 10px;}',
  '.floorplan-controls .appliance-status dt{font-size:11px;color:var(--panel-muted);}',
  '.floorplan-controls .appliance-status dd{margin:0;overflow-wrap:anywhere;}',
  '.floorplan-controls .appliance-setting{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.4fr);align-items:center;gap:6px;margin-top:6px;}',
  '.floorplan-controls .appliance-setting select,.floorplan-controls .appliance-setting input{width:100%;min-width:0;min-height:44px;box-sizing:border-box;border:1px solid var(--panel-border);border-radius:8px;background:#263644;color:var(--panel-text);font:inherit;padding:4px 7px;color-scheme:dark;}',
  '.floorplan-controls .appliance-number{display:flex;gap:4px;}',
  '.floorplan-controls .light-brightness:focus-visible{outline:2px solid var(--dash-accent);outline-offset:1px;}',
  '.floorplan-controls .light-card .light-details{grid-column:2/-1;justify-self:start;}',
  '.floorplan-controls footer [data-command="turn_on"]:not(:disabled){background:var(--dash-warm);color:var(--dash-warm-text);border-color:#f4c46b85;}',
  '@media(prefers-reduced-motion:reduce){.floorplan-controls .light-track,.floorplan-controls .light-track::before{transition:none;}}',
  '.floorplan-controls .weather-panel[hidden]{display:none;}',
  '.floorplan-controls .weather-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin-bottom:10px;}',
  '.floorplan-controls .weather-tabs button{min-width:0;padding:5px 3px;font-size:12px;}',
  '.floorplan-controls .weather-tabs [aria-selected="true"]{background:var(--dash-warm);border-color:#f4c46b80;color:var(--dash-warm-text);}',
  '.floorplan-controls .weather-current,.floorplan-controls .weather-metric,.floorplan-controls .weather-forecast-row{background:var(--dash-card);border:1px solid var(--dash-line);border-radius:12px;padding:9px;}',
  '.floorplan-controls .weather-current{display:flex;gap:10px;align-items:center;margin-bottom:9px;}',
  '.floorplan-controls .weather-current .dashboard-icon{width:36px;height:36px;flex-basis:36px;color:var(--dash-accent);}',
  '.floorplan-controls .weather-current strong{display:block;font-size:22px;line-height:1.15;}',
  '.floorplan-controls .weather-content small,.floorplan-controls .weather-note,.floorplan-controls .weather-metric dt{color:var(--dash-muted);}',
  '.floorplan-controls .weather-metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:0;}',
  '.floorplan-controls .weather-metric dt{font-size:11px;}',
  '.floorplan-controls .weather-metric dd{margin:3px 0 0;font-weight:650;}',
  '.floorplan-controls .weather-forecast-list{margin:0;padding:0;display:grid;gap:5px;list-style:none;}',
  '.floorplan-controls .weather-forecast-row{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:7px;}',
  '.floorplan-controls .weather-forecast-row .dashboard-icon{color:var(--dash-accent);}',
  '.floorplan-controls .weather-forecast-row strong,.floorplan-controls .weather-forecast-row small{display:block;}',
  '.floorplan-controls .weather-forecast-value{text-align:end;}',
  '.floorplan-controls .weather-note{margin:8px 0;}',
  '.floorplan-controls .media-panel{--sidebar-mini-player-card-background:var(--dash-card);--sidebar-mini-player-accent-color:var(--dash-accent);--sidebar-mini-player-border-radius:12px;--primary-text-color:var(--dash-text);--secondary-text-color:var(--dash-muted);}',
  '.floorplan-controls .media-panel sidebar-mini-player-card{display:block;}',
  '.floorplan-controls .media-panel p{margin:8px 0;color:var(--dash-muted);}',
  '@media(max-width:760px),(orientation:portrait){.dashboard-shell .dashboard-drawer-slot{position:fixed;z-index:4;inset:auto 0 max(8px,env(safe-area-inset-bottom)) 0;width:min(540px,calc(100% - 16px));margin-inline:auto;border-radius:var(--panel-radius,16px);pointer-events:none;overflow:visible;transition:none;}.dashboard-shell .dashboard-drawer-slot[data-open]{margin-inline:auto;}.dashboard-shell .dashboard-drawer-slot .floorplan-controls{width:100%;max-height:min(53vh,var(--drawer-height,70vh));max-height:min(53dvh,var(--drawer-height,70vh));transform:translateY(16px);}.dashboard-shell .dashboard-drawer-slot .floorplan-controls.is-visible{pointer-events:auto;transform:none;}}',
  '.dashboard-shell[data-apple-touch] .dashboard-drawer-slot{transition:none;}',
  '.dashboard-shell[data-apple-touch] .floorplan-controls{--panel-motion:120ms;-webkit-backdrop-filter:none;backdrop-filter:none;}',
  '.dashboard-shell[data-apple-touch] #floorplan-popup-backdrop,.dashboard-shell[data-apple-touch] #basement-popup-backdrop{transition:none;}',
  '.dashboard-shell[data-ground-room-zoom][data-ground-floor] .dashboard-drawer-slot,.dashboard-shell[data-ground-room-zoom][data-ground-floor] #floorplan-popup-backdrop{transition:none;}',
  '.dashboard-shell[data-ground-room-zoom][data-ground-floor] .floorplan-controls{-webkit-backdrop-filter:none;backdrop-filter:none;}',
  '@media(prefers-reduced-motion:reduce){.dashboard-shell .dashboard-drawer-slot,.dashboard-shell .dashboard-drawer-slot .floorplan-controls{transition:none;}}'
].join('');
host.append(style);
const panel = doc.createElement('section');
panel.id = 'floorplan-room-controls';
panel.className = 'floorplan-controls';
panel.setAttribute('role', 'dialog');
panel.setAttribute('aria-label', 'Room controls');
panel.setAttribute('aria-hidden', 'true');
panel.setAttribute('inert', '');
panel.innerHTML = '<header><div><h2>Room controls</h2><p class="drawer-status"></p></div><button type="button" class="close-controls" aria-label="Close controls">&times;</button></header>' +
  '<div class="panel-body"></div>';
const drawer = doc.createElement('div');
drawer.className = 'dashboard-drawer-slot';
drawer.append(panel);
layout.append(drawer);
const body = panel.querySelector('.panel-body');
const directory = doc.createElement('div');
directory.hidden = true;
body.append(directory);
const title = panel.querySelector('h2');
const statusLine = panel.querySelector('.drawer-status');
const closeButton = panel.querySelector('.close-controls');
const sections = {};
const upstairsLighting = [];
let currentHass;
let opener;
let focusReturn;
let selected;
const modeTitles = {all:'Room controls', climate:'Climate', camera:'Cameras', scene:'Scenes', weather:'Weather', media:'Mini Player'};
let mode = 'all';
let selectedDoor;
let zoomArea;
let positionedZoom;
function showDirectory() {
  directory.replaceChildren();
  const states = currentHass && currentHass.states;
  for (const id of Object.keys(states || {}).filter(id => id.startsWith(mode + '.')).sort()) {
    const info = states[id];
    const item = doc.createElement('div');
    item.className = 'control-row';
    const name = doc.createElement('span');
    name.textContent = (info.attributes && info.attributes.friendly_name) || id;
    const details = doc.createElement('button');
    details.type = 'button';
    details.textContent = 'Details';
    details.setAttribute('aria-label', 'Details for ' + name.textContent);
    details.addEventListener('click', () => details.dispatchEvent(new view.CustomEvent('hass-more-info', {
      bubbles:true, composed:true, detail:{entityId:id}
    })));
    item.append(name, details);
    directory.append(item);
  }
}
const weatherPanel = doc.createElement('section');
weatherPanel.className = 'weather-panel';
weatherPanel.hidden = true;
weatherPanel.innerHTML = '<div class="weather-tabs" role="tablist" aria-label="Weather forecast"></div>' +
  '<div class="weather-content" id="floorplan-weather-content" role="tabpanel"></div>';
body.append(weatherPanel);
const weatherTabs = weatherPanel.querySelector('.weather-tabs');
const weatherContent = weatherPanel.querySelector('.weather-content');
const weatherViews = [['today','Today'], ['hourly','Hourly'], ['daily','5-Day Forecast']];
let weatherHass;
let weatherOpen = false;
let weatherTab = 'today';
let forecasts = {};

function weatherEntity() {
  return weatherHass && weatherHass.states && weatherHass.states[svg.dashboardWeatherEntity];
}
function weatherAvailable(entity) {
  return svg.dashboardWeatherAvailable(entity);
}
function weatherNode(tag, text, className) {
  const node = doc.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function weatherNote(text) {
  const note = weatherNode('p', text, 'weather-note');
  note.setAttribute('role', 'status');
  weatherContent.append(note);
}
function formatNumber(value, unit) {
  value = svg.dashboardWeatherNumber(value);
  if (!Number.isFinite(value)) return '';
  return String(Math.round(value * 10) / 10) + (unit ? (unit === '%' ? '' : ' ') + unit : '');
}
function formatDate(date, options, locale = []) {
  const zone = weatherHass && weatherHass.config && weatherHass.config.time_zone;
  try { return date.toLocaleString(locale, {...options, ...(zone ? {timeZone:zone} : {})}); }
  catch (error) { return date.toLocaleString(locale, options); }
}
function dayKey(date) {
  return formatDate(date, {year:'numeric',month:'2-digit',day:'2-digit'}, 'en-CA');
}
function weatherDate(value) {
  if (typeof value !== 'string' || !Number.isFinite(Date.parse(value))) return;
  return new Date(value);
}
function temps(row, unit, daily) {
  const high = formatNumber(row.temperature, unit);
  const low = daily && formatNumber(row.templow, unit);
  return [high, low].filter(Boolean).join(' / ');
}
function precip(row, unit) {
  if (Number.isFinite(row.precipitation_probability)) return formatNumber(row.precipitation_probability, '%') + ' precip.';
  if (unit && Number.isFinite(row.precipitation)) return formatNumber(row.precipitation, unit) + ' precip.';
  return '';
}
function supportedForecast(entity, type) {
  const features = entity && entity.attributes && Number(entity.attributes.supported_features);
  return Boolean(features & (type === 'daily' ? 1 : 2));
}

function renderToday(entity, unit, attrs) {
  const summary = weatherNode('div', '', 'weather-current');
  summary.append(svg.dashboardWeatherIcon(entity.state));
  const condition = weatherNode('div');
  const temperature = formatNumber(attrs.temperature, unit);
  condition.append(weatherNode('strong', temperature || '—'),
    weatherNode('small', svg.dashboardWeatherLabel(entity.state)));
  summary.append(condition);
  weatherContent.append(summary);
  if (!temperature) weatherNote(svg.dashboardWeatherEntity + ' has no current temperature.');
  const daily = forecasts.daily;
  const now = new Date();
  const today = daily && daily.rows.find(row => {
    const date = weatherDate(row.datetime);
    return date && dayKey(date) === dayKey(now);
  });
  const sun = weatherHass.states['sun.demo_sun'];
  const solar = weatherAvailable(sun) && sun.attributes ? sun.attributes : {};
  function todayTime(value) {
    const date = weatherDate(value);
    return date && dayKey(date) === dayKey(now)
      ? formatDate(date, {hour:'numeric',minute:'2-digit'}) : '';
  }
  const fields = [
    ['Feels like', formatNumber(attrs.apparent_temperature, unit)],
    ['High', today && formatNumber(today.temperature, unit)],
    ['Low', today && formatNumber(today.templow, unit)],
    ['Humidity', formatNumber(attrs.humidity, '%')],
    ['Wind', attrs.wind_speed_unit ? formatNumber(attrs.wind_speed, attrs.wind_speed_unit) : ''],
    ['Precipitation chance', formatNumber(today && Number.isFinite(today.precipitation_probability)
      ? today.precipitation_probability : attrs.precipitation_probability, '%')],
    ['Sunrise', todayTime(attrs.sunrise || solar.next_rising)],
    ['Sunset', todayTime(attrs.sunset || solar.next_setting)]
  ].filter(field => field[1]);
  if (fields.length) {
    const grid = weatherNode('dl', '', 'weather-metrics');
    for (const field of fields) {
      const card = weatherNode('div', '', 'weather-metric');
      card.append(weatherNode('dt', field[0]), weatherNode('dd', field[1]));
      grid.append(card);
    }
    weatherContent.append(grid);
  }
  if (daily && daily.status === 'loading') weatherNote('Loading today’s forecast…');
  if (daily && daily.status === 'unavailable') weatherNote('Today’s forecast is unavailable.');
}

function renderForecast(entity, unit, attrs) {
  if (!supportedForecast(entity, weatherTab)) {
    weatherNote(weatherTab === 'hourly' ? 'This provider does not offer an hourly forecast.' : 'This provider does not offer a daily forecast.');
    return;
  }
  const forecast = forecasts[weatherTab];
  if (!forecast || forecast.status === 'loading') {
    weatherNote('Loading forecast…');
    return;
  }
  const daily = weatherTab === 'daily';
  const rows = forecast.rows.filter(row => weatherDate(row.datetime)).slice(0, daily ? 5 : 12);
  if (!rows.length) {
    weatherNote('Forecast unavailable.');
    return;
  }
  const list = weatherNode('ul', '', 'weather-forecast-list');
  for (const row of rows) {
    const item = weatherNode('li', '', 'weather-forecast-row');
    const date = weatherDate(row.datetime);
    const when = formatDate(date, daily ? {weekday:'short',month:'short',day:'numeric'} : {hour:'numeric',minute:'2-digit'});
    const value = weatherNode('div', '', 'weather-forecast-value');
    value.append(weatherNode('strong', temps(row, unit, daily) || '—'), weatherNode('small', precip(row, attrs.precipitation_unit)));
    const heading = weatherNode('div');
    heading.append(weatherNode('strong', when), weatherNode('small', svg.dashboardWeatherLabel(row.condition)));
    item.append(svg.dashboardWeatherIcon(row.condition), heading, value);
    list.append(item);
  }
  weatherContent.append(list);
}
function renderWeather() {
  if (!weatherOpen) return;
  weatherContent.replaceChildren();
  const entity = weatherEntity();
  if (!entity) {
    const weatherIds = Object.keys(weatherHass && weatherHass.states || {})
      .filter(id => id.startsWith('weather.')).sort();
    weatherNote(svg.dashboardWeatherEntity + ' was not found in Home Assistant.');
    if (weatherIds.length) weatherNote('Available weather entities: ' + weatherIds.join(', '));
    return;
  }
  if (!weatherAvailable(entity)) {
    weatherNote('Current weather is unavailable. ' + svg.dashboardWeatherEntity + ' reports ' + (entity.state || 'no state') + '.');
    return;
  }
  const attrs = entity.attributes || {};
  const units = weatherHass.config && weatherHass.config.unit_system;
  const unit = attrs.temperature_unit || (units && units.temperature);
  if (weatherTab === 'today') renderToday(entity, unit, attrs);
  else renderForecast(entity, unit, attrs);
}

function releaseForecasts() {
  const previous = forecasts;
  forecasts = {};
  for (const item of Object.values(previous)) {
    view.clearTimeout(item.timeout);
    if (item.unsubscribe) Promise.resolve().then(() => item.unsubscribe()).catch(() => {});
  }
}
function requestForecast(type) {
  const entity = weatherEntity();
  if (!weatherOpen || !weatherAvailable(entity) || forecasts[type] || !supportedForecast(entity, type)) return;
  const connection = weatherHass && weatherHass.connection;
  const request = {status:'loading', rows:[]};
  forecasts[type] = request;
  const current = () => weatherOpen && forecasts[type] === request;
  const fail = () => {
    if (!current()) return;
    view.clearTimeout(request.timeout);
    request.status = 'unavailable';
    renderWeather();
  };
  if (!connection || typeof connection.subscribeMessage !== 'function') {
    fail();
    return;
  }
  request.timeout = view.setTimeout(fail, 12000);
  try {
    Promise.resolve(connection.subscribeMessage(message => {
      if (!current()) return;
      view.clearTimeout(request.timeout);
      request.rows = Array.isArray(message && message.forecast) ? message.forecast.filter(Boolean) : [];
      request.status = request.rows.length ? 'ready' : 'unavailable';
      renderWeather();
    }, {type:'weather/subscribe_forecast', entity_id:svg.dashboardWeatherEntity, forecast_type:type}))
      .then(unsubscribe => {
        if (typeof unsubscribe !== 'function') return;
        if (current()) request.unsubscribe = unsubscribe;
        else return unsubscribe();
      }).catch(fail);
  } catch (error) { fail(); }
}
function selectWeatherTab(key, focus = false) {
  weatherTab = key;
  for (const button of weatherTabs.children) {
    const active = button.dataset.weatherTab === key;
    button.setAttribute('aria-selected', String(active));
    button.tabIndex = active ? 0 : -1;
    if (active) {
      weatherContent.setAttribute('aria-labelledby', button.id);
      if (focus) button.focus();
    }
  }
  requestForecast(key === 'today' ? 'daily' : key);
  renderWeather();
}
weatherViews.forEach(([key, name], index) => {
  const tab = weatherNode('button', name);
  tab.type = 'button';
  tab.id = 'floorplan-weather-tab-' + key;
  tab.dataset.weatherTab = key;
  tab.setAttribute('role', 'tab');
  tab.setAttribute('aria-controls', weatherContent.id);
  tab.addEventListener('click', () => selectWeatherTab(key));
  tab.addEventListener('keydown', event => {
    const count = weatherViews.length;
    const targets = {ArrowLeft:(index+count-1)%count, ArrowRight:(index+1)%count, Home:0, End:count-1};
    if (targets[event.key] === undefined) return;
    event.preventDefault();
    selectWeatherTab(weatherViews[targets[event.key]][0], true);
  });
  weatherTabs.append(tab);
});
function setWeatherVisible(open) {
  if (weatherOpen === open) return;
  weatherOpen = open;
  weatherPanel.hidden = !open;
  if (open) selectWeatherTab('today');
  else releaseForecasts();
}
svg.updateDashboardWeather = nextHass => {
  const before = weatherEntity();
  const oldSun = weatherHass && weatherHass.states && weatherHass.states['sun.demo_sun'];
  weatherHass = nextHass;
  if (!weatherOpen) return;
  requestForecast(weatherTab === 'today' ? 'daily' : weatherTab);
  const newSun = nextHass && nextHass.states && nextHass.states['sun.demo_sun'];
  if (before !== weatherEntity() || oldSun !== newSun) renderWeather();
};
svg.updateDashboardWeather(hass);
let confirmDoor;
const isOpen = () => panel.classList.contains('is-visible');
const floorplanHost = host.getRootNode().host;
const liveHass = () => (floorplanHost && floorplanHost.hass) || currentHass;
const entityState = id => {
  const connection = liveHass();
  return connection && connection.states[id];
};
const state = id => entityState(id) && entityState(id).state;
const attributes = id => (entityState(id) && entityState(id).attributes) || {};
const brightnessModes = ['brightness', 'color_temp', 'hs', 'xy', 'rgb', 'rgbw', 'rgbww', 'white'];
function dimmable(id) {
  const modes = attributes(id).supported_color_modes;
  return id.startsWith('light.') && Array.isArray(modes) && modes.some(mode => brightnessModes.includes(mode));
}
function brightness(id) {
  const value = attributes(id).brightness;
  if (Number.isFinite(value) && value >= 1 && value <= 255) return Math.max(1, Math.round(value / 255 * 100));
}
const available = id => state(id) === 'on' || state(id) === 'off';
const label = value => value ? value[0].toUpperCase() + value.slice(1) : 'Unavailable';
const covers = ['open', 'closed', 'opening', 'closing'];
const entranceLockId = 'lock.demo_outdoor_front_door';
const entranceDoor = svg.querySelector('#front-door-swing');

const mediaPanel = doc.createElement('section');
mediaPanel.className = 'media-panel';
mediaPanel.hidden = true;
const mediaNote = doc.createElement('p');
mediaNote.setAttribute('role', 'status');
mediaPanel.append(mediaNote);
body.append(mediaPanel);
const mediaTag = 'sidebar-mini-player-card';
let mediaCard;
let mediaHass;
const mediaSize = new view.ResizeObserver(entries => {
  mediaNote.hidden = entries[0].contentRect.height > 0;
});
function updateMedia() {
  if (mediaPanel.hidden) return;
  if (!view.customElements.get(mediaTag)) {
    mediaNote.textContent = 'The simulated media player is unavailable.';
    return;
  }
  if (!mediaCard) {
    mediaCard = doc.createElement(mediaTag);
    mediaCard.setConfig({type:'custom:' + mediaTag});
  }
  const client = liveHass();
  const updated = client && client !== mediaHass;
  if (updated) {
    mediaHass = client;
    mediaCard.hass = client;
  }
  const mount = !mediaCard.parentElement;
  if (mount) {
    mediaNote.textContent = 'Play or resume media to see controls here.';
    mediaPanel.prepend(mediaCard);
    mediaSize.observe(mediaCard);
  }
  if (updated || mount) mediaNote.hidden = mediaCard.offsetHeight > 0;
}
function setMediaVisible(visible) {
  mediaPanel.hidden = !visible;
  if (visible) {
    updateMedia();
  } else if (mediaCard && mediaCard.parentElement) {
    mediaSize.disconnect();
    mediaCard.remove();
    mediaNote.hidden = false;
  }
}

function command(domain, service, ids, feedback, options = {}) {
  if (!ids.length) {
    feedback.textContent = 'The selected device is unavailable.';
    return;
  }
  const client = liveHass();
  feedback.textContent = '';
  const failed = error => {
    feedback.textContent = 'The simulation could not complete ' + domain + '.' + service +
      (error && error.message ? '. ' + error.message : '.');
  };
  try {
    if (!client || typeof client.callService !== 'function') {
      feedback.textContent = 'Simulation controls are unavailable in this view.';
      return;
    }
    return Promise.resolve(client.callService(domain, service, {
      ...options,
      entity_id: ids.length === 1 ? ids[0] : ids
    })).catch(failed);
  } catch (failure) { failed(failure); }
}

const houseLights = new Set();
function createLightGroupControls(name, ids) {
  const element = doc.createElement('div');
  element.className = 'light-group-controls';
  element.hidden = true;
  element.innerHTML = '<div class="light-group-heading"><h3></h3><div class="light-group-buttons">' +
    '<button type="button" data-light-command="turn_on">Turn On</button>' +
    '<button type="button" data-light-command="turn_off">Turn Off</button>' +
    '</div></div><p class="control-error" role="status"></p>';
  element.querySelector('h3').textContent = name;
  const feedback = element.querySelector('.control-error');
  const on = element.querySelector('[data-light-command="turn_on"]');
  const off = element.querySelector('[data-light-command="turn_off"]');
  on.setAttribute('aria-label', 'Turn on ' + name + ' lights');
  off.setAttribute('aria-label', 'Turn off ' + name + ' lights');
  on.addEventListener('click', () => command('homeassistant', 'turn_on', Array.from(ids).filter(id => state(id) === 'off'), feedback));
  off.addEventListener('click', () => command('homeassistant', 'turn_off', Array.from(ids).filter(id => state(id) === 'on'), feedback));
  function refreshButtons() {
    const values = Array.from(ids, state);
    on.disabled = !values.includes('off');
    off.disabled = !values.includes('on');
  }
  return {element, refreshButtons};
}
const houseControls = createLightGroupControls('Whole house', houseLights);
body.append(houseControls.element);
const entryControls = doc.createElement('section');
entryControls.className = 'entry-device-controls';
entryControls.hidden = true;
entryControls.innerHTML = '<h3>Doors &amp; Locks</h3>';
body.append(entryControls);
const floorGroups = {};
for (const [id, name] of [['ground', 'Ground Floor'], ['floor-1', 'Floor 1'], ['basement', 'Basement'], ['backyard', 'Backyard']]) {
  const lights = new Set();
  const controls = createLightGroupControls(name, lights);
  const element = doc.createElement('section');
  element.className = 'floor-room-group';
  element.dataset.roomFloor = id;
  const list = doc.createElement('div');
  list.className = 'floor-room-list';
  list.id = 'floorplan-room-list-' + id;
  const toggle = doc.createElement('button');
  toggle.className = 'floor-room-toggle';
  toggle.type = 'button';
  toggle.textContent = name;
  toggle.setAttribute('aria-controls', list.id);
  controls.element.querySelector('h3').replaceChildren(toggle);
  let expanded;
  function updateList(directory) {
    if (directory && expanded === undefined) {
      expanded = Boolean(svg.querySelector('[data-floor-layer="' + id + '"][data-floor-active]'));
    }
    list.hidden = directory && !expanded;
    toggle.setAttribute('aria-expanded', String(!list.hidden));
  }
  toggle.addEventListener('click', () => {
    expanded = !expanded;
    updateList(true);
  });
  element.append(controls.element, list);
  body.append(element);
  floorGroups[id] = {element, controls, lights, list, updateList};
}

function createEntranceLock() {
  const lock = doc.createElement('section');
  lock.className = 'entrance-lock';
  lock.setAttribute('aria-label', 'Front door lock');
  lock.innerHTML = '<div class="control-row"><span><strong>Front Door Lock</strong><span class="entrance-lock-state" role="status"></span></span>' +
    '<button type="button" class="device-state"></button></div><p class="control-error" role="status"></p>';
  const status = lock.querySelector('.entrance-lock-state');
  const button = lock.querySelector('button');
  const feedback = lock.querySelector('.control-error');
  const actionFor = value => value === 'locked' ? 'unlock' : value === 'unlocked' || value === 'open' ? 'lock' : '';
  let pending = false;
  status.title = entranceLockId;
  function update() {
    const entity = entityState(entranceLockId);
    const value = entity && entity.state;
    const action = actionFor(value);
    const text = entity ? label(value) : 'Entity not found';
    if (status.textContent !== text) status.textContent = text;
    const disabled = pending || !action;
    const caption = pending ? 'Sending…' : action ? label(action) : '—';
    const ariaLabel = action ? label(action) + ' front door' : 'Front door lock';
    if (button.disabled !== disabled) button.disabled = disabled;
    if (button.textContent !== caption) button.textContent = caption;
    if (button.getAttribute('aria-label') !== ariaLabel) button.setAttribute('aria-label', ariaLabel);
  }
  button.addEventListener('click', () => {
    const action = actionFor(state(entranceLockId));
    if (pending || !action) return;
    pending = true;
    update();
    Promise.resolve(command('lock', action, [entranceLockId], feedback)).then(() => {
      pending = false;
      update();
    });
  });
  return {element:lock, update};
}

function setSummary(section, text) {
  if (section.status.textContent !== text) section.status.textContent = text;
  if (panel.hasAttribute('data-single-room') && sections[selected] === section) statusLine.textContent = text;
}
const laundryFields = [
  ['Machine state', 'sensor', 'machine_state'],
  ['Job state', 'sensor', 'job_state'],
  ['Progress', 'sensor', 'progress'],
  ['Completion time', 'sensor', 'completion_time'],
  ['Power', 'binary_sensor', 'power'],
  ['Remote control', 'binary_sensor', 'remote_control'],
  ['Child lock', 'binary_sensor', 'child_lock'],
  ['Energy', 'sensor', 'energy']
];
const laundryUpdates = [];
function addLaundryControls(details) {
  for (const appliance of ['washer', 'dryer']) {
    const entityId = (domain, suffix) => domain + '.demo_laundry_room_' + appliance + (suffix ? '_' + suffix : '');
    const section = doc.createElement('section');
    section.className = 'appliance-card';
    section.dataset.appliance = appliance;
    section.innerHTML = '<h3></h3><dl class="appliance-status"></dl><p class="control-error" role="status"></p>';
    section.querySelector('h3').textContent = label(appliance);
    const status = section.querySelector('dl');
    const feedback = section.querySelector('.control-error');
    details.append(section);
    const fields = appliance === 'dryer'
      ? laundryFields.concat([['Wrinkle prevent active', 'binary_sensor', 'wrinkle_prevent_active']])
      : laundryFields;
    for (const [name, domain, suffix] of fields) {
      const item = doc.createElement('div');
      item.innerHTML = '<dt></dt><dd></dd>';
      item.firstElementChild.textContent = name;
      const value = item.lastElementChild;
      status.append(item);
      const id = entityId(domain, suffix);
      laundryUpdates.push(() => {
        const raw = state(id);
        const unit = attributes(id).unit_of_measurement;
        let text = 'Unavailable';
        if (raw && raw !== 'unavailable' && raw !== 'unknown') {
          if (suffix === 'completion_time') {
            const date = weatherDate(raw);
            if (date) text = date.toLocaleString([], {month:'short', day:'numeric', hour:'numeric', minute:'2-digit'});
          } else {
            text = label(raw.replace(/_/g, ' ')) + (unit ? (unit === '%' ? '' : ' ') + unit : '');
          }
        }
        if (value.textContent !== text) value.textContent = text;
      });
    }
    const settings = [['Operation', '']];
    if (appliance === 'washer') {
      settings.push(['Soil level', 'soil_level'], ['Spin level', 'spin_level'], ['Water temperature', 'water_temperature']);
    }
    for (const [name, suffix] of settings) {
      const id = entityId('select', suffix);
      const row = doc.createElement('label');
      row.className = 'appliance-setting';
      const select = doc.createElement('select');
      row.append(name, select);
      section.insertBefore(row, feedback);
      let previous;
      function renderSelect() {
        const entity = entityState(id);
        if (entity === previous && select.options.length) return;
        previous = entity;
        const options = attributes(id).options;
        const current = state(id);
        select.disabled = !current || current === 'unavailable' || current === 'unknown' ||
          !Array.isArray(options) || !options.length;
        select.replaceChildren();
        if (select.disabled || !options.includes(current)) {
          const placeholder = doc.createElement('option');
          placeholder.textContent = select.disabled ? 'Unavailable' : 'Choose…';
          placeholder.value = '';
          placeholder.disabled = true;
          select.append(placeholder);
        }
        if (!select.disabled) {
          for (const option of options) {
            const item = doc.createElement('option');
            item.value = option;
            item.textContent = label(option.replace(/_/g, ' '));
            select.append(item);
          }
        }
        select.value = !select.disabled && options.includes(current) ? current : '';
      }
      laundryUpdates.push(renderSelect);
      select.addEventListener('change', () => {
        const option = select.value;
        const current = state(id);
        const options = attributes(id).options;
        select.value = Array.isArray(options) && options.includes(current) ? current : '';
        if (!select.disabled && Array.isArray(options) && options.includes(option) && option !== current) {
          command('select', 'select_option', [id], feedback, {option});
        }
      });
    }
    if (appliance === 'washer') {
      const id = entityId('number', 'rinse_cycles');
      const row = doc.createElement('form');
      row.className = 'appliance-setting';
      row.innerHTML = '<label for="laundry-rinse-cycles">Rinse cycles</label><span class="appliance-number"><input id="laundry-rinse-cycles" type="number" required><button type="submit">Set</button></span>';
      const input = row.querySelector('input');
      const submit = row.querySelector('button');
      section.insertBefore(row, feedback);
      let previous;
      laundryUpdates.push(() => {
        const entity = entityState(id);
        if (entity === previous && input.hasAttribute('data-initialized')) return;
        previous = entity;
        input.setAttribute('data-initialized', '');
        const value = state(id);
        const bounds = attributes(id);
        input.disabled = submit.disabled = !value || !Number.isFinite(Number(value));
        input.min = Number.isFinite(bounds.min) ? bounds.min : '';
        input.max = Number.isFinite(bounds.max) ? bounds.max : '';
        input.step = Number.isFinite(bounds.step) && bounds.step > 0 ? bounds.step : 'any';
        input.value = input.disabled ? '' : value;
      });
      row.addEventListener('submit', event => {
        event.preventDefault();
        const value = input.valueAsNumber;
        if (input.disabled || !input.checkValidity() || !Number.isFinite(value)) return;
        const current = state(id);
        input.value = current;
        if (value !== Number(current)) command('number', 'set_value', [id], feedback, {value});
      });
    } else {
      const id = entityId('switch', 'wrinkle_prevent');
      const row = doc.createElement('div');
      row.className = 'appliance-setting';
      row.innerHTML = '<span>Wrinkle prevent</span><button type="button" role="switch" aria-label="Wrinkle prevent"></button>';
      const toggle = row.querySelector('button');
      section.insertBefore(row, feedback);
      laundryUpdates.push(() => {
        toggle.disabled = !available(id);
        toggle.setAttribute('aria-checked', String(state(id) === 'on'));
        toggle.textContent = label(state(id) === 'on' ? 'on' : toggle.disabled ? 'unavailable' : 'off');
      });
      toggle.addEventListener('click', () => command('switch', 'toggle', [id].filter(available), feedback));
    }
  }
}
svg.updateRoomDeviceControls = nextHass => {
  if (nextHass) currentHass = nextHass;
  if (entranceDoor) {
    const lockState = state(entranceLockId);
    const current = entranceDoor.getAttribute('data-lock-state');
    const moving = ['locking', 'unlocking', 'opening'].includes(lockState);
    const display = lockState === 'locked' ? 'locked' :
      lockState === 'unlocked' || lockState === 'open' ? 'unlocked' : moving ? current : 'unavailable';
    if (current !== display) entranceDoor.setAttribute('data-lock-state', display);
  }
  if (!isOpen()) return;
  if (selected === 'floor1_laundry') laundryUpdates.forEach(update => update());
  if (selected === 'outdoor_entrance' || !entryControls.hidden) sections.outdoor_entrance.lock.update();
  if (mode === 'media') updateMedia();
};
function refresh() {
  if (!houseControls.element.hidden) {
    houseControls.refreshButtons();
    for (const group of Object.values(floorGroups)) group.controls.refreshButtons();
  }
  for (const key of Object.keys(sections)) {
    const section = sections[key];
    const {ids, devices, allOn, allOff} = section;
    if (key === 'garage') {
      const values = ids.map(state);
      if (confirmDoor && state(confirmDoor) !== 'closed') confirmDoor = undefined;
      const count = values.filter(value => value === 'open').length;
      const status = values.some(value => !covers.includes(value)) ? 'Unavailable' :
        values.some(value => value === 'opening' || value === 'closing') ? 'Moving' : count + '/' + ids.length + ' open';
      setSummary(section, status);
      devices.forEach((device, index) => {
        const value = values[index];
        device.status.textContent = covers.includes(value) ? label(value) : 'Unavailable';
        device.button.disabled = value !== 'open' && value !== 'closed';
        device.button.textContent = value === 'open' ? 'Close' : value === 'closed' ?
          (confirmDoor === ids[index] ? 'Confirm opening' : 'Open') : '—';
        device.button.setAttribute('aria-label', device.button.textContent + ' ' + rooms.garage[1][index][0]);
      });
      continue;
    }
    if (!ids.length) {
      setSummary(section, 'No lights assigned');
      continue;
    }
    const on = ids.filter(id => state(id) === 'on').length;
    const missing = ids.filter(id => !available(id)).length;
    setSummary(section, on + '/' + ids.length + ' on' + (missing ? ' · ' + missing + ' unavailable' : ''));
    if (key !== selected) continue;
    if (section.updateFan) section.updateFan();
    allOn.disabled = !ids.some(id => state(id) === 'off');
    allOff.disabled = on === 0;
    devices.forEach((device, index) => {
      const id = ids[index];
      const value = state(id);
      const on = value === 'on';
      device.button.disabled = !available(id);
      device.button.setAttribute('aria-checked', String(on));
      device.row.toggleAttribute('data-on', on);
      device.row.toggleAttribute('data-unavailable', device.button.disabled);
      const level = device.slider && on && dimmable(id) ? brightness(id) : undefined;
      const text = device.button.disabled ? 'Unavailable' : level === undefined ? label(value) : 'On · ' + level + '%';
      if (device.status.textContent !== text) device.status.textContent = text;
      if (device.slider) {
        device.slider.hidden = level === undefined;
        device.slider.disabled = level === undefined;
        if (level !== undefined && !device.slider.matches(':active')) device.slider.value = String(level);
      }
    });
  }
}
svg.updateRoomControls = nextHass => {
  if (nextHass) currentHass = nextHass;
  for (const {zone, ids, layer} of upstairsLighting) {
    const values = ids.map(state);
    const lit = values.includes('on');
    const status = values.some(value => value !== 'on' && value !== 'off') ? 'unavailable' :
      !lit ? 'off' : values.includes('off') ? 'partial-on' : 'all-on';
    for (const option of ['unavailable', 'off', 'partial-on', 'all-on']) {
      zone.classList.toggle('icon-status-' + option, status === option);
    }
    if (layer) {
      layer.classList.toggle('room-on', lit);
      layer.classList.toggle('room-off', !lit);
    }
  }
  if (isOpen()) refresh();
};

function position() {
  if (!isOpen()) return;
  const viewport = view.visualViewport;
  const bottom = viewport ? viewport.offsetTop + viewport.height : view.innerHeight;
  const top = Math.max(viewport ? viewport.offsetTop : 0, layout.getBoundingClientRect().top);
  drawer.style.setProperty('--drawer-height', Math.max(0, bottom - top - 12) + 'px');
  positionRoomZoom();
}
function positionRoomZoom() {
  if (!zoomArea) {
    positionedZoom = undefined;
    svg.style.removeProperty('--room-zoom');
    return;
  }
  const width = svg.clientWidth;
  const height = svg.clientHeight;
  if (positionedZoom && positionedZoom.area === zoomArea && positionedZoom.width === width && positionedZoom.height === height) return;
  const rootMatrix = svg.getScreenCTM();
  const roomMatrix = zoomArea.getScreenCTM();
  if (!rootMatrix || !roomMatrix || !width || !height) return;
  const bounds = zoomArea.getBBox();
  const matrix = rootMatrix.inverse().multiply(roomMatrix);
  const first = new view.DOMPoint(bounds.x, bounds.y).matrixTransform(matrix);
  const last = new view.DOMPoint(bounds.x + bounds.width, bounds.y + bounds.height).matrixTransform(matrix);
  const box = svg.viewBox.baseVal;
  const pixels = Math.min(width / box.width, height / box.height);
  const scale = Math.max(1, Math.min(2.1, width * .88 / (Math.abs(last.x - first.x) * pixels),
    height * .88 / (Math.abs(last.y - first.y) * pixels)));
  const x = (width - box.width * pixels) / 2 + ((first.x + last.x) / 2 - box.x) * pixels;
  const y = (height - box.height * pixels) / 2 + ((first.y + last.y) / 2 - box.y) * pixels;
  const left = Math.min(0, Math.max(width * (1 - scale), width / 2 - x * scale));
  const top = Math.min(0, Math.max(height * (1 - scale), height / 2 - y * scale));
  const transform = 'translate3d(' + (100 * left / width).toFixed(3) + '%,' +
    (100 * top / height).toFixed(3) + '%,0) scale(' + scale.toFixed(3) + ')';
  if (svg.style.getPropertyValue('--room-zoom') !== transform) svg.style.setProperty('--room-zoom', transform);
  positionedZoom = {area:zoomArea, width, height};
}
svg.positionRoomControls = position;
function select(key) {
  selected = key;
  confirmDoor = undefined;
  const singleRoom = Boolean(key && opener !== launcher);
  const climateMenu = !singleRoom && mode === 'climate';
  const roomDirectory = !singleRoom && mode === 'all';
  panel.toggleAttribute('data-single-room', singleRoom);
  panel.toggleAttribute('data-climate-menu', climateMenu);
  panel.toggleAttribute('data-room-directory', roomDirectory);
  title.textContent = singleRoom ? rooms[key][0] : modeTitles[mode];
  const directoryMode = !singleRoom && (mode === 'camera' || mode === 'scene');
  directory.hidden = !directoryMode;
  if (directoryMode) showDirectory();
  setWeatherVisible(mode === 'weather');
  setMediaVisible(mode === 'media');
  panel.setAttribute('aria-label', title.textContent);
  if (!singleRoom) statusLine.textContent = '';
  for (const name of Object.keys(sections)) {
    const entry = sections[name];
    entry.details.hidden = singleRoom ? name !== key :
      directoryMode || mode === 'weather' || mode === 'media' ||
      (climateMenu ? !rooms[name][2] : !entry.ids.length && !rooms[name][2]);
    if (name === 'garage') {
      entry.devices.forEach((device, index) => {
        device.row.hidden = Boolean(selectedDoor && selectedDoor !== 'garage-door-' + (index + 1));
      });
    }
    entry.details.open = climateMenu ? Boolean(rooms[name][2]) : name === key || (roomDirectory && name === 'garage');
    if (entry.toolbar) entry.toolbar.classList.toggle('is-open', name === key);
  }
  houseControls.element.hidden = !roomDirectory;
  entryControls.hidden = !roomDirectory;
  const entrance = sections.outdoor_entrance;
  const lockContainer = roomDirectory ? entryControls : entrance.details;
  if (entrance.lock.element.parentElement !== lockContainer) lockContainer.append(entrance.lock.element);
  const garage = sections.garage.details;
  const garageContainer = roomDirectory ? entryControls : floorGroups.ground.list;
  if (garage.parentElement !== garageContainer) garageContainer.append(garage);
  for (const group of Object.values(floorGroups)) {
    group.controls.element.hidden = !roomDirectory;
    group.updateList(roomDirectory);
    group.element.hidden = !group.element.querySelector('details:not([hidden])');
  }
  refresh();
  svg.updateRoomDeviceControls();
  position();
  if (key && !singleRoom) {
    const row = sections[key].details;
    body.scrollTop += row.getBoundingClientRect().top - body.getBoundingClientRect().top - 8;
  } else body.scrollTop = 0;
}

for (const key of Object.keys(rooms)) {
  const [name, devices, thermostat] = rooms[key];
  const zone = svg.querySelector('#zone_control_' + key);
  const floor = zone && zone.closest('[data-floor-layer]');
  const group = floorGroups[floor && floor.getAttribute('data-floor-layer')] || floorGroups.ground;
  const toolbar = zone && svg.querySelector('#' + zone.getAttribute('aria-controls'));
  if (toolbar) toolbar.style.display = 'none';
  const details = doc.createElement('details');
  details.innerHTML = '<summary><span></span><span class="room-status"></span></summary><div class="devices"></div><p class="control-error" role="status"></p>';
  const summary = details.querySelector('summary');
  summary.firstElementChild.textContent = name;
  const list = details.querySelector('.devices');
  const feedback = details.querySelector('.control-error');
  const ids = devices.map(pair => pair[1]);
  if (floor && floor.getAttribute('data-floor-layer') === 'floor-1' && ids.length) {
    const layer = svg.querySelector('#room_' + key + '_light');
    upstairsLighting.push({zone, ids, layer});
  }
  const entry = {
    details, toolbar, ids, status: details.querySelector('.room-status'),
    devices: []
  };
  sections[key] = entry;
  for (const [deviceName, id] of devices) {
    const row = doc.createElement('div');
    row.className = 'control-row';
    row.innerHTML = '<span></span><span class="cover-state"></span><button type="button" class="device-state"></button>';
    row.firstElementChild.textContent = deviceName;
    let button = row.querySelector('button');
    let status = row.querySelector('.cover-state');
    let slider;
    if (key === 'garage') {
      button.addEventListener('click', () => {
        if (state(id) === 'closed') {
          if (confirmDoor !== id) {
            confirmDoor = id;
            refresh();
            return;
          }
          confirmDoor = undefined;
          refresh();
          command('cover', 'open_cover', [id], feedback);
        } else if (state(id) === 'open') {
          confirmDoor = undefined;
          refresh();
          command('cover', 'close_cover', [id], feedback);
        }
      });
    } else {
      row.classList.add('light-card');
      row.innerHTML = '<span class="light-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6m-5 3h4M9 15c0-2-3-3-3-7a6 6 0 0 1 12 0c0 4-3 5-3 7z"/></svg></span>' +
        '<span><strong></strong><span class="light-status"></span></span>' +
        '<button type="button" role="switch" class="device-state light-toggle" aria-checked="false"><span class="light-track" aria-hidden="true"></span></button>';
      row.querySelector('strong').textContent = deviceName;
      status = row.querySelector('.light-status');
      button = row.querySelector('button');
      button.setAttribute('aria-label', deviceName);
      button.addEventListener('click', () => command(id.split('.')[0], 'toggle', [id].filter(available), feedback));
      if (id.startsWith('light.')) {
        slider = doc.createElement('input');
        slider.type = 'range';
        slider.className = 'light-brightness';
        slider.min = '1';
        slider.max = '100';
        slider.hidden = true;
        slider.disabled = true;
        slider.setAttribute('aria-label', deviceName + ' brightness');
        slider.addEventListener('change', () => {
          const level = brightness(id);
          if (state(id) !== 'on' || !dimmable(id) || level === undefined) return;
          const requested = Number(slider.value);
          slider.value = String(level);
          if (requested !== level) command('light', 'turn_on', [id], feedback, {brightness_pct: requested});
        });
        row.append(slider);
      }
    }
    if (key === 'hallway1') {
      const info = doc.createElement('button');
      info.type = 'button';
      info.className = 'light-details';
      info.textContent = 'Details';
      info.addEventListener('click', () => info.dispatchEvent(new view.CustomEvent('hass-more-info', {
        bubbles: true, composed: true, detail: {entityId: id}
      })));
      row.append(info);
    }
    list.append(row);
    entry.devices.push({row, button, status, slider});
  }
  if (key !== 'garage' && ids.length) {
    const footer = doc.createElement('footer');
    footer.innerHTML = '<button type="button" data-command="turn_on">All On</button><button type="button" data-command="turn_off">All Off</button>';
    entry.allOn = footer.firstElementChild;
    entry.allOff = footer.lastElementChild;
    for (const button of [entry.allOn, entry.allOff]) {
      button.addEventListener('click', () => {
        const domain = ids[0].split('.')[0];
        command(domain, button.dataset.command, ids.filter(available), feedback);
      });
    }
    details.insertBefore(footer, feedback);
  }
  if (thermostat) {
    const source = svg.querySelector('#' + thermostat + '_thermostat_card');
    const slot = doc.createElement('div');
    slot.className = 'thermostat-slot';
    details.insertBefore(slot, feedback);
    function moveThermostat() {
      if (source.firstElementChild) slot.replaceChildren(source.firstElementChild);
      position();
    }
    const observer = new view.MutationObserver(moveThermostat);
    observer.observe(source, {childList: true});
    moveThermostat();
  }
  if (key === 'floor1_laundry') addLaundryControls(details);
  if (key === 'backyard') {
    const id = 'switch.demo_backyard_fan';
    const fan = doc.createElement('div');
    fan.className = 'control-row';
    fan.innerHTML = '<strong>Backyard Fan</strong><button type="button" class="device-state" role="switch" aria-label="Backyard Fan"></button>';
    const toggle = fan.querySelector('button');
    details.insertBefore(fan, feedback);
    entry.updateFan = () => {
      const value = state(id);
      toggle.disabled = !available(id);
      toggle.setAttribute('aria-checked', String(value === 'on'));
      toggle.textContent = toggle.disabled ? 'Unavailable' : label(value);
    };
    toggle.addEventListener('click', () => command('switch', 'toggle', [id].filter(available), feedback));
  }
  if (key === 'outdoor_entrance') {
    entry.lock = createEntranceLock();
    details.append(entry.lock.element);
  }
  summary.addEventListener('click', event => {
    event.preventDefault();
    select(selected === key ? undefined : key);
  });
  for (const id of ids) {
    if (!id.startsWith('light.') && !id.startsWith('switch.')) continue;
    group.lights.add(id);
    houseLights.add(id);
  }
  group.list.append(details);
}

const triggerSelector = '.zone-control, .zone-area, .temperature-control, .garage-control, #floorplan-all-controls';
let lastGroundTap;
function isGroundTapClick(event) {
  return lastGroundTap && event.detail && Date.now() - lastGroundTap.time < 550 &&
    Math.hypot(event.clientX - lastGroundTap.x, event.clientY - lastGroundTap.y) < 24;
}
const outside = event => {
  if (isGroundTapClick(event)) return;
  const path = event.composedPath();
  if (!path.includes(panel) && !path.some(node => node.matches && (node.matches(triggerSelector) || node.matches('[data-dashboard-all]')))) svg.closeRoomControls(false);
};
const escape = event => {
  if (event.key !== 'Escape') return;
  event.preventDefault();
  svg.closeRoomControls(true);
};
svg.closeRoomControls = restoreFocus => {
  if (!isOpen()) return;
  doc.removeEventListener('click', outside, true);
  doc.removeEventListener('keydown', escape, true);
  if (restoreFocus && focusReturn) focusReturn.focus({preventScroll: true});
  else if (panel.contains(host.getRootNode().activeElement)) host.getRootNode().activeElement.blur();
  setWeatherVisible(false);
  setMediaVisible(false);
  drawer.removeAttribute('data-open');
  panel.classList.remove('is-visible');
  panel.setAttribute('inert', '');
  panel.setAttribute('aria-hidden', 'true');
  if (opener) opener.setAttribute('aria-expanded', 'false');
  if (focusReturn && focusReturn !== opener) focusReturn.setAttribute('aria-expanded', 'false');
  if (selected && sections[selected].toolbar) sections[selected].toolbar.classList.remove('is-open');
  confirmDoor = undefined;
  zoomArea = undefined;
  positionRoomZoom();
};
svg.openRoomControls = (trigger, accessibleTrigger, nextMode = 'all') => {
  const zone = trigger.getAttribute('data-zone-control');
  const id = zone || trigger.id;
  const key = id === launcher.id ? undefined : id.startsWith('garage-door-') ? 'garage' :
    id.replace(/^zone_control_/, '').replace(/_thermometer$/, '');
  if (key && !sections[key]) return;
  const focusTarget = zone ? svg.querySelector('#' + zone) : trigger;
  const door = accessibleTrigger ? accessibleTrigger.getAttribute('data-garage-opener') : undefined;
  if (isOpen() && selected === key && opener === focusTarget &&
      focusReturn === (accessibleTrigger || focusTarget) && mode === nextMode) {
    svg.closeRoomControls(true);
    return;
  }
  if (opener) opener.setAttribute('aria-expanded', 'false');
  if (focusReturn && focusReturn !== opener) focusReturn.setAttribute('aria-expanded', 'false');
  opener = focusTarget;
  mode = nextMode;
  selectedDoor = door;
  focusReturn = accessibleTrigger || focusTarget;
  zoomArea = key && key !== 'garage' ?
    (zone ? trigger : svg.querySelector('.zone-area[data-zone-control="zone_control_' + key + '"]')) : undefined;
  svg.dashboardShell.toggleAttribute('data-ground-room-zoom',
    Boolean(zoomArea && zoomArea.closest('[data-floor-layer="ground"]')));
  opener.setAttribute('aria-expanded', 'true');
  if (focusReturn !== opener) focusReturn.setAttribute('aria-expanded', 'true');
  panel.removeAttribute('inert');
  panel.setAttribute('aria-hidden', 'false');
  drawer.setAttribute('data-open', '');
  panel.classList.add('is-visible');
  select(key);
  doc.addEventListener('click', outside, true);
  doc.addEventListener('keydown', escape, true);
  closeButton.focus({preventScroll: true});
  if (trigger.classList.contains('temperature-control')) {
    const slot = sections[key].details.querySelector('.thermostat-slot');
    if (slot) body.scrollTop += slot.getBoundingClientRect().top - body.getBoundingClientRect().top - 8;
  }
};
closeButton.addEventListener('click', () => svg.closeRoomControls(true));
if (svg.hasAttribute('data-floorplan-apple-touch')) {
  let groundTap;
  const roomSelector = '.zone-control, .zone-area, .temperature-control';
  svg.addEventListener('pointerdown', event => {
    groundTap = undefined;
    lastGroundTap = undefined;
    if (event.pointerType !== 'touch' || !event.isPrimary) return;
    const trigger = event.target.closest(roomSelector);
    if (trigger && trigger.closest('[data-floor-layer="ground"][data-floor-active]')) {
      groundTap = {trigger, id:event.pointerId, x:event.clientX, y:event.clientY};
    }
  });
  svg.addEventListener('pointercancel', () => { groundTap = undefined; });
  svg.addEventListener('pointerup', event => {
    if (!groundTap || groundTap.id !== event.pointerId) return;
    const tap = groundTap;
    groundTap = undefined;
    if (Math.hypot(event.clientX - tap.x, event.clientY - tap.y) > 12 ||
        !tap.trigger.closest('[data-floor-layer="ground"][data-floor-active]')) return;
    lastGroundTap = {x:event.clientX, y:event.clientY, time:Date.now()};
    svg.openRoomControls(tap.trigger);
  });
  svg.addEventListener('click', event => {
    if (isGroundTapClick(event)) {
      lastGroundTap = undefined;
      event.stopImmediatePropagation();
    }
  }, true);
}
for (const trigger of svg.querySelectorAll(triggerSelector)) {
  if (trigger === launcher || trigger.classList.contains('zone-area') || trigger.classList.contains('garage-control')) continue;
  trigger.setAttribute('tabindex', '0');
  trigger.setAttribute('aria-controls', panel.id);
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.setAttribute('aria-expanded', 'false');
  trigger.addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    svg.openRoomControls(trigger);
  });
}
svg.updateRoomControls(hass);

}

export function fit_floorplan(svg, hass) {
const browser = svg.ownerDocument.defaultView;
const viewport = browser.visualViewport;
const map = svg.parentElement;
let layoutObserver;
svg.classList.add('floorplan-fit');
const fit = () => {
  if (!svg.isConnected) {
    svg.closeRoomControls && svg.closeRoomControls(false);
    browser.removeEventListener('resize', fit);
    if (viewport) viewport.removeEventListener('resize', fit);
    if (layoutObserver) layoutObserver.disconnect();
    return;
  }
  const visibleTop = viewport ? viewport.offsetTop : 0;
  const visibleBottom = viewport ? visibleTop + viewport.height : browser.innerHeight;
  const top = Math.max(visibleTop, map.getBoundingClientRect().top);
  const dock = svg.dashboardShell && svg.dashboardShell.querySelector('.dashboard-garage');
  const height = Math.max(0, Math.floor(visibleBottom - top - 12 - (dock ? dock.offsetHeight : 0))) + 'px';
  if (svg.style.getPropertyValue('--floorplan-available-height') !== height) {
    svg.style.setProperty('--floorplan-available-height', height);
  }
  if (svg.positionRoomControls) svg.positionRoomControls();
};
browser.addEventListener('resize', fit);
if (viewport) viewport.addEventListener('resize', fit);
if (browser.ResizeObserver) {
  layoutObserver = new browser.ResizeObserver(() => browser.requestAnimationFrame(fit));
  layoutObserver.observe(svg);
  const dock = svg.dashboardShell && svg.dashboardShell.querySelector('.dashboard-garage');
  if (dock) layoutObserver.observe(dock);
}
browser.requestAnimationFrame(fit);

}
