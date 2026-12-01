import {data} from './dashboard-data.js';
import {simulation as sim} from './simulation.js';
import {rules} from './floorplan-rules.js';
import {enable_floor_swipes,enable_dashboard_shell,enable_room_controls,fit_floorplan} from './floorplan-ui.js';
import {mountModel} from './model.js';
import {pinIcons} from './controller-icons.js';

const doc=document;
const $=selector=>doc.querySelector(selector);
const el=(tag, className, content)=>{
  const node=doc.createElement(tag);
  if (className) node.className=className;
  if (content!==undefined) node.textContent=content;
  return node;
};
const action=(label, handler, cls='action')=>{
  const node=el('button',cls,label);
  node.type='button';if(handler) node.addEventListener('click',handler);
  return node;
};
const state=id=>sim.states[id];
const label=id=>state(id)?.attributes.friendly_name || 'Simulated device';
const domain=id=>id.split('.')[0];
const pretty=text=>String(text).replaceAll('_',' ').replace(/^\w/,s=>s.toUpperCase());
const call=(id,service,options={})=>sim.callService(domain(id),service,{...options,entity_id:id});
const bySwitch=(part)=>Object.keys(sim.states).find(id=>id.endsWith('.demo_'+part));
const switches=['switch','light','fan','input_boolean'];
const bindings=new Map();
function bind(button,id) {
  bindings.set(button,id);
  syncBinding(button,id);
}
function syncBinding(button,id) {
  const value=state(id)?.state;
  button.setAttribute('aria-pressed',String(value==='on'));
  button.dataset.state=value || 'unavailable';
  button.title=label(id)+' · '+pretty(value || 'unavailable');
  if (button.classList.contains('pin')) button.setAttribute('aria-label',label(id));
  const status=button.querySelector('small');
  if (status) status.textContent=pretty(value || 'unavailable');
}
function pinned(icon,id,x,y,size) {
  const node=action('',()=>call(id,'toggle'),'pin');
  node.style.left=x+'%';node.style.top=y+'%';
  if (size) node.style.setProperty('--pin-size',size+'px');
  const graphic=doc.createElementNS('http://www.w3.org/2000/svg','svg');
  graphic.setAttribute('viewBox','0 0 24 24');graphic.setAttribute('aria-hidden','true');
  const path=doc.createElementNS('http://www.w3.org/2000/svg','path');
  path.setAttribute('d',pinIcons[icon] || pinIcons['ceiling-light']);
  path.setAttribute('fill','currentColor');path.setAttribute('stroke','none');
  graphic.append(path);node.append(graphic);
  bind(node,id);return node;
}
function deviceButton(id) {
  const node=action('',()=>switches.includes(domain(id)) ? call(id,'toggle') : openDevice(id));
  node.append(el('span','',label(id)),el('small'));
  bind(node,id);
  return node;
}
function marker(label,value,x,y,onClick) {
  const node=action(value,onClick,'pin mark');
  node.setAttribute('aria-label',label);node.title=label;node.style.left=x+'%';node.style.top=y+'%';
  return node;
}
function grid(ids) {
  const node=el('div','device-grid');
  node.append(...ids.filter(id=>state(id)).map(deviceButton));
  return node;
}
function thermostat(id,title) {
  const box=el('section','thermostat-ui');
  if (title) box.append(el('strong','',title));
  const current=el('div','current');
  const row=el('div','setpoint');
  const output=el('output');
  const decrement=action('−',()=>call(id,'set_temperature',{temperature:state(id).attributes.temperature-1}));
  const increment=action('+',()=>call(id,'set_temperature',{temperature:state(id).attributes.temperature+1}));
  decrement.setAttribute('aria-label','Lower target temperature');
  increment.setAttribute('aria-label','Raise target temperature');
  row.append(decrement,output,increment);
  const group=el('label','','Mode');
  const mode=el('select');
  mode.setAttribute('aria-label','Thermostat mode');
  for (const item of state(id).attributes.hvac_modes) {
    const option=el('option','',item==='heat_cool'?'Heat / cool':pretty(item));
    option.value=item;mode.append(option);
  }
  mode.onchange=()=>call(id,'set_hvac_mode',{hvac_mode:mode.value});
  group.append(mode);box.append(current,row,group);
  const update=()=>{
    const item=state(id);
    current.textContent='Simulated room temperature · '+item.attributes.current_temperature+' °F';
    output.textContent=item.attributes.temperature+' °F';
    mode.value=item.state;
    decrement.disabled=item.attributes.temperature<=50;increment.disabled=item.attributes.temperature>=90;
  };
  update();widgetUpdates.set(box,update);return box;
}
const widgetUpdates=new Map();
function media() {
  const id=sim.media, box=el('div','media-ui'), title=el('strong'), status=el('p','media-caption');
  const buttons=el('div','action-row');
  const play=action('Play',()=>call(id,'media_play_pause'));
  const mute=action('Mute',()=>call(id,'volume_mute',{is_volume_muted:!state(id).attributes.is_volume_muted}));
  buttons.append(action('Previous',()=>call(id,'media_previous_track')),play,
    action('Next',()=>call(id,'media_next_track')),action('Stop',()=>call(id,'media_stop')),mute);
  const field=el('label','','Simulated volume');
  const volume=el('input');volume.type='range';volume.min='0';volume.max='100';
  volume.onchange=()=>call(id,'volume_set',{volume_level:Number(volume.value)/100});
  field.append(volume);box.append(title,status,buttons,field);
  const update=()=>{
    const item=state(id);
    title.textContent=item.attributes.media_title;
    status.textContent=pretty(item.state)+' · Fictional playlist';
    play.textContent=item.state==='playing'?'Pause':'Play';
    mute.textContent=item.attributes.is_volume_muted?'Unmute':'Mute';
    volume.value=String(Math.round(item.attributes.volume_level*100));
  };
  update();widgetUpdates.set(box,update);return box;
}
customElements.define('sidebar-mini-player-card',class extends HTMLElement {
  setConfig() {}
  connectedCallback() {
    if (!this.firstChild) this.append(media());
    else if (this.update) { widgetUpdates.set(this.firstChild,this.update);this.update(); }
    this.update=widgetUpdates.get(this.firstChild);
  }
});

