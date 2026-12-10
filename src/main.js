import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
const $=id=>document.getElementById(id);
const initial={cash:2000,scanned:false,tested:false,ordered:false,repaired:false,brakesRenewed:false,inspected:false};
let state={...initial};try{state={...initial,...JSON.parse(localStorage.getItem('spanner-v1')||'{}')}}catch{}
let raised=false,opened=false,wheelOff=false,bolts=5,tightening=false,caliperOff=false,discOff=false,padsOff=false,notice='Inspect the vehicle and scan for faults.';
const save=()=>{try{localStorage.setItem('spanner-v1',JSON.stringify(state))}catch{notice+=' Save unavailable.'}};
const wheelButton=document.createElement('button');wheelButton.id='wheel';$('repair').after(wheelButton);wheelButton.onclick=()=>act(()=>{if(!raised||bolts!==0||caliperOff||tightening)return;wheelOff=!wheelOff;if(!wheelOff)tightening=true;state.inspected=false;notice=wheelOff?'Front wheel removed. Inspect exposed brake disc and caliper.':'Front wheel refitted.'});
const boltButton=document.createElement('button'),caliperButton=document.createElement('button');wheelButton.after(boltButton,caliperButton);
boltButton.onclick=()=>act(()=>{if(!raised||wheelOff)return;if(tightening){bolts++;if(bolts===5)tightening=false;notice=bolts+' of 5 bolts tightened (simulated).'}else{if(bolts===0)return;bolts--;notice=bolts+' bolts remaining.'}state.inspected=false});
caliperButton.onclick=()=>act(()=>{if(!wheelOff)return;if(caliperOff&&(discOff||padsOff))return;caliperOff=!caliperOff;notice=caliperOff?'Caliper removed and supported (simulated).':'Caliper refitted.'});
const padButton=document.createElement('button'),discButton=document.createElement('button'),renewButton=document.createElement('button');caliperButton.after(padButton,discButton,renewButton);
padButton.onclick=()=>act(()=>{if(!caliperOff||discOff)return;padsOff=!padsOff;notice=padsOff?'Pads removed. '+(state.brakesRenewed?'Replacement pads fitted previously.':'Worn pads found.'):'Pads refitted.'});
discButton.onclick=()=>act(()=>{if(!caliperOff||!padsOff)return;discOff=!discOff;notice=discOff?'Brake disc removed.':'Brake disc refitted.'});
renewButton.onclick=()=>act(()=>{if(!discOff||!padsOff||state.brakesRenewed||state.cash<120)return;state.cash-=120;state.brakesRenewed=true;state.inspected=false;notice='Replacement disc and pads purchased for £120. Reassemble the brakes.'});
const inspectButton=document.createElement('button');renewButton.after(inspectButton);
inspectButton.textContent='Final inspection';
inspectButton.onclick=()=>act(()=>{if(raised||opened||wheelOff||bolts!==5||!state.repaired)return;state.inspected=true;notice=state.brakesRenewed?'Inspection passed: ignition and brakes renewed.':'Inspection passed for ignition repair; worn brakes reduce resale value.'});
const diagnostics=document.createElement('details');
const diagnosticTitle=document.createElement('summary');diagnosticTitle.textContent='Diagnostic scanner — live data';
const diagnosticData=document.createElement('pre');diagnosticData.style.whiteSpace='pre-wrap';
diagnostics.append(diagnosticTitle,diagnosticData);$('scan').after(diagnostics);
const meter=document.createElement('button');meter.textContent='Test ignition circuit';diagnostics.after(meter);
meter.onclick=()=>act(()=>{if(!state.scanned||!opened||raised)return;state.tested=true;notice='Simulated guided test: supply and wiring checks pass; coil substitution confirms fault.'});
const practice=document.createElement('details'),practiceTitle=document.createElement('summary'),scenario=document.createElement('select'),answer=document.createElement('select'),check=document.createElement('button'),feedback=document.createElement('output');
practiceTitle.textContent='Electrical fault training academy';scenario.setAttribute('aria-label','Training scenario');answer.setAttribute('aria-label','Diagnosis');
const cases=[{name:'Case A — P0351',supply:'12.4 V',ground:'0.2 Ω',wire:'0.2 Ω',cause:'Coil fault'},{name:'Case B — P0351',supply:'12.4 V',ground:'0.2 Ω',wire:'OL',cause:'Open harness wire'},{name:'Case C — P0351',supply:'12.4 V',ground:'8.5 Ω',wire:'0.2 Ω',cause:'High resistance earth'}];
for(const c of cases)scenario.add(new Option(c.name,c.name));for(const c of cases)answer.add(new Option(c.cause,c.cause));
const evidence=document.createElement('p');function showCase(){const c=cases[scenario.selectedIndex];evidence.textContent='Simulated evidence: supply '+c.supply+'; isolated earth '+c.ground+'; isolated harness '+c.wire+'. In this exercise all other checks are assumed complete.';feedback.textContent='';}scenario.onchange=showCase;check.textContent='Submit diagnosis';check.onclick=()=>{feedback.textContent=answer.value===cases[scenario.selectedIndex].cause?' Correct diagnosis.':' Incorrect — review the circuit evidence before replacing parts.';};practice.append(practiceTitle,scenario,evidence,answer,check,feedback);meter.after(practice);showCase();
const meterPanel=document.createElement('details');const meterHeading=document.createElement('summary');meterHeading.textContent='Digital multimeter practice';meterPanel.append(meterHeading);
const mode=document.createElement('select'),point=document.createElement('select'),reading=document.createElement('output');
mode.setAttribute('aria-label','Meter mode');point.setAttribute('aria-label','Test point');
for(const v of ['DC voltage','Resistance','Continuity'])mode.add(new Option(v,v));
for(const v of ['Supply (powered)','Ground wire (isolated)','Harness wire (isolated)'])point.add(new Option(v,v));
const measure=document.createElement('button');measure.textContent='Take reading';
meterPanel.append(mode,point,measure,reading);meter.after(meterPanel);
measure.onclick=()=>{if(!opened||raised||!state.scanned){reading.textContent=' Scan and open bonnet first.';return}const powered=point.selectedIndex===0;if(powered&&mode.selectedIndex!==0){reading.textContent=' Unsafe mode: isolate power before resistance or continuity testing.';return}if(!powered&&mode.selectedIndex===0){reading.textContent=' 0 V — isolated training circuit.';return}reading.textContent=powered?' 12.4 V (simulated)':mode.selectedIndex===1?' 0.2 Ω (simulated)':' Continuity — pass (simulated)';};
function refresh(){meter.disabled=!state.scanned||!opened||raised||state.tested||state.repaired;diagnosticData.textContent=!state.scanned?'Connect scanner using Scan first.':[
'ECU: Engine control module',
'DTC: '+(state.repaired?'No active faults':'P0351 — Ignition coil A primary/secondary circuit'),
'Engine speed: '+(state.repaired?'780':'710–850')+' rpm (simulated idle)',
'Coolant: 87 °C (simulated)',
'Battery: 13.9 V (simulated charging)',
'Cylinder 1 misfire counter: '+(state.repaired?'0':'24'),
'Data is fictional training telemetry, not measured vehicle data.'
].join('\n');inspectButton.disabled=raised||opened||wheelOff||bolts!==5||!state.repaired;padButton.textContent=padsOff?'Refit pads':'Remove pads';padButton.disabled=!caliperOff||discOff;discButton.textContent=discOff?'Refit disc':'Remove disc';discButton.disabled=!caliperOff||!padsOff;renewButton.textContent='Buy brake kit £120';renewButton.disabled=!discOff||!padsOff||state.brakesRenewed||state.cash<120;boltButton.textContent=tightening?'Tighten bolt ('+bolts+'/5)':'Undo bolt ('+bolts+'/5)';boltButton.disabled=!raised||wheelOff||(!tightening&&bolts===0);caliperButton.textContent=caliperOff?'Refit caliper':'Remove caliper';caliperButton.disabled=!wheelOff||discOff||padsOff; wheelButton.textContent=wheelOff?'Refit front wheel':'Remove front wheel';wheelButton.disabled=!raised||bolts!==0||caliperOff||tightening; $('money').textContent='£'+state.cash; $('status').textContent=notice; $('scan').disabled=state.scanned; $('order').disabled=!state.tested||state.ordered||state.cash<85; $('repair').disabled=!state.ordered||state.repaired||!opened||raised; $('sell').disabled=!state.repaired||!state.inspected||raised||opened; $('lift').textContent=raised?'Lower lift':'Raise lift'; $('bonnet').textContent=opened?'Close bonnet':'Open bonnet'; }
function act(fn){fn();save();refresh()}
$('scan').onclick=()=>act(()=>{state.scanned=true;notice='P0351: ignition coil A circuit fault. Open bonnet and test ignition circuit before ordering parts.'});
$('order').onclick=()=>act(()=>{state.cash-=85;state.ordered=true;notice='Replacement coil delivered (instant delivery in this prototype).'});
$('repair').onclick=()=>act(()=>{state.repaired=true;notice='Coil fitted. Simulated fault cleared.'});
$('sell').onclick=()=>act(()=>{const proceeds=state.brakesRenewed?650:450;state={...initial,cash:state.cash+proceeds};notice='Vehicle sold; £'+proceeds+' credited. Next training vehicle ready.'});
$('lift').onclick=()=>act(()=>{if(wheelOff||bolts!==5){notice='Refit wheel and secure bolts before lowering lift.';return}if(opened){notice='Close bonnet before operating lift.';return}raised=!raised;state.inspected=false;notice=raised?'Vehicle raised.':'Vehicle lowered.'});
$('bonnet').onclick=()=>act(()=>{if(raised){notice='Lower lift before opening bonnet.';return}opened=!opened;state.inspected=false;notice=opened?'Engine bay exposed.':'Bonnet closed.'});
refresh();
try{
const scene=new T.Scene();scene.background=new T.Color(0x252d34);
const host=$('scene'),renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));host.appendChild(renderer.domElement);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;const pmrem=new T.PMREMGenerator(renderer);const room=new RoomEnvironment();scene.environment=pmrem.fromScene(room,.04).texture;room.dispose();pmrem.dispose();
const camera=new T.PerspectiveCamera(45,1,.1,100);camera.position.set(5.4,3.5,6.2);
const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,1,0);controls.enableDamping=true;controls.minDistance=3;controls.maxDistance=16;controls.maxPolarAngle=Math.PI/2-.03;
scene.add(new T.HemisphereLight(0xffffff,0x505050,2));const light=new T.DirectionalLight(0xffffff,2);light.position.set(4,8,3);light.castShadow=true;light.shadow.mapSize.set(1024,1024);Object.assign(light.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.5,far:22});light.shadow.bias=-.0004;scene.add(light);
const mat=(c,m=0)=>new T.MeshStandardMaterial({color:c,metalness:m,roughness:.55});
const steel=mat(0x68747c,.6),blue=mat(0x28628a,.4),rubber=mat(0x181818),glass=mat(0x263e4c,.3),red=new T.MeshPhysicalMaterial({color:0x777e85,metalness:.55,roughness:.28,clearcoat:1,clearcoatRoughness:.15}),yellow=mat(0xe0b33b);
function box(parent,w,h,d,x,y,z,m){const mesh=new T.Mesh((m===red?new RoundedBoxGeometry(w,h,d,3,Math.min(w,h,d)*.35):new T.BoxGeometry(w,h,d)),m);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh}
const cv=document.createElement('canvas');cv.width=cv.height=256;const ctx=cv.getContext('2d');const pixels=ctx.createImageData(256,256);for(let i=0;i<pixels.data.length;i+=4){const v=105+Math.floor(Math.random()*35);pixels.data.set([v,v,v,255],i)}ctx.putImageData(pixels,0,0);const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(12,12);box(scene,14,.15,14,0,-.08,0,new T.MeshStandardMaterial({map:tex,roughness:.85}));
box(scene,14,5,.2,0,2.5,-6,mat(0x41494f));box(scene,.2,5,12,-6,2.5,0,mat(0x41494f));
for(const x of [-1.65,1.65]){box(scene,.28,3.5,.35,x,1.75,0,blue);box(scene,.65,.12,.65,x,.06,0,steel)}
const moving=new T.Group();scene.add(moving);
for(const x of [-1,1])for(const z of [-1.1,1.1])box(moving,1.1,.12,.22,x*.98,.23,z,yellow);
const car=new T.Group();moving.add(car);const removable=[];let frontCaliper,frontDisc;
box(car,1.8,.38,4.1,0,.64,0,red);function taperedCabin(){const shape=new T.Shape();shape.moveTo(-.98,.93);shape.lineTo(.55,.93);shape.lineTo(.02,1.43);shape.lineTo(-.85,1.43);shape.lineTo(-1.48,.93);shape.closePath();const g=new T.ExtrudeGeometry(shape,{depth:1.48,bevelEnabled:true,bevelSize:.045,bevelThickness:.045,bevelSegments:2,steps:1});g.translate(0,0,-.74);g.rotateY(-Math.PI/2);const mesh=new T.Mesh(g,glass);mesh.castShadow=true;car.add(mesh);}taperedCabin();box(car,1.49,.065,.91,0,1.45,-.42,rubber);
box(car,1.8,.25,.9,0,.93,-1.6,red);box(car,1.75,.12,.98,0,.48,1.55,steel);
for(const x of [-.91,.91]){box(car,.12,.38,1.05,x,.88,1.52,red);for(const z of [-1.35,1.35]){const wheel=new T.Mesh(new T.CylinderGeometry(.34,.34,.24,28),rubber);wheel.rotation.z=Math.PI/2;wheel.position.set(x,.34,z);car.add(wheel);if(x>0&&z>0)removable.push(wheel);const hub=new T.Mesh(new T.CylinderGeometry(.19,.19,.25,20),steel);hub.rotation.z=Math.PI/2;hub.position.copy(wheel.position);car.add(hub);if(x>0&&z>0)removable.push(hub)}}
box(car,.75,.34,.62,0,.83,1.48,steel);const coil=box(car,.18,.16,.4,.22,1.04,1.48,mat(0x242424));box(car,.34,.25,.36,-.57,.77,1.65,rubber);
const bonnet=new T.Group();bonnet.position.set(0,1.13,.96);car.add(bonnet);box(bonnet,1.8,.1,1.08,0,0,.54,red);

