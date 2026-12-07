import { useEffect, useRef, useState } from 'react';
import type { Game } from './simulation';
export type Station = 'computer' | 'tools' | 'lift' | 'car';
export type Point = { x: number; y: number };
export const stations: Record<Station, Point> = { computer: { x: 160, y: 80 }, tools: { x: 80, y: 290 }, lift: { x: 440, y: 350 }, car: { x: 220, y: 350 } };
const p = (x: number, y: number, z = 0) => ({ x: 600 + (x - y) * .86, y: 135 + (x + y) * .43 - z });
const pts = (values: number[][]) => values.map(v => { const q = p(v[0] ?? 0, v[1] ?? 0, v[2] ?? 0); return `${q.x},${q.y}`; }).join(' ');
function Box({ x, y, w, d, h, tone = 'steel', z = 0 }: { x: number; y: number; w: number; d: number; h: number; tone?: string; z?: number }) { return <g className={`prop-${tone}`}><polygon className="box-front" points={pts([[x,y+d,z],[x+w,y+d,z],[x+w,y+d,z+h],[x,y+d,z+h]])}/><polygon className="box-side" points={pts([[x+w,y,z],[x+w,y+d,z],[x+w,y+d,z+h],[x+w,y,z+h]])}/><polygon className="box-top" points={pts([[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]])}/></g>; }
export function blocked(q: Point, hasCar: boolean) { return q.x < 35 || q.y < 35 || q.x > 565 || q.y > 565 || (q.y < 72 && q.x < 490) || (q.x < 70 && q.y < 400) || (hasCar && q.x > 250 && q.x < 395 && q.y > 210 && q.y < 420) || (q.x > 420 && q.x < 450 && q.y > 220 && q.y < 290); }
export function useMechanic(hasCar: boolean, active: boolean, onInteract: (s: Station) => void) {
  const [position, setPosition] = useState<Point>({ x: 170, y: 110 }); const pos = useRef(position); const keys = useRef(new Set<string>()); const path = useRef<Point[]>([]); const interact = useRef(onInteract); interact.current = onInteract;
  const nearby = (Object.keys(stations) as Station[]).find(s => Math.hypot(position.x-stations[s].x,position.y-stations[s].y) < 85);
  function walkTo(station: Station) {
    const start = { x: Math.round(pos.current.x / 20)*20, y: Math.round(pos.current.y / 20)*20 }; const end = stations[station];
    const queue: Point[] = [start]; const seen = new Set([`${start.x},${start.y}`]); const parents = new Map<string, Point>(); let found: Point | undefined;
    for (let i=0;i<queue.length;i++) { const q = queue[i]; if (!q) continue; if (Math.hypot(q.x-end.x,q.y-end.y)<28) { found=q; break; } for (const [dx,dy] of [[20,0],[-20,0],[0,20],[0,-20]]) { const next={ x:q.x+(dx ?? 0), y:q.y+(dy ?? 0) }; const id=`${next.x},${next.y}`; if (!seen.has(id)&&!blocked(next,hasCar)) { seen.add(id); parents.set(id,q); queue.push(next); } } }
    const steps: Point[]=[]; while(found) { steps.unshift(found); found=parents.get(`${found.x},${found.y}`); } path.current=steps;
  }
  useEffect(() => { if(!active) { keys.current.clear(); path.current=[]; return; } let frame=0; let last=0;
    const tick=(time:number) => { const dt=Math.min((time-last)/1000,.04); last=time; let dx=0,dy=0; const k=keys.current;
      if(k.has('arrowup')||k.has('w')) {dx-=1;dy-=1;} if(k.has('arrowdown')||k.has('s')) {dx+=1;dy+=1;} if(k.has('arrowleft')||k.has('a')) {dx-=1;dy+=1;} if(k.has('arrowright')||k.has('d')) {dx+=1;dy-=1;}
      if(dx||dy) path.current=[]; else { const next=path.current[0]; if(next) {dx=next.x-pos.current.x;dy=next.y-pos.current.y;if(Math.hypot(dx,dy)<5)path.current.shift();} }
      const length=Math.hypot(dx,dy); if(length>0) { const speed=Math.min(115*dt,length); const next={x:pos.current.x+dx/length*speed,y:pos.current.y+dy/length*speed}; if(!blocked(next,hasCar)) {pos.current=next;setPosition(next);} else {const horizontal={x:next.x,y:pos.current.y};const vertical={x:pos.current.x,y:next.y};if(!blocked(horizontal,hasCar))pos.current=horizontal;else if(!blocked(vertical,hasCar))pos.current=vertical;else path.current=[];setPosition({...pos.current});} } frame=requestAnimationFrame(tick); }; frame=requestAnimationFrame(tick);
    const down=(e:KeyboardEvent)=> { if(['INPUT','TEXTAREA','SELECT'].includes((e.target as HTMLElement)?.tagName))return; const key=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d','e'].includes(key))e.preventDefault();keys.current.add(key);if(key==='e'&&!e.repeat) {const station=(Object.keys(stations) as Station[]).find(s=>Math.hypot(pos.current.x-stations[s].x,pos.current.y-stations[s].y)<85);if(station)interact.current(station);} }; const up=(e:KeyboardEvent)=>keys.current.delete(e.key.toLowerCase());const clear=()=>keys.current.clear();
    window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clear); return()=> {cancelAnimationFrame(frame);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear);keys.current.clear();};
  },[hasCar,active]);
  return {position,nearby,walkTo,hold:(key:string,on:boolean)=>{if(on)keys.current.add(key);else keys.current.delete(key);}};
}
export function Workshop({ game, position, nearby, onStation }: { game: Game; position: Point; nearby: Station | undefined; onStation: (s: Station) => void }) {
  const car=game.ramps[0]?.car; const raised=game.ramps[0]?.raised; const avatar=p(position.x,position.y);const hour=Math.floor(game.minutes/60)%24;const night=hour<7||hour>=18;
  const marker=(s:Station,label:string)=> { const q=p(stations[s].x,stations[s].y);return <g className={`station-marker ${nearby===s?'near':''}`} role="button" tabIndex={0} aria-label={label} onClick={()=>onStation(s)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' ')onStation(s);}} transform={`translate(${q.x} ${q.y+20})`}><circle r="12"/><text y="4" textAnchor="middle">{s==='computer'?'PC':s==='tools'?'T':s==='lift'?'L':'01'}</text><text className="marker-label" x="20" y="4">{label}</text></g>;};
  return <svg className={`workshop-art ${night?'night':''}`} viewBox="0 0 1200 760" aria-label="Isometric workshop with a walkable mechanic, office computer, tool cabinets and vehicle lift">
    <defs><linearGradient id="wall" x2="0" y2="1"><stop stopColor="var(--wall-light)"/><stop offset="1" stopColor="var(--wall-dark)"/></linearGradient><linearGradient id="concrete" x1="0" x2="1" y2="1"><stop stopColor="var(--floor-light)"/><stop offset="1" stopColor="var(--floor-dark)"/></linearGradient><linearGradient id="sun" x2=".4" y2="1"><stop stopColor="var(--daylight)" stopOpacity=".28"/><stop offset="1" stopColor="var(--daylight)" stopOpacity="0"/></linearGradient><linearGradient id="paint" x2=".3" y2="1"><stop stopColor="var(--car-highlight)"/><stop offset=".45" stopColor="var(--car-paint)"/><stop offset="1" stopColor="var(--car-shadow)"/></linearGradient><radialGradient id="pool"><stop stopColor="var(--daylight)" stopOpacity=".12"/><stop offset="1" stopColor="var(--daylight)" stopOpacity="0"/></radialGradient><filter id="shadow"><feGaussianBlur stdDeviation="7"/></filter><pattern id="corrugation" width="11" height="11" patternUnits="userSpaceOnUse"><path d="M1 0V11 M4 0V11" stroke="var(--steel-edge)" strokeOpacity=".28"/></pattern></defs>
    <ellipse cx="600" cy="525" rx="530" ry="190" fill="var(--scene-shadow)" opacity=".5" filter="url(#shadow)"/>
    <polygon points="84,397 600,139 1116,397 600,655" fill="url(#concrete)"/><polygon points="84,397 600,655 1116,397 1116,413 600,672 84,413" fill="var(--floor-edge)"/>
    <polygon points="84,397 84,156 600,-102 600,139" fill="url(#wall)"/><polygon points="600,-102 1116,156 1116,397 600,139" fill="url(#wall)"/>
    <polygon points="84,397 84,156 600,-102 600,139 1116,397 1116,156 600,-102" fill="url(#corrugation)"/>
    {Array.from({length:7},(_,i)=><g key={i} className="floor-seam"><path d={`M${pts([[i*100,0],[i*100,600]]).replace(' ',' L')}`}/><path d={`M${pts([[0,i*100],[600,i*100]]).replace(' ',' L')}`}/></g>)}
    <path d="M84 349L600 91 1116 349 M84 170L600 -88 1116 170" className="beam-line"/>
    {[80,280,490].map(x=><g key={x}><Box x={x} y={0} w={14} d={16} h={235}/><Box x={0} y={x} w={16} d={14} h={235}/></g>)}
    {[125,350].map(x=><g key={x}><polygon points={pts([[x,0,155],[x+135,0,155],[x+135,0,215],[x,0,215]])} className="window-glass"/><path d={`M${pts([[x+67,0,155],[x+67,0,215]]).replace(' ',' L')}`} className="window-frame"/><polygon points={pts([[x,0,155],[x+135,0,155],[x+300,350,0],[x+150,400,0]])} fill="url(#sun)" className="sunlight"/></g>)}
    <polygon points={pts([[0,365,0],[0,550,0],[0,550,185],[0,365,185]])} className="shutter"/>
    {Array.from({length:16},(_,i)=><path key={i} d={`M${pts([[0,365,i*11],[0,550,i*11]]).replace(' ',' L')}`} className="shutter-line"/>)}
    <Box x={0} y={355} w={13} d={12} h={195}/><Box x={0} y={550} w={13} d={12} h={195}/>
    <text x="145" y="285" transform="rotate(-26 145 285)" className="wall-sign">SPANNER & SALVAGE</text><text x="158" y="305" transform="rotate(-26 158 305)" className="wall-subsign">INDEPENDENT MOTOR WORKS</text>
    <Box x={70} y={8} w={350} d={50} h={72} tone="cabinet"/><Box x={65} y={4} w={360} d={60} h={7} z={72} tone="wood"/>
    {[90,150,210,270,330,390].map(x=><g key={x}>{[22,40,58].map(z=><path key={z} d={`M${pts([[x,59,z],[x+42,59,z]]).replace(' ',' L')}`} className="drawer-line"/>)}<Box x={x+12} y={61} w={18} d={3} h={2} z={52} tone="chrome"/></g>)}
    <Box x={8} y={100} w={48} d={230} h={68} tone="cabinet"/><Box x={4} y={96} w={58} d={238} h={8} z={68} tone="wood"/>
    <Box x={20} y={195} w={24} d={35} h={30} z={76} tone="red"/><Box x={19} y={270} w={20} d={26} h={5} z={76} tone="chrome"/>
    <Box x={95} y={20} w={52} d={6} h={33} z={80} tone="cabinet"/>
    <polygon points={pts([[99,27,87],[141,27,87],[141,27,110],[99,27,110]])} className="pc-screen"/><Box x={108} y={28} w={25} d={12} h={2} z={79} tone="steel"/>
    <Box x={165} y={16} w={22} d={30} h={27} z={79} tone="cabinet"/><Box x={195} y={16} w={18} d={20} h={20} z={79} tone="amber"/>
    <Box x={465} y={10} w={68} d={42} h={100} tone="steel"/><Box x={474} y={53} w={50} d={2} h={62} z={20} tone="cabinet"/>
    <Box x={490} y={460} w={50} d={55} h={32} tone="wood"/><Box x={502} y={468} w={30} d={34} h={22} z={32} tone="wood"/>
    <g className="bay-markings"><polygon points={pts([[225,170],[455,170],[455,465],[225,465]])}/><path d={`M${pts([[225,180],[250,180]]).replace(' ',' L')} M${pts([[435,180],[455,180]]).replace(' ',' L')}`}/></g>
    <text x="633" y="497" transform="rotate(26 633 497)" className="floor-number">01</text>
    <Box x={238} y={270} w={24} d={26} h={8} tone="cabinet"/><Box x={240} y={272} w={20} d={22} h={140} tone="red"/>
    <Box x={260} y={277} w={70} d={13} h={8} z={raised?75:15} tone="cabinet"/>
    {car ? <g transform={`translate(${p(320,310).x} ${p(320,310).y-(raised?65:0)})`}>
      <ellipse cx="4" cy="25" rx="104" ry="51" fill="var(--scene-shadow)" opacity=".7" filter="url(#shadow)"/>
      <g className="tyres"><ellipse cx="-72" cy="17" rx="15" ry="22" transform="rotate(-25 -72 17)"/><ellipse cx="69" cy="44" rx="15" ry="22" transform="rotate(-25 69 44)"/><ellipse cx="-72" cy="17" rx="7" ry="12" className="wheel-hub"/><ellipse cx="69" cy="44" rx="7" ry="12" className="wheel-hub"/></g>
      <path d="M-115 -7 L-45 -53 31 -44 115 0 110 35 48 63 -112 0Z" fill="url(#paint)" stroke="var(--car-edge)" strokeWidth="1.5"/>
      <path d="M-53 -52 L-42 -83 9 -102 66 -77 80 -37 31 -17Z" fill="url(#paint)" stroke="var(--car-edge)"/>
      <path d="M-40 -78 L8 -96 52 -76 7 -55Z" className="car-glass"/><path d="M13 -51 L57 -72 72 -38 30 -22Z" className="car-glass"/><path d="M-48 -48 L-39 -71 1 -51 -4 -30Z" className="car-glass"/>
      <path d="M-100 -8L-40 -44 -5 -25 -63 9Z" fill="var(--car-highlight)" opacity=".55"/><path d="M-63 9L46 58 M-6 -25L-6 33 M34 -21L34 50" className="car-panel"/>
      <path d="M-107 -6L-87 4 -84 13 -109 2 M85 20L107 9 107 21 84 33" className="headlight"/><path d="M-77 17L-15 47" className="car-grille"/><path d="M-48 28L-23 40" className="plate"/><path d="M3 5L14 10 M47 25L59 30" className="door-handle"/>
      <path d="M66 -61L75 -58 77 -45 67 -47" fill="var(--car-shadow)"/>
    </g> : <g><polygon points={pts([[275,260],[385,260],[385,390],[275,390]])} fill="var(--bay-empty)" opacity=".24"/><text x="588" y="427" className="empty-bay-label" textAnchor="middle">YOUR NEXT PROJECT</text></g>}
    <Box x={425} y={270} w={25} d={27} h={8} tone="cabinet"/><Box x={428} y={272} w={20} d={22} h={140} tone="red"/><Box x={370} y={277} w={60} d={13} h={8} z={raised?75:15} tone="cabinet"/>
    <Box x={448} y={277} w={4} d={10} h={25} z={65} tone="cabinet"/>
    <g transform="translate(755 272)"><path d="M0 0L36 18" className="hanging-cable"/><path d="M36 18V62" className="hanging-cable"/><ellipse cx="36" cy="64" rx="13" ry="6" fill="var(--lamp)"/></g><ellipse cx="720" cy="445" rx="200" ry="120" fill="url(#pool)"/>
    {marker('computer','OFFICE PC')}{marker('tools','TOOL BENCH')}{marker('lift','LIFT CONTROL')}{car&&marker('car','ENGINE BAY')}
    <g transform={`translate(${avatar.x} ${avatar.y})`} className="mechanic"><ellipse cy="3" rx="16" ry="8" fill="var(--scene-shadow)" opacity=".65"/><path d="M-8 -21L-10 -3 -3 1 1 -19 M3 -20L4 -2 12 1 10 -23" fill="var(--overalls-dark)"/><path d="M-12 -48Q1 -56 12 -46L11 -21Q1 -16 -10 -23Z" fill="var(--overalls)"/><path d="M-11 -46L-19 -29 -14 -24 -5 -41 M11 -44L17 -29 12 -23 5 -40" fill="var(--overalls)"/><circle cx="-15" cy="-25" r="4" fill="var(--skin)"/><circle cx="14" cy="-24" r="4" fill="var(--skin)"/><path d="M-3 -51V-56H6V-48" fill="var(--skin)"/><ellipse cx="2" cy="-61" rx="9" ry="11" fill="var(--skin)"/><path d="M-7 -61Q-9 -77 6 -72L12 -65 6 -62Z" fill="var(--hair)"/><path d="M-9 -44L8 -39 M0 -45V-28" stroke="var(--overall-trim)" strokeWidth="2"/><path d="M-11 -3L-3 1 M4 -2L12 1" stroke="var(--boot)" strokeWidth="6"/><circle cy="-88" r="3" fill="var(--primary)"/><path d="M-6 -95L0 -89 6 -95" stroke="var(--primary)" fill="none" strokeWidth="2"/></g>
  </svg>;
}