const dialog=$('#details'), detailBody=$('#detail-body');
function showDetails(title,body) {
  $('#detail-title').textContent=title;
  detailBody.replaceChildren(body);
  if (!dialog.open) dialog.showModal();
}
$('#close-details').onclick=()=>dialog.close();
doc.addEventListener('keydown',event=>{
  if (event.key==='Escape' && dialog.open) {
    event.preventDefault();event.stopImmediatePropagation();dialog.close();
  }
},true);
dialog.addEventListener('click',event=>{
  if (event.target!==dialog) return;
  const box=dialog.getBoundingClientRect();
  if (event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom) dialog.close();
});
function camera(id) {
  const frame=el('div','camera-window'), art=el('canvas');
  art.width=640;art.height=360;art.setAttribute('aria-label','Illustrated fictional camera scene');
  art.setAttribute('role','img');frame.append(art,el('span','camera-overlay','SIMULATED CAMERA'));
  const box=el('div','detail-row'), info=el('p','subtle','Illustrated preview · No live feed.');
  box.append(frame,info);
  const c=art.getContext('2d');
  const kind=id.includes('backyard')?'garden':id.includes('garage')?'garage':'entry';
  function draw() {
    const {night,motion}=state(id).attributes;
    const sky=c.createLinearGradient(0,0,0,280);
    sky.addColorStop(0,night?'#192c42':'#719bad');sky.addColorStop(1,night?'#4e5564':'#c4c6ad');
    c.fillStyle=sky;c.fillRect(0,0,640,360);
    const polygon=(ps,color)=>{
      c.beginPath();ps.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=color;c.fill();
    };
    polygon([[0,209],[640,184],[640,360],[0,360]],night?'#263b36':'#537461');
    polygon([[235,360],[330,202],[392,202],[560,360]],'#696761');
    for(let i=0;i<7;i++){const x=55+i*96; c.fillStyle='#2c3335';c.fillRect(x,151,9,93);
      polygon([[x-30,185],[x+4,87-i%2*20],[x+34,185]],night?'#283b3b':'#47705b');}
    if(kind==='garage'){
      polygon([[67,238],[67,113],[204,68],[351,121],[351,244]],'#4e514d');
      c.fillStyle='#34424a';c.fillRect(110,149,193,89);c.strokeStyle='#728184';
      for(let i=0;i<6;i++){c.beginPath();c.moveTo(111,154+i*14);c.lineTo(302,154+i*14);c.stroke();}
    } else if(kind==='entry'){
      polygon([[378,217],[378,68],[640,99],[640,263]],'#5e5852');
      c.fillStyle='#2b3b49';c.fillRect(479,113,80,119);
      c.fillStyle='#d3a961';c.fillRect(452,118,8,14);
    } else {
      c.fillStyle='#455b46';c.fillRect(30,209,179,30);
      c.fillStyle='#60615c';c.fillRect(66,233,106,9);
    }
    if(night) {const shade=c.createRadialGradient(335,172,30,325,165,380);
      shade.addColorStop(0,'#ffffff00');shade.addColorStop(1,'#07121bb5');c.fillStyle=shade;c.fillRect(0,0,640,360);}
    if(motion){c.strokeStyle='#f4c46b';c.lineWidth=3;c.setLineDash([9,6]);c.strokeRect(294,156,76,103);c.setLineDash([]);}
    info.textContent=motion?'Fictional motion event detected.':'Illustrated preview · No motion in this simulation.';
  }
  const buttons=el('div','action-row');
  buttons.append(action('Day / night',()=>call(id,'set_preview',{night:!state(id).attributes.night})),
    action('Simulate motion',()=>call(id,'set_preview',{motion:!state(id).attributes.motion})));
  box.append(buttons);draw();widgetUpdates.set(box,draw);return box;
}
function openDevice(id) {
  const value=state(id);
  if (!value) return;
  const kind=domain(id);
  if (kind==='camera') {showDetails(label(id),camera(id));return;}
  if (kind==='climate') {showDetails(label(id),thermostat(id));return;}
  if (kind==='media_player') {showDetails(label(id),media());return;}
  const box=el('div','detail-row'), status=el('p','subtle');
  const update=()=>{status.textContent='Simulated status · '+pretty(state(id).state);};
  update();widgetUpdates.set(box,update);box.append(status);
  if (switches.includes(kind)) box.append(deviceButton(id));
  if (kind==='light' || kind==='fan') {
    const field=el('label','',kind==='light'?'Brightness':'Fan speed');
    const range=el('input');range.type='range';range.min='1';range.max='100';
    range.value=String(kind==='light'?Math.round(value.attributes.brightness*100/255):value.attributes.percentage);
    range.onchange=()=>kind==='light'?call(id,'turn_on',{brightness_pct:Number(range.value)}):call(id,'set_percentage',{percentage:Number(range.value)});
    field.append(range);box.append(field);
  }
  if (kind==='cover') {
    const open=action('Open',()=>call(id,'open_cover')), close=action('Close',()=>call(id,'close_cover'));
    const row=el('div','action-row');row.append(open,close);box.append(row);
    const refresh=()=>{update();open.disabled=state(id).state!=='closed';close.disabled=state(id).state!=='open';};
    widgetUpdates.set(box,refresh);refresh();
  }
  if (kind==='lock') {
    const row=el('div','action-row');row.append(action('Lock',()=>call(id,'lock')),action('Unlock',()=>call(id,'unlock')));box.append(row);
  }
  if (kind==='scene') box.append(action('Activate scene',()=>call(id,'turn_on')));
  showDetails(label(id),box);
}
function showActivity() {
  const body=el('div','detail-row'), list=el('ul','activity');
  body.append(el('p','subtle','Recent local simulation activity.'),list);
  const update=()=>list.replaceChildren(...(sim.log.length ? sim.log.map(event=>{
    const li=el('li');li.append(el('span','',event.message),
      el('time','',new Date(event.at).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})));
    return li;
  }):[el('li','','No simulated activity yet.')]));
  update();widgetUpdates.set(body,update);
  showDetails('Notifications',body);
}
doc.addEventListener('hass-more-info',event=>{event.stopPropagation();openDevice(event.detail?.entityId);});
doc.addEventListener('hass-show-notifications',event=>{event.stopPropagation();showActivity();});