// CSL-inspired styling; independently modeled approximate geometry.
const accent=mat(0xb91d28), lamp=mat(0xc6e6ff,.25), dark=mat(0x111418,.25);
for(const x of [-.25,.25]){
 box(car,.45,.59,.09,x,.72,2.07,accent);
 box(car,.39,.53,.1,x,.72,2.12,dark);
 for(let i=0;i<5;i++)box(car,.35,.018,.025,x,.52+i*.095,2.18,steel);
}
for(const x of [-.68,.68]){
 box(car,.43,.15,.1,x,.98,2.04,lamp);
 box(car,.43,.23,.1,x,.47,2.08,dark);
 box(bonnet,.29,.015,.72,x*.65,.058,.52,dark);
 box(bonnet,.025,.019,.72,x*.65+.15,.06,.52,accent);
 box(car,.15,.07,3.3,x*1.35,.39,0,dark);
 box(car,.36,.12,.07,x,.93,-2.08,accent);
}
box(car,1.94,.07,.3,0,.35,2.03,dark);
box(car,1.7,.09,.18,0,1.1,-1.98,dark);
for(const side of [-1,1]){
 box(car,.28,.15,.22,side*1.02,1.13,.38,dark);
 for(const z of [-1.35,1.35]){
 const disc=new T.Mesh(new T.CylinderGeometry(.245,.245,.025,32),steel);disc.rotation.z=Math.PI/2;disc.position.set(side*1.035,.34,z);car.add(disc);if(side>0&&z>0)frontDisc=disc;
 const cal=box(car,.045,.19,.12,side*1.06,.36,z+.17,accent);if(side>0&&z>0)frontCaliper=cal;
 for(let i=0;i<10;i++){const a=i*Math.PI/5;const spoke=box(car,.035,.25,.035,side*1.09,.34+Math.cos(a)*.12,z+Math.sin(a)*.12,dark);spoke.rotation.x=a;if(side>0&&z>0)removable.push(spoke);}
 }
}

