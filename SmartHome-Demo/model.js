const material = {wood:'#996c4c', concrete:'#647079', tile:'#768489', carpet:'#555c65',
  marble:'#7d8d90', laminate:'#8b7357', vinyl:'#747675'};
const lights = item => /lamp|led_strip/.test(item.type || '');
function inside([x,y], polygon) {
  let hit = false;
  for (let i=0,j=polygon.length-1;i<polygon.length;j=i++) {
    const [a,b]=polygon[i], [c,d]=polygon[j];
    if ((b>y)!==(d>y) && x<(c-a)*(y-b)/(d-b)+a) hit=!hit;
  }
  return hit;
}
function midpoint(points) {
  return points.reduce(([x,y],[a,b])=>[x+a/points.length,y+b/points.length],[0,0]);
}
function block(item) {
  const {x,z,w=.5,d=.5,rotation=0}=item;
  const a=rotation*Math.PI/180;
  return [[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([u,v])=>
    [x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)]);
}
export function mountModel(canvas, controls, floors, simulation, selectRoom, openDevice) {
  let index=Math.max(0,floors.findIndex(floor=>floor.name==='Ground Floor'));
  let yaw=-0.56, zoom=1, tilt=true, selected, frame, hits=[], markers=[], drag;
  const context=canvas.getContext('2d');
  const roomDevices=(floor,room)=>[...new Set([
    room.climate,
    ...[...floor.furniture, ...floor.placements].filter(p=>
      p.entity && inside([p.x,p.z],room.points)).map(p=>p.entity),
    ...floor.openings.filter(p=>p.room_id===room.id).map(p=>p.entity),
  ].filter(Boolean))];

  function requestDraw() {
    if (!frame && !canvas.closest('[hidden]')) frame=requestAnimationFrame(draw);
  }
  function draw() {
    frame=0;
    const {clientWidth:w,clientHeight:h}=canvas;
    if (!w || !h) return;
    const dpr=Math.min(devicePixelRatio || 1,2);
    if (canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)) {
      canvas.width=Math.round(w*dpr); canvas.height=Math.round(h*dpr);
    }
    context.setTransform(dpr,0,0,dpr,0,0);
    context.clearRect(0,0,w,h);
    const floor=floors[index], points=floor.rooms.flatMap(r=>r.points);
    const xs=points.map(p=>p[0]), ys=points.map(p=>p[1]);
    const center=[(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...ys)+Math.max(...ys))/2];
    const cos=Math.cos(yaw), sin=Math.sin(yaw), squash=tilt?.60:1;
    const rotate=([x,y])=>[(x-center[0])*cos-(y-center[1])*sin, (x-center[0])*sin+(y-center[1])*cos];
    const rotated=points.map(rotate), px=rotated.map(p=>p[0]), py=rotated.map(p=>p[1]);
    const scale=Math.min(w*.84/(Math.max(...px)-Math.min(...px)),h*.76/((Math.max(...py)-Math.min(...py))*squash+1.4))*zoom;
    const project=(point, height=0)=>{
      const [x,y]=rotate(point); return [w/2+x*scale,h/2+y*scale*squash-height*scale*(tilt?.72:0)];
    };
    function shape(points,fill,stroke='#172432',line=1) {
      if (!points.length) return;
      context.beginPath();
      points.forEach(([x,y],i)=>i?context.lineTo(x,y):context.moveTo(x,y));
      context.closePath();context.fillStyle=fill;context.fill();
      if (stroke) {context.lineWidth=line;context.strokeStyle=stroke;context.stroke();}
    }
    const ordered=[...floor.rooms].sort((a,b)=>rotate(midpoint(a.points))[1]-rotate(midpoint(b.points))[1]);
    hits=[];markers=[];
    for (const area of floor.outdoor) shape(area.points.map(p=>project(p)),'#334b41');
    for (const room of ordered) {
      const p=room.points.map(point=>project(point)), active=roomDevices(floor,room).some(id=>
        /^(light|switch)\./.test(id) && simulation.states[id].state==='on');
      shape(p,selected===room?'#855f36':active?'#b58b5b':(material[room.floor_material]||'#6b777a'),
        selected===room?'#ffd17d':'#1a2730',selected===room?2:1);
      hits.push({room,points:p});
    }
    for (const room of ordered) {
      const walls=room.points.map((a,i)=>[a,room.points[(i+1)%room.points.length]]);
      for (const [a,b] of walls) {
        if (tilt) shape([project(a),project(b),project(b,.57),project(a,.57)],'#9ba9a9','#455862',.7);
        else {
          context.beginPath();context.moveTo(...project(a));context.lineTo(...project(b));
          context.lineWidth=2;context.strokeStyle='#b3c0c5';context.stroke();
        }
      }
    }
    for (const wall of floor.walls) {
      if (wall.a&&wall.b) shape([project(wall.a),project(wall.b),project(wall.b,.63),project(wall.a,.63)],'#bcc6c7','#374a54');
    }
    for (const opening of floor.openings) {
      const room=floor.rooms.find(r=>r.id===opening.room_id);
      const a=room?.points[opening.edge], b=room?.points[(opening.edge+1)%room.points.length];
      if (!a || !b) continue;
      const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
      if (!length) continue;
      const along=f=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];
      const first=along(opening.offset/length), next=along((opening.width+opening.offset)/length);
      const glass=opening.type==='window';
      if (tilt) shape([project(first,.04),project(next,.04),project(next,.51),project(first,.51)],
        glass?'#79a8bd':'#625043','#20333d',.7);
    }
    const furnishings=[...floor.furniture].filter(item=>Number.isFinite(item.x)&&Number.isFinite(item.z));
    for (const item of furnishings.sort((a,b)=>rotate([a.x,a.z])[1]-rotate([b.x,b.z])[1])) {
      if (lights(item)) continue;
      const height=Math.max(.05,Math.min(1.05, item.h || .30)), corners=block(item);
      if (tilt) for (let n=0;n<4;n++) {
        const a=corners[n],b=corners[(n+1)%4];
        shape([project(a),project(b),project(b,height),project(a,height)],'#414d55','#273844',.55);
      }
      const tone=/bed|sofa|chair/.test(item.type)?'#8897a0':/bath|sink|wash|wc/.test(item.type)?'#c1cbd0':'#927b65';
      shape(corners.map(point=>project(point,height)),tone,'#35454d',.7);
    }
    for (const room of ordered) {
      const [x,y]=project(midpoint(room.points),.20);
      context.font='600 12px system-ui';context.textAlign='center';context.textBaseline='middle';
      context.lineWidth=3;context.strokeStyle='#18242c';context.strokeText(room.name,x,y);
      context.fillStyle='#f3f4f2';context.fillText(room.name,x,y);
    }
    for (const item of [...furnishings.filter(lights),...floor.placements]) {
      if (!item.entity||!Number.isFinite(item.x)||!Number.isFinite(item.z)) continue;
      const [x,y]=project([item.x,item.z],.65);
      const on=simulation.states[item.entity]?.state==='on';
      const size=lights(item)?4:6;
      context.beginPath();context.arc(x,y,size,0,2*Math.PI);
      if (on) { context.shadowColor='#ffda86';context.shadowBlur=10; }
      context.fillStyle=on?'#ffe09b':'#769baa';context.fill();context.shadowBlur=0;
      context.lineWidth=1;context.strokeStyle='#172432';context.stroke();
      markers.push({x,y,entity:item.entity});
    }
  }
  function choose(room) {
    selected=room;
    selectRoom(room,room ? roomDevices(floors[index],room) : []);
    controls.rooms.querySelectorAll('button').forEach(button=>
      button.setAttribute('aria-pressed',String(button.dataset.room===room?.id)));
    requestDraw();
  }
  function setFloor(next) {
    index=next;
    const floor=floors[index];
    controls.floor.value=String(index);
    controls.rooms.replaceChildren(...floor.rooms.map(room=>{
      const button=document.createElement('button');
      button.type='button';button.className='action';button.textContent=room.name;
      button.dataset.room=room.id;button.onclick=()=>choose(room);
      return button;
    }));
    choose(undefined);
  }
  function rotate(amount) {yaw+=amount;requestDraw();}
  function zoomBy(amount) {zoom=Math.max(.6,Math.min(2.6,zoom*amount));requestDraw();}
  controls.floor.onchange=()=>setFloor(Number(controls.floor.value));
  controls.left.onclick=()=>rotate(-Math.PI/12);
  controls.right.onclick=()=>rotate(Math.PI/12);
  controls.in.onclick=()=>zoomBy(1.16);
  controls.out.onclick=()=>zoomBy(1/1.16);
  controls.reset.onclick=()=>{yaw=-.56;zoom=1;requestDraw();};
  controls.flat.onclick=()=>{
    tilt=!tilt;controls.flat.setAttribute('aria-pressed',String(!tilt));requestDraw();
  };
  canvas.addEventListener('pointerdown',event=>{
    if (!event.isPrimary || event.button!==0) return;
    canvas.setPointerCapture(event.pointerId);drag={id:event.pointerId,x:event.clientX,start:event.clientX};
  });
  canvas.addEventListener('pointermove',event=>{
    if (drag?.id!==event.pointerId) return;
    if (Math.abs(event.clientX-drag.start)>5 || drag.moved) {
      drag.moved=true;rotate((event.clientX-drag.x)*.009);drag.x=event.clientX;
    }
  });
  canvas.addEventListener('pointercancel',()=>{drag=undefined;});
  canvas.addEventListener('pointerup',event=>{
    if (drag?.id!==event.pointerId) return;
    if (!drag.moved) {
      const box=canvas.getBoundingClientRect(), x=event.clientX-box.left,y=event.clientY-box.top;
      const marker=[...markers].reverse().find(p=>Math.hypot(x-p.x,y-p.y)<10);
      if (marker) openDevice(marker.entity);
      else choose([...hits].reverse().find(p=>inside([x,y],p.points))?.room);
    }
    drag=undefined;
  });
  canvas.addEventListener('keydown',event=>{
    const actions={ArrowLeft:()=>rotate(-.18),ArrowRight:()=>rotate(.18), '+':()=>zoomBy(1.15), '-':()=>zoomBy(1/1.15)};
    if (actions[event.key]) {event.preventDefault();actions[event.key]();}
  });
  new ResizeObserver(requestDraw).observe(canvas);
  simulation.onChange(requestDraw);
  setFloor(index);
  return requestDraw;
}