let svg, planActions, projectModel, viewKey, controllerMedia;
function updatePlan(){
  if(!svg) return;
  const states=sim.states;
  for(const rule of rules) {
    if(!rule.property) continue;
    const value=rule.value(states[rule.ids[0]],states,sim.adapter);
    for(const id of rule.elements) {
      const target=svg.getElementById(id);
      if(!target || value===undefined) continue;
      if(rule.property==='class'){
        if(target.getAttribute('class')!==value) target.setAttribute('class',value);
      } else if(target.textContent!==String(value)) target.textContent=value;
    }
  }
  svg.updateDashboardTemperatures?.(sim.adapter);
  svg.updateDashboardShortcuts?.(sim.adapter);
  svg.updateRoomControls?.(sim.adapter);
  svg.updateRoomDeviceControls?.(sim.adapter);
}
async function loadPlan() {
  const host=$('#plan-root');
  try {
    const response=await fetch('./assets/floorplan.svg');
    if(!response.ok) throw new Error('Local floorplan file is unavailable');
    const parsed=new DOMParser().parseFromString(await response.text(),'image/svg+xml');
    if(parsed.documentElement.localName!=='svg') throw new Error('Could not read the floorplan');
    const plan=doc.importNode(parsed.documentElement,true);
    for (const image of plan.querySelectorAll('image')) {
      const ref=image.getAttribute('href') || image.getAttributeNS('http://www.w3.org/1999/xlink','href');
      if(!/^[a-z0-9-]+\.jpg$/.test(ref)) throw new Error('Unexpected floorplan image reference');
      image.removeAttributeNS('http://www.w3.org/1999/xlink','href');
      image.setAttribute('href','./assets/'+ref);
    }
    host.replaceChildren(plan);
    svg=plan;
    planActions=new Map();
    for(const rule of rules) if(rule.action){
      for(const id of rule.elements) planActions.set(id,rule);
    }
    enable_floor_swipes(svg,sim.adapter);
    enable_dashboard_shell(svg,sim.adapter);
    for (const card of data.thermostats) svg.getElementById(card.slot)?.append(thermostat(card.id,card.name));
    enable_room_controls(svg,sim.adapter);
    fit_floorplan(svg,sim.adapter);
    function itemFor(event){
      for(const node of event.composedPath()){
        if(node===svg) break;
        if(node.id && planActions.has(node.id)) return [node,planActions.get(node.id)];
        if(node.matches?.('.zone-area,.zone-control,.temperature-control,.garage-control')) return [node,{action:'room'}];
      }
      return [];
    }
    function activate(event){
      const [node,rule]=itemFor(event);
      if(!rule || event.defaultPrevented) return;
      if(event.type==='keydown'){
        if(event.key!=='Enter'&&event.key!==' ') return;
        event.preventDefault();
      }
      if(rule.action==='floor') svg.switchFloor(node.getAttribute('data-floor'));
      if(rule.action==='room') svg.openRoomControls(node);
      if(rule.action==='toggle' && rule.ids[0]) call(rule.ids[0],'toggle');
    }
    svg.addEventListener('click',activate);
    svg.addEventListener('keydown',activate);
    svg.addEventListener('contextmenu',event=>{
      const [,rule]=itemFor(event);
      if(rule?.info){event.preventDefault();openDevice(rule.ids[0]);}
    });
    updatePlan();
    applyFloorRoute();
  } catch(error) {
    svg=undefined;
    host.replaceChildren(el('p','surface','The local floorplan could not load. Run the demo through a local web server.'));
    console.error(error);
  }
}
function surface(view,title,subtitle) {
  const root=$('#view-'+view), frame=el('section','surface'), heading=el('header','view-heading'), copy=el('div');
  copy.append(el('h1','',title));
  if(subtitle) copy.append(el('p','subtle',subtitle));
  heading.append(copy);frame.append(heading);root.append(frame);
  return [frame,heading];
}
function image(name,alt) {
  const img=el('img');img.src='./assets/'+name;img.alt=alt;img.loading='lazy';img.decoding='async';return img;
}
function controller() {
  const [frame,heading]=surface('dashboard-controller','Ground Floor','Floorplan Controller');
  const nav=el('div','action-row'), planLink=el('a','action','Floorplan'), mediaLink=el('a','action','Media');
  planLink.href='#dashboard-controller';mediaLink.href='#dashboard-controller/media';
  nav.append(planLink,mediaLink);heading.append(nav);
  const wrapper=el('div'), stage=el('div','controller-plan');
  stage.append(image('controller.webp','Ground-floor controller layout'));
  for(const item of data.controller) stage.append(pinned(item.icon,item.id,item.x,item.y,item.size));
  wrapper.append(stage,grid(data.controller.map(item=>item.id)));
  const player=media();
  frame.append(wrapper,player);
  controllerMedia=enabled=>{
    wrapper.hidden=enabled;player.hidden=!enabled;
    planLink.setAttribute('aria-current',enabled?'false':'page');
    mediaLink.setAttribute('aria-current',enabled?'page':'false');
  };
}
function livingHouse(){
  const [frame]=surface('living-house-test','Ground Floor','Living House · Smart Home');
  const layout=el('div','house-split'), view=el('div','house-frame'), side=el('aside','house-controls');
  view.append(image('living-house.webp','Nighttime Living House artwork'),
    pinned('ceiling-light',bySwitch('kitchen_main'),47,54,24),
    pinned('wall-sconce-flat',bySwitch('living_2_sconce'),68,48,24),
    pinned('outdoor-lamp',bySwitch('outdoor_entrance_1'),35,64,24));
  const thermostatId=data.livingThermostat;
  side.append(el('h2','','Climate'),thermostat(thermostatId),grid([
    bySwitch('kitchen_line'),bySwitch('living_2_sconce'),bySwitch('outdoor_entrance_1'),
  ]));
  layout.append(view,side);frame.append(layout);
}
function model(){
  const [frame,heading]=surface('3d-smart-home','3D Smart Home','Select a room or a device marker.');
  const top=el('div','action-row'), floor=el('select');
  floor.setAttribute('aria-label','3D floor');
  data.floors.forEach((item,index)=>{const opt=el('option','',item.name);opt.value=String(index);floor.append(opt);});
  const left=action('Rotate left'),right=action('Rotate right');
  const plus=action('Zoom in'),minus=action('Zoom out');
  const flat=action('Top view'),reset=action('Reset view');
  top.append(floor,left,right,plus,minus,flat,reset);heading.append(top);
  const layout=el('div','model-layout'),stage=el('div','model-stage'),canvas=el('canvas'),side=el('aside','model-sidebar');
  canvas.tabIndex=0;canvas.setAttribute('aria-label','Interactive floor model. Use left and right arrow keys to rotate and plus or minus to zoom.');
  stage.append(canvas);
  const roomControls=el('div','room-controls'), rooms=el('div','room-list');
  side.append(roomControls,rooms);layout.append(stage,side);frame.append(layout);
  projectModel=mountModel(canvas,{floor,left,right,in:plus,out:minus,flat,reset,rooms},data.floors,sim,(room,ids)=>{
    roomControls.replaceChildren(el('h2','',room?.name || 'Rooms'));
    if (room && ids.length) roomControls.append(grid(ids));
    else if(room) roomControls.append(el('p','subtle','No device markers assigned to this room.'));
  },openDevice);
}
function mapView(){
  const [frame,heading]=surface('map','Map','Fictional neighborhood');
  const viewport=el('div','map-surface');
  const drawing=el('div');
  drawing.innerHTML='<svg viewBox="0 0 820 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="820" height="400" fill="#1a3131"/><path fill="#204741" d="M0 70Q220 30 285 160T820 240V400H0Z"/><path fill="#20404e" d="M510 0Q455 170 610 230T600 400h150Q700 270 670 195T720 0Z"/><g stroke="#6a7770" stroke-width="11" fill="none"><path d="M-20 350 165 246l80-20 100-196M125-10l65 100 35 115 168 240M300 56l145 40 100 106 295 140M-20 130l183 50 90-40 185 27M385-20l-40 86-22 92-50 59L152 420M630-10l-80 116 140 60 177 22"/></g><g stroke="#b3b7a1" stroke-width="1.5" fill="none"><path d="M-20 350 165 246l80-20 100-196M125-10l65 100 35 115 168 240M300 56l145 40 100 106 295 140M-20 130l183 50 90-40 185 27M385-20l-40 86-22 92-50 59L152 420M630-10l-80 116 140 60 177 22"/></g></svg>';
  const map=el('div');map.style.position='absolute';map.style.inset='0';
  map.append(drawing.firstElementChild,
    marker('Demo home','⌂',41,50,()=>showDetails('Demo home',el('p','','Fictional home zone · Simulated presence: Home.'))),
    marker('Fictional garden camera','◉',60,65,()=>openDevice('camera.demo_backyard')));
  viewport.append(map,el('span','map-label','Simulated map · Fictional locations'));
  let zoom=1;
  const transform=()=>{map.style.transform='scale('+zoom+')';};
  const actions=el('div','action-row');
  actions.append(action('Zoom in',()=>{zoom=Math.min(2,zoom+.2);transform();}),
    action('Zoom out',()=>{zoom=Math.max(1,zoom-.2);transform();}),
    action('Reset map',()=>{zoom=1;transform();}));
  heading.append(actions);frame.append(viewport);
}