// Workshop equipment and lighting.
for(const x of [-4,0,4]){
 box(scene,2.5,.08,.3,x,4.5,-3,mat(0xffffff));
 const fixture=new T.PointLight(0xffffff,12,9);fixture.position.set(x,4.3,-3);scene.add(fixture);
}
box(scene,3,.9,.65,-3,.48,-5.5,dark);
box(scene,3.1,.1,.75,-3,.98,-5.5,steel);
for(let i=0;i<4;i++){box(scene,2.8,.14,.04,-3,.2+i*.19,-5.15,accent);box(scene,.65,.035,.06,-3,.2+i*.19,-5.1,steel)}
box(scene,.7,1.1,.55,3,.55,-5,blue);
for(let i=0;i<6;i++)box(car,.13,.09,.13,.22,1.03,1.1+i*.13,dark);
// Workshop detail and wheel hardware.
for(const side of [-1,1]){
 box(car,.035,.025,1.48,side*.91,.99,-.34,dark);
 box(car,.045,.055,.22,side*.94,.94,-.65,steel);
 for(const z of [-1.35,1.35]){
  const rim=new T.Mesh(new T.TorusGeometry(.225,.025,8,32),steel);rim.rotation.y=Math.PI/2;rim.position.set(side*1.1,.34,z);car.add(rim);if(side>0&&z>0)removable.push(rim);
  for(let i=0;i<5;i++){const a=i*2*Math.PI/5;const lug=new T.Mesh(new T.CylinderGeometry(.023,.023,.045,6),steel);lug.rotation.z=Math.PI/2;lug.position.set(side*1.13,.34+.085*Math.cos(a),z+.085*Math.sin(a));car.add(lug);if(side>0&&z>0)removable.push(lug);}
 }
}
for(const x of [-2.4,2.4])box(scene,.075,.008,5.8,x,.005,0,yellow);
for(let i=0;i<5;i++)box(scene,.23,.008,.65,-2.4,.007,-2.4+i*.42,dark);
box(scene,2.5,.08,.55,3.6,1.5,-5.5,steel);
for(let i=0;i<5;i++)box(scene,.27,.3,.35,2.65+i*.43,1.69,-5.5,i%2?blue:dark);
box(scene,14,.18,.12,0,.25,-5.86,yellow);
for(const x of [-.48,.48]){box(car,.21,.12,.65,x,1.02,1.48,dark);for(let i=0;i<4;i++)box(car,.19,.035,.035,x,1.09,1.23+i*.14,steel);}
for(const x of [-.65,.65]){const pipe=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(x,.85,1.95),new T.Vector3(x,1.02,1.7),new T.Vector3(x*.65,1.02,1.32)]),12,.045,8,false),rubber);car.add(pipe);}
const views=document.createElement('div');host.after(views);for(const [label,pos,target] of [['Garage',[5.4,3.5,6.2],[0,1,0]],['Engine bay',[2.1,3.1,3.7],[0,1,1.45]],['Front brakes',[3.5,1.3,2.4],[1,.34,1.35]]]){const b=document.createElement('button');b.textContent=label;b.onclick=()=>{camera.position.set(pos[0],pos[1]+moving.position.y,pos[2]);controls.target.set(target[0],target[1]+moving.position.y,target[2]);controls.update()};views.append(b)}const version=document.createElement('small');version.textContent='Prototype 0.5';views.append(version);
// Reference-inspired serviceable front brake assembly.
const rotorDetail=new T.Group(),caliperDetail=new T.Group(),padDetail=new T.Group();car.add(rotorDetail,caliperDetail,padDetail);
const brushed=new T.MeshStandardMaterial({color:0xbfc3c6,metalness:.85,roughness:.36}),hubMat=mat(0x55575a,.7),blueCal=mat(0x1260c8,.55);
function axial(parent,r,d,x,y,z,m){const o=new T.Mesh(new T.CylinderGeometry(r,r,d,48),m);o.rotation.z=Math.PI/2;o.position.set(x,y,z);parent.add(o);return o}
const cy=.34,cz=1.35;
axial(rotorDetail,.247,.035,1.05,cy,cz,brushed);
axial(rotorDetail,.135,.045,1.075,cy,cz,hubMat);
for(let i=0;i<24;i++){const a=i*Math.PI/12;for(const rad of [.18,.215])axial(rotorDetail,.009,.002,1.069,cy+Math.cos(a+rad)*rad,cz+Math.sin(a+rad)*rad,dark);}
axial(car,.085,.065,1.04,cy,cz,steel);
for(let i=0;i<5;i++){const a=i*Math.PI*2/5;axial(rotorDetail,.012,.004,1.099,cy+.085*Math.cos(a),cz+.085*Math.sin(a),dark);}
for(let i=0;i<3;i++){const a=-.5+i*.5;const mesh=new T.Mesh(new RoundedBoxGeometry(.105,.12,.105,3,.025),blueCal);mesh.position.set(1.09,cy+Math.sin(a)*.22,cz+Math.cos(a)*.22);mesh.rotation.x=-a;caliperDetail.add(mesh);}
box(padDetail,.025,.13,.07,1.075,cy,cz+.185,dark);
const strut=new T.Mesh(new T.CylinderGeometry(.045,.045,.49,20),steel);strut.position.set(.78,.65,cz);car.add(strut);
const springPoints=[];for(let i=0;i<=120;i++){const a=i/120*Math.PI*12;springPoints.push(new T.Vector3(.78+.083*Math.cos(a),.52+i/120*.35,cz+.083*Math.sin(a)));}car.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(springPoints),120,.012,8,false),dark));
if(frontDisc)frontDisc.visible=false;if(frontCaliper)frontCaliper.visible=false;
const ray=new T.Raycaster();let down;renderer.domElement.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});renderer.domElement.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>8||!opened)return;const b=renderer.domElement.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1),camera);if(ray.intersectObject(coil).length){notice=state.repaired?'Ignition coil: replaced.':'Ignition coil: inspect and scan for fault.';refresh()}});
function resize(){const w=host.clientWidth,h=host.clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix()}new ResizeObserver(resize).observe(host);resize();
renderer.setAnimationLoop(()=>{moving.position.y=T.MathUtils.lerp(moving.position.y,raised?1.8:0,.07);bonnet.rotation.x=T.MathUtils.lerp(bonnet.rotation.x,opened?-1.1:0,.1);for(const mesh of removable)mesh.visible=!wheelOff;rotorDetail.visible=!discOff;caliperDetail.visible=!caliperOff;padDetail.visible=!padsOff;controls.update();renderer.render(scene,camera)});
}catch(e){$('scene').textContent='3D unavailable on this device. Repair controls remain usable.';console.error(e)}
