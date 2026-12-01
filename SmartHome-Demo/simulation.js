import {data} from './dashboard-data.js';

export const STORAGE_KEY = 'smart-home-demo:v1';
const MEDIA = data.media;
const nameFor = id => id.split('.demo_').at(-1).replaceAll('_', ' ')
  .replace(/(^|\s)\S/g, text => text.toUpperCase());
const now = () => Date.now();
const timestamp = offset => new Date(now() + offset).toISOString();
const hour = 3_600_000;
const all = new Set(data.ids);
const initialOn = new Set(['switch.demo_kitchen_main', 'switch.demo_living_2_sconce',
  'switch.demo_basement_main', 'light.demo_hallway_1', 'switch.demo_bedroom_5_main']);
const laundrySensors = ['machine_state','job_state','progress','completion_time','energy'];
const laundryFlags = ['power','remote_control','child_lock'];
const laundryOptions = {
  washer: {operation:['Ready','Start','Pause','Stop'], soil_level:['Light','Normal','Heavy'],
    spin_level:['Low','Medium','High'], water_temperature:['Cold','Warm','Hot']},
  dryer: {operation:['Ready','Start','Pause','Stop']},
};
function addLaundryIds() {
  for (const appliance of Object.keys(laundryOptions)) {
    const prefix = 'demo_laundry_room_' + appliance + '_';
    for (const key of laundrySensors) all.add('sensor.' + prefix + key);
    for (const key of laundryFlags) all.add('binary_sensor.' + prefix + key);
    for (const key of Object.keys(laundryOptions[appliance])) {
      all.add('select.' + prefix.slice(0,-1) + (key === 'operation' ? '' : '_' + key));
    }
  }
  all.add('binary_sensor.demo_laundry_room_dryer_wrinkle_prevent_active');
  all.add('number.demo_laundry_room_washer_rinse_cycles');
  all.add('switch.demo_laundry_room_dryer_wrinkle_prevent');
}
addLaundryIds();
const extra = ['camera.demo_front_entry','camera.demo_backyard','camera.demo_garage',
  'scene.demo_evening','scene.demo_all_off','weather.demo_home','sun.demo_sun'];
for (const id of extra) all.add(id);