controller();livingHouse();model();mapView();
const links=[...doc.querySelectorAll('[data-view]')];
$('.skip').onclick=event=>{
  event.preventDefault();$('#main').focus();$('#main').scrollIntoView();
};
function applyFloorRoute(){
  const route=location.hash.slice(1).split('/');
  if(svg && route[0]==='dashboard-2d' && ['floor-1','ground','basement','backyard'].includes(route[1])) svg.switchFloor(route[1]);
}
function route(){
  const [page,sub]=location.hash.slice(1).split('/');
  const first=links.find(link=>link.dataset.view===page)?.dataset.view || 'dashboard-2d';
  if(viewKey && viewKey!==first) {
    svg?.closeRoomControls(false);
    if(dialog.open) dialog.close();
  }
  viewKey=first;
  for(const link of links){
    const current=link.dataset.view===first;
    $('#view-'+link.dataset.view).hidden=!current;
    if(current) link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
  }
  if(first==='dashboard-controller') controllerMedia(sub==='media');
  if(first==='3d-smart-home') projectModel();
  if(first==='dashboard-2d') {applyFloorRoute();window.dispatchEvent(new Event('resize'));}
}
window.addEventListener('hashchange',route);route();
sim.onChange(()=>{
  updatePlan();
  for(const [button,id] of bindings) {
    if(button.isConnected) syncBinding(button,id);
    else bindings.delete(button);
  }
  for(const [widget,update] of widgetUpdates) {
    if(widget.isConnected) update();
    else widgetUpdates.delete(widget);
  }
});
let toastTimer;
$('#reset').onclick=()=>{
  sim.reset();svg?.closeRoomControls(false);if(dialog.open) dialog.close();
  const toast=$('#notice');toast.textContent='Simulation reset.';toast.hidden=false;
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>{toast.hidden=true;},2300);
};
loadPlan();