const defaultState = {
  cover:'closed', climate:'heat_cool', lock:'locked', weather:'partlycloudy', sun:'above_horizon',
  media_player:'paused', sensor:'0', binary_sensor:'off', select:'Ready', number:'2',
  camera:'idle', scene:'idle', person:'home', device_tracker:'home', vacuum:'docked',
};
function fresh() {
  return Object.fromEntries([...all].map((id,index) => {
    const domain = id.split('.')[0];
    const attrs = {friendly_name:nameFor(id)};
    let state = initialOn.has(id) ? 'on' : defaultState[domain] || 'off';
    if (domain === 'light') Object.assign(attrs,{brightness:160,supported_color_modes:['brightness']});
    if (domain === 'climate') Object.assign(attrs,{temperature:72,current_temperature:70 + index % 4,
      temperature_unit:'°F',hvac_modes:['off','heat','cool','heat_cool'],hvac_action:'idle'});
    if (domain === 'weather') Object.assign(attrs,{temperature:72,temperature_unit:'°F',humidity:54,supported_features:3,
      wind_speed:8.3,wind_speed_unit:'mph',wind_bearing:220,pressure:1018,pressure_unit:'hPa',
      visibility:10,visibility_unit:'mi',cloud_coverage:35,dew_point:55,uv_index:3,
      apparent_temperature:73,attribution:'Fictional weather for the demo'});
    if (domain === 'sun') Object.assign(attrs,{next_rising:timestamp(hour * 13),next_setting:timestamp(hour * 5)});
    if (domain === 'cover') attrs.current_position = 0;
    if (domain === 'fan') attrs.percentage = 60;
    if (domain === 'media_player') Object.assign(attrs,{media_title:'Evening Instrumentals',
      media_artist:'Fictional demo playlist', volume_level:0.35,is_volume_muted:false,track:0});
    if (domain === 'camera') Object.assign(attrs,{friendly_name:nameFor(id)+' (simulated)',night:true,motion:false});
    if (domain === 'number') Object.assign(attrs,{min:0,max:5,step:1});
    if (domain === 'select' && id.includes('laundry_room')) {
      const [, appliance, suffix] = id.match(/laundry_room_(washer|dryer)(?:_(.+))?/) || [];
      attrs.options = laundryOptions[appliance]?.[suffix || 'operation'] || ['Off','On'];
      state = attrs.options[attrs.options.length === 4 ? 0 : 1] || attrs.options[0];
    }
    if (domain === 'sensor' && id.includes('laundry_room')) {
      if (id.endsWith('_machine_state') || id.endsWith('_job_state')) state = 'idle';
      if (id.endsWith('_progress')) attrs.unit_of_measurement = '%';
      if (id.endsWith('_energy')) attrs.unit_of_measurement = 'kWh';
      if (id.endsWith('_completion_time')) state = 'unknown';
    }
    if (domain === 'binary_sensor' && id.endsWith('_remote_control')) state='on';
    return [id, {entity_id:id, state, attributes:attrs}];
  }));
}
let states = fresh();
let wakeup;
let updates = new EventTarget();
let events = [];
function restore(serialized) {
  const defaults = fresh();
  try {
    const saved = JSON.parse(serialized || '{}');
    for (const id of all) {
      const value = saved?.[id];
      if (value && typeof value.state === 'string' && value.attributes &&
          typeof value.attributes === 'object') {
        defaults[id] = {...defaults[id], state:value.state,
          attributes:{...defaults[id].attributes,...value.attributes}};
      }
    }
  } catch { /* Use the initial fictional states for unreadable data. */ }
  states = defaults;
}
function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(states)); }
  catch { /* Simulate in memory if storage is blocked. */ }
}
function publish() {
  schedule();
  updates.dispatchEvent(new Event('change'));
}
function record(message) {
  events = [{message, at:now()}, ...events].slice(0,20);
}
function patch(id, state, attributes = {}) {
  const old = states[id];
  if (old) states[id] = {...old, state:state ?? old.state, attributes:{...old.attributes,...attributes}};
}
function targetTemperature(id, value) {
  const number = Number(value);
  if (Number.isFinite(number)) patch(id,null,{temperature:Math.min(90,Math.max(50,Math.round(number)))});
}
function startAppliance(id, option) {
  const appliance = id.includes('washer') ? 'washer' : 'dryer';
  const prefix = 'demo_laundry_room_' + appliance + '_';
  const running = option === 'Start';
  const completeAt = running ? now() + 45_000 : null;
  patch('sensor.' + prefix + 'machine_state', running ? 'running' : option === 'Pause' ? 'paused' : 'idle',
    {completeAt});
  patch('sensor.' + prefix + 'job_state', running ? (appliance === 'washer' ? 'washing' : 'drying') : 'idle');
  patch('sensor.' + prefix + 'progress', running ? '35' : '0');
  patch('sensor.' + prefix + 'completion_time', running ? new Date(completeAt).toISOString() : 'unknown');
  patch('binary_sensor.' + prefix + 'power', running ? 'on' : 'off');
}
function schedule() {
  clearTimeout(wakeup);
  const deadlines = Object.values(states).map(item => item.attributes.completeAt).filter(Number.isFinite);
  if (!deadlines.length) return;
  wakeup = setTimeout(() => {
    for (const [id,item] of Object.entries(states)) {
      if (!Number.isFinite(item.attributes.completeAt) || item.attributes.completeAt > now()) continue;
      if (id.startsWith('cover.')) {
        const open = item.state === 'opening';
        patch(id,open ? 'open' : 'closed',{completeAt:null,current_position:open ? 100 : 0});
      } else {
        const prefix = id.replace('machine_state','');
        patch(id,'finished',{completeAt:null});
        patch(prefix + 'job_state','complete');
        patch(prefix + 'progress','100');
        patch(prefix.replace('sensor.', 'binary_sensor.') + 'power','off');
        patch(prefix.replace('sensor.', 'select.').slice(0,-1),'Ready');
      }
    }
    save();
    publish();
  }, Math.max(0,Math.min(...deadlines) - now()) + 5);
}
function setCover(id, open) {
  const value = states[id].state;
  if (['opening','closing'].includes(value) || value === (open ? 'open' : 'closed')) return;
  patch(id,open ? 'opening' : 'closing',{completeAt:now() + 740});
}
const tracks = ['Evening Instrumentals','Quiet Morning','City Lights'];
function playScene(id) {
  const evening = id.endsWith('_evening');
  for (const other of all) {
    if (other.startsWith('light.') || (other.startsWith('switch.') &&
        !/fan|laundry_/.test(other))) patch(other,evening && initialOn.has(other) ? 'on' : 'off');
  }
  patch(id,'active',{last_triggered:timestamp(0)});
}
async function callService(_domain, service, options = {}) {
  const input = options.entity_id;
  const ids = (Array.isArray(input) ? input : [input]).filter(id => all.has(id));
  for (const id of ids) {
    const v = states[id], domain = id.split('.')[0], a = v.attributes;
    if (domain === 'scene' && service === 'turn_on') playScene(id);
    else if (domain === 'cover' && ['open_cover','close_cover','toggle'].includes(service)) {
      setCover(id, service === 'open_cover' || (service === 'toggle' && v.state === 'closed'));
    } else if (domain === 'camera' && service === 'set_preview') {
      const night = typeof options.night === 'boolean' ? options.night : a.night;
      const motion = typeof options.motion === 'boolean' ? options.motion : a.motion;
      patch(id,motion ? 'motion' : 'idle',{night,motion});
    } else if (domain === 'lock' && ['lock','unlock','toggle'].includes(service)) {
      patch(id, service === 'lock' || (service === 'toggle' && v.state !== 'locked') ? 'locked' : 'unlocked');
    } else if (service === 'set_temperature' && domain === 'climate') targetTemperature(id, options.temperature);
    else if (service === 'set_hvac_mode' && domain === 'climate' && a.hvac_modes.includes(options.hvac_mode)) {
      patch(id,options.hvac_mode,{hvac_action:options.hvac_mode === 'off' ? 'off' : 'idle'});
    } else if (service === 'select_option' && domain === 'select' && a.options.includes(options.option)) {
      patch(id,options.option);
      if (/room_(washer|dryer)$/.test(id)) startAppliance(id,options.option);
    } else if (service === 'set_value' && domain === 'number' && Number.isFinite(Number(options.value))) {
      patch(id,String(Math.min(a.max,Math.max(a.min,Math.round(Number(options.value))))));
    } else if (service === 'set_percentage' && domain === 'fan') {
      const level = Math.max(0,Math.min(100,Number(options.percentage) || 0));
      patch(id,level ? 'on' : 'off',{percentage:level});
    } else if (domain === 'media_player') {
      if (service === 'media_play_pause') patch(id,v.state === 'playing' ? 'paused' : 'playing');
      if (service === 'media_stop') patch(id,'idle');
      if (['media_next_track','media_previous_track'].includes(service)) {
        const track = ((a.track || 0) + tracks.length + (service === 'media_next_track' ? 1 : -1)) % tracks.length;
        patch(id,null,{track,media_title:tracks[track]});
      }
      if (service === 'volume_set') patch(id,null,{volume_level:Math.max(0,Math.min(1, Number(options.volume_level) || 0))});
      if (service === 'volume_mute') patch(id,null,{is_volume_muted:Boolean(options.is_volume_muted)});
    } else if (['switch','light','fan','input_boolean'].includes(domain) &&
        ['toggle','turn_on','turn_off'].includes(service)) {
      const on = service === 'turn_on' || (service === 'toggle' && v.state !== 'on');
      const brightness = Number(options.brightness_pct);
      patch(id,on ? 'on' : 'off',domain === 'light' && Number.isFinite(brightness) ?
        {brightness:Math.max(1,Math.min(255,Math.round(brightness * 2.55)))} : {});
      if (id.endsWith('_wrinkle_prevent')) {
        patch('binary_sensor.demo_laundry_room_dryer_wrinkle_prevent_active',on ? 'on' : 'off');
      }
    }
    record(v.attributes.friendly_name + ' · ' + service.replaceAll('_',' '));
  }
  if (ids.length) { save(); publish(); }
}
function forecast(type) {
  const hourly = type === 'hourly';
  const base = new Date();
  base.setMinutes(0,0,0);
  return Array.from({length:hourly ? 20 : 7}, (_,i) => ({
    datetime:new Date(+base + i * hour * (hourly ? 1 : 24)).toISOString(),
    temperature:hourly ? 72 + Math.round(Math.sin(i / 3) * 4) : [72,75,74,68,69,71,73][i],
    templow:59 + i % 5, precipitation_probability:i % 5 * 11, precipitation:0,
    condition:['partlycloudy','sunny','cloudy','rainy'][hourly ? Math.floor(i/5) : i % 4],
    wind_speed:6 + i % 4, wind_bearing:220, humidity:54 + i % 9,
  }));
}
try { restore(localStorage.getItem(STORAGE_KEY)); } catch { /* Storage can be unavailable. */ }
schedule();
window.addEventListener('storage', event => {
  if (event.key === STORAGE_KEY || event.key === null) { restore(event.newValue); publish(); }
});
export const simulation = {
  get states() { return states; },
  get log() { return events; },
  media:MEDIA,
  callService,
  onChange(callback) { updates.addEventListener('change',callback); },
  get adapter() { return adapter; },
  reset() {
    states = fresh(); events = [];
    record('Simulation reset');
    save(); publish();
  },
};
const adapter = {
  get states() { return states; },
  config:{unit_system:{temperature:'°F'},time_zone:Intl.DateTimeFormat().resolvedOptions().timeZone},
  callService,
  connection:{
    async subscribeMessage(callback, request) {
      let active = true;
      const timer = setTimeout(() => {
        if (active) callback({forecast:forecast(request.forecast_type)});
      }, 20);
      return () => { active = false; clearTimeout(timer); };
    },
  },
};
