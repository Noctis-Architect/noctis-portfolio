/* ==========================================================================
   Noctis Architect — Nissan Z24 engine, interactive 3D (three.js r128)
   NXZ24.mount(root) builds the model inside root and returns destroy().
   The page keeps working after app.js swaps <main>: the loop stops and
   frees the GPU as soon as root leaves the document.
   ========================================================================== */
(function () {
'use strict';

function mount(root) {
const H = document.documentElement;
const q = s => root.querySelector(s);
const qa = s => Array.prototype.slice.call(root.querySelectorAll(s));
const fa = () => H.lang === 'fa';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const stage = q('.z24-stage'), canvas = q('.z24-gl');
const off = [];   /* cleanup callbacks */
const on = (el, ev, fn, o) => { el.addEventListener(ev, fn, o); off.push(() => el.removeEventListener(ev, fn, o)); };

const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.88;
renderer.setClearColor(0x000000,0);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35,1,0.1,200);
camera.position.set(8.5,6.5,-11);
const hemi=new THREE.HemisphereLight(0xe6eef8,0x2b2722,0.95); scene.add(hemi);
const d1 = new THREE.DirectionalLight(0xffffff,1.25); d1.position.set(6,10,7); scene.add(d1);
const d2 = new THREE.DirectionalLight(0xbfd4ff,0.55); d2.position.set(-7,4,-6); scene.add(d2);
const d3 = new THREE.DirectionalLight(0xffe2c0,0.35); d3.position.set(0,-6,3); scene.add(d3);

/* orbit: drag to rotate (on touch only sideways, so the page still scrolls), slow auto-rotate until the first drag */
const orbit={yaw:-0.95,pitch:0.42,vy:0,vp:0,auto:!reduce,drag:null};
canvas.style.touchAction='pan-y';
function clampP(p){return Math.min(1.25,Math.max(-0.35,p));}
on(canvas,'pointerdown',e=>{ orbit.auto=false; orbit.drag={x:e.clientX,y:e.clientY,moved:0,touch:e.pointerType!=='mouse'}; try{canvas.setPointerCapture(e.pointerId);}catch(err){} });
on(canvas,'pointermove',e=>{ const d=orbit.drag; if(!d)return; const dx=e.clientX-d.x, dy=d.touch?0:e.clientY-d.y; d.x=e.clientX; d.y=e.clientY; d.moved+=Math.abs(dx)+Math.abs(dy);
  orbit.vy=-dx*.006; orbit.vp=dy*.004; orbit.yaw+=orbit.vy; orbit.pitch=clampP(orbit.pitch+orbit.vp); });
const endDrag=()=>{ if(orbit.drag){ orbit.lastMoved=orbit.drag.moved; orbit.drag=null; } };
on(canvas,'pointerup',endDrag); on(canvas,'pointercancel',endDrag);
const controls={target:new THREE.Vector3()};

const engine = new THREE.Group(); scene.add(engine);

/* ---------- helpers ---------- */
/* two palettes: [color, metalness, roughness]. "edu" = clean study colours, "real" = factory-like finishes */
const PALETTE={
  edu:{iron:[0x646b72,.35,.62],alu:[0xbfc4c9,.45,.38],cover:[0x353a41,.4,.45],steel:[0x9aa1a8,.6,.3],
    piston:[0xd0d3d6,.4,.35],rod:[0x868d94,.55,.35],copper:[0xb27a4b,.55,.4],exh:[0x7a6656,.35,.7],
    dark:[0x1d2125,.2,.8],black:[0x2a2e33,.25,.55],ceramic:[0xf1efe9,.05,.35],chain:[0x5b6066,.6,.4],
    filter:[0x2f5f93,.3,.45],red:[0x8e2b25,.2,.5],brass:[0xb9974e,.6,.35],ring:[0x3a3f45,.6,.35],pan:[0x353a41,.4,.45],
    rubber:[0x2a2e33,.1,.7],yellow:[0xd9a521,.2,.5],fan:[0xd8d4c8,0,.55]},
  /* factory Zamyad Z24: slate-blue painted block, raw aluminium head/valve cover/intake, black sump, yellow oil filter */
  real:{iron:[0x1d4ea6,.2,.38],alu:[0xb7babb,.7,.45],cover:[0x101113,.35,.22],steel:[0x9ea3a7,.95,.26],
    piston:[0xb4b5b2,.8,.42],rod:[0x7a7f84,.9,.34],copper:[0xa36f3f,.85,.35],exh:[0x4b4440,.4,.85],
    dark:[0x0c0d0e,.2,.9],black:[0x151617,.25,.62],ceramic:[0xeee9dd,0,.28],chain:[0x55585b,.95,.32],
    filter:[0xe1a51c,.15,.42],red:[0x141414,.1,.7],brass:[0xa8823f,.9,.32],ring:[0x2b2d2f,.9,.3],pan:[0x18191b,.3,.55],
    rubber:[0x121314,0,.82],yellow:[0xe0b21e,.1,.45],fan:[0xeee8d8,0,.5]}
};
const M=k=>{const m=new THREE.MeshStandardMaterial();m.name=k;return m;};
const mat={};
Object.keys(PALETTE.edu).forEach(k=>mat[k]=M(k));

/* soft studio reflections for the realistic mode */
const pmrem=new THREE.PMREMGenerator(renderer);
const envTex=(function(){
  const es=new THREE.Scene();
  const room=new THREE.Mesh(new THREE.BoxGeometry(20,12,20),new THREE.MeshBasicMaterial({color:0x34373b,side:THREE.BackSide}));es.add(room);
  const lamp=(w,h,x,y,z,c,ry=0,rx=0)=>{const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide}));p.position.set(x,y,z);p.rotation.set(rx,ry,0);es.add(p);};
  lamp(12,4,0,5.9,0,0xffffff,0,Math.PI/2);
  lamp(6,5,9.9,1,0,0xffe7c8,Math.PI/2);
  lamp(6,4,-9.9,2,3,0xcfe0ff,Math.PI/2);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(20,20),new THREE.MeshBasicMaterial({color:0x2a2b2c}));floor.rotation.x=-Math.PI/2;floor.position.y=-5.9;es.add(floor);
  return pmrem.fromScene(es,.03).texture;
})();
/* sand-cast grain used as a bump map on cast iron / aluminium */
const grainTex=(function(){
  const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');const id=x.createImageData(256,256);
  for(let i=0;i<id.data.length;i+=4){const v=118+Math.random()*28;id.data[i]=id.data[i+1]=id.data[i+2]=v;id.data[i+3]=255;}
  x.putImageData(id,0,0); x.globalAlpha=.5; x.drawImage(c,1,0); x.drawImage(c,0,1);
  const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(5,5); return t;
})();
const BUMP={iron:.08,exh:.3,alu:.06,pan:.06};

/* shadows */
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
d1.position.set(7,14,9); d1.castShadow=true; d1.shadow.mapSize.set(2048,2048);
Object.assign(d1.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:1,far:45}); d1.shadow.bias=-.0004; d1.shadow.normalBias=.02;
const ground=new THREE.Mesh(new THREE.PlaneGeometry(60,60),new THREE.ShadowMaterial({opacity:.22}));
ground.rotation.x=-Math.PI/2; ground.position.y=-1; ground.receiveShadow=true; scene.add(ground);
function mesh(geo,m,x=0,y=0,z=0){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);return o;}
/* boxes with softly rounded edges (cast parts never have knife edges) */
function rboxGeo(w,h,d){
  const r=Math.min(.045,Math.min(w,h,d)*.22), x0=-w/2, y0=-h/2, s=new THREE.Shape();
  s.moveTo(x0+r,y0);s.lineTo(x0+w-r,y0);s.quadraticCurveTo(x0+w,y0,x0+w,y0+r);s.lineTo(x0+w,y0+h-r);
  s.quadraticCurveTo(x0+w,y0+h,x0+w-r,y0+h);s.lineTo(x0+r,y0+h);s.quadraticCurveTo(x0,y0+h,x0,y0+h-r);
  s.lineTo(x0,y0+r);s.quadraticCurveTo(x0,y0,x0+r,y0);
  const depth=Math.max(d-2*r,.001);
  const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelThickness:r,bevelSize:r,bevelOffset:-r,bevelSegments:2,curveSegments:3});
  g.translate(0,0,-depth/2); return g;
}
const box=(w,h,d,m,x,y,z)=>mesh(rboxGeo(w,h,d),m,x,y,z);
function tube(pts,r,m,closed=false,seg=48){
  const c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)),closed,'centripetal');
  return new THREE.Mesh(new THREE.TubeGeometry(c,seg,r,12,closed),m);
}
const bolt=(m,x,y,z)=>cylY(.045,.05,m,x,y,z,6);
function cylX(r,l,m,x,y,z,s=28){const g=new THREE.CylinderGeometry(r,r,l,s);g.rotateZ(Math.PI/2);return mesh(g,m,x,y,z);}
function cylY(r,l,m,x,y,z,s=28){return mesh(new THREE.CylinderGeometry(r,r,l,s),m,x,y,z);}
function cylZ(r,l,m,x,y,z,s=24){const g=new THREE.CylinderGeometry(r,r,l,s);g.rotateX(Math.PI/2);return mesh(g,m,x,y,z);}

const parts=[], byId={};
function addPart(id,stage,off,pos,build,opts={}){
  const g=new THREE.Group(); g.position.set(...pos); build(g);
  const mats=[];
  g.traverse(o=>{ if(o.isMesh){ o.material=o.material.clone(); o.userData.pid=id; o.castShadow=o.receiveShadow=true; mats.push(o.material);} });
  engine.add(g);
  const p={id,g,stage,off:new THREE.Vector3(...off),base:g.position.clone(),mats,shell:!!opts.shell,kids:opts.kids||null};
  parts.push(p); byId[id]=p; return p;
}

/* ---------- dimensions (1 unit = 100 mm) ---------- */
const CX=[-1.5,-0.5,0.5,1.5], PH=[0,Math.PI,Math.PI,0];
const R=0.48, L=1.55, CY=0.2, CAMY=3.62;

/* ---------- STAGE 0: block ---------- */
addPart('block',0,[0,0,0],[0,0,0],g=>{
  g.add(box(4.2,1.7,1.6,mat.iron,0,1.75,0));
  g.add(box(4.2,0.9,2.0,mat.iron,0,0.45,0));
  CX.forEach(x=>g.add(cylY(.445,.02,mat.dark,x,2.605,0)));
  [-2,-1,0,1,2].forEach(x=>{g.add(box(.09,1.5,.08,mat.iron,x,1.75,.83));g.add(box(.09,1.5,.08,mat.iron,x,1.75,-.83));});
  g.add(box(.5,.35,.3,mat.iron,-.2,1.15,1.05)); g.add(box(.5,.35,.3,mat.iron,-.2,1.15,-1.05));
  [-1.0,0,1.0].forEach(x=>{g.add(cylZ(.1,.06,mat.brass,x,1.35,-.83));g.add(cylZ(.1,.06,mat.brass,x,1.35,.83));});
  /* brass dipstick tube (exhaust side, rear) and brass coolant pipe, as in the photos */
  g.add(tube([[-1.9,.9,1.02],[-1.95,2.2,1.1],[-2.0,3.4,1.5],[-2.0,4.05,1.55]],.03,mat.brass,false,24));
  const hd=new THREE.Mesh(new THREE.TorusGeometry(.08,.022,8,20),mat.black); hd.position.set(-2.0,4.15,1.55); g.add(hd);
  g.add(tube([[-2.15,1.9,.95],[-2.1,2.42,.93],[-1.0,2.44,.93],[.4,2.4,.93]],.045,mat.brass,false,32));
  /* engine mounts */
  g.add(box(.3,.25,.35,mat.rubber,-.2,1.15,1.35)); g.add(box(.3,.25,.35,mat.rubber,-.2,1.15,-1.35));
},{shell:true});

/* ---------- STAGE 1: externals ---------- */
addPart('timingCover',1,[1.8,0,0],[0,0,0],g=>{
  g.add(box(.18,4.1,1.5,mat.alu,2.36,1.95,0));
  g.add(box(.08,.5,.9,mat.alu,2.48,3.45,0));
},{shell:true});
addPart('crankPulley',1,[3.0,0,0],[2.6,CY,0],g=>{
  g.add(cylX(.45,.12,mat.steel,0,0,0)); g.add(cylX(.38,.1,mat.black,.11,0,0)); g.add(cylX(.08,.06,mat.steel,.18,0,0));
});
addPart('waterPump',1,[3.2,0,0],[2.95,2.1,0],g=>{
  g.add(cylX(.32,.32,mat.alu,-.35,0,0)); g.add(cylX(.3,.06,mat.steel,-.15,0,0));
  /* viscous fan clutch (finned) + white 7-blade plastic fan, as on the Zamyad engine */
  g.add(cylX(.3,.16,mat.alu,0,0,0,32)); g.add(cylX(.2,.05,mat.steel,.1,0,0,24));
  for(let i=0;i<10;i++){const f=box(.12,.03,.02,mat.alu,-.02,0,0);const a=i/10*Math.PI*2;f.position.y=Math.cos(a)*.24;f.position.z=Math.sin(a)*.24;f.rotation.x=a;g.add(f);}
  g.add(cylX(.36,.03,mat.brass,.08,0,0,32));
  for(let i=0;i<7;i++){const a=i/7*Math.PI*2;const b=box(.035,.62,.34,mat.fan,.06,0,0);b.position.y=Math.cos(a)*.62;b.position.z=Math.sin(a)*.62;b.rotation.x=a;b.rotation.y=.4;g.add(b);}
});
/* MPI intake (Zamyad injector engine): runners rise into a tall aluminium plenum, throttle body on its rear end */
addPart('intake',1,[0,0,-2.8],[0,0,0],g=>{
  g.add(box(4.0,.42,.07,mat.alu,0,2.95,-.84));
  CX.forEach(x=>g.add(tube([[x,2.92,-.82],[x,2.9,-1.2],[x,3.05,-1.52],[x,3.48,-1.62]],.14,mat.alu,false,24)));
  g.add(box(3.7,.52,.6,mat.alu,-.1,3.72,-1.62));
  g.add(box(3.5,.06,.5,mat.alu,-.1,4.0,-1.62));
  [-1.0,0,1.0].forEach(x=>g.add(bolt(mat.steel,x,3.2,-.86)));
});
addPart('throttleBody',1,[-1.2,0,-2.8],[-2.2,3.72,-1.62],g=>{
  g.add(cylX(.3,.32,mat.alu,0,0,0,32)); g.add(cylX(.24,.34,mat.dark,-.01,0,0,32));
  g.add(cylX(.36,.05,mat.alu,.17,0,0,32));
  g.add(cylZ(.11,.12,mat.alu,0,.05,.34)); g.add(box(.18,.16,.12,mat.black,-.05,-.3,.2));
  g.add(cylY(.06,.18,mat.brass,.05,.38,0));
});
addPart('fuelRail',1,[0,.9,-1.8],[0,0,0],g=>{
  g.add(cylX(.07,3.5,mat.alu,-.05,3.25,-1.12,16));
  g.add(cylZ(.035,.35,mat.brass,1.55,3.25,-1.3,10));
  CX.forEach(x=>{g.add(cylY(.065,.22,mat.black,x+.08,3.08,-1.12,14));g.add(cylY(.04,.1,mat.steel,x+.08,2.93,-1.12,10));});
});
addPart('exhaust',1,[0,0,2.6],[0,0,0],g=>{
  g.add(box(4.0,.42,.07,mat.exh,0,2.95,.84));
  CX.forEach(x=>g.add(tube([[x,2.95,.82],[x,2.95,1.12],[x*.8,2.68,1.4],[x*.35,2.2,1.47],[.3,1.95,1.47]],.13,mat.exh,false,32)));
  g.add(cylY(.2,.9,mat.exh,.3,1.5,1.47)); g.add(cylY(.3,.07,mat.exh,.3,1.06,1.47));
  /* pressed-aluminium heat shield over the manifold */
  const hs=box(3.5,.75,.05,mat.alu,0,2.62,1.72); hs.rotation.x=-.18; g.add(hs);
  const ht=box(3.5,.05,.55,mat.alu,0,3.02,1.48); g.add(ht);
  [-1.2,0,1.2].forEach(x=>g.add(cylZ(.04,.06,mat.steel,x,2.75,1.76,6)));
  [-1.0,0,1.0].forEach(x=>g.add(bolt(mat.steel,x,3.2,.86)));
});
addPart('alternator',1,[.6,-.3,2.4],[2.25,1.45,1.25],g=>{
  g.add(cylX(.45,.6,mat.alu,0,0,0,32)); g.add(cylX(.46,.04,mat.alu,-.15,0,0,32)); g.add(cylX(.46,.04,mat.alu,.15,0,0,32));
  g.add(cylX(.18,.08,mat.steel,.45,0,0)); g.add(cylX(.08,.12,mat.steel,.36,0,0)); g.add(cylX(.4,.06,mat.black,-.32,0,0));
  g.add(box(.2,.3,.2,mat.alu,0,-.45,-.2));
});
/* accessory belt: crank pulley → water pump → alternator, all in the plane x≈2.72 */
addPart('belt',1,[2.4,0,0],[0,0,0],g=>{
  const X=2.72, P=[[-.27,0],[-.05,-.4],[.35,-.46],[1.9,-.32],[2.2,-.28],[2.42,0],[2.3,.24],[1.66,1.28],[1.5,1.45],[1.32,1.42],[1.25,1.25],[.5,.44],[.2,.47],[-.12,.36]];
  g.add(tube(P.map(([y,z])=>[X,y,z]),.035,mat.rubber,true,120));
});
addPart('hoses',1,[2.6,.2,0],[0,0,0],g=>{
  g.add(box(.3,.25,.3,mat.alu,2.2,3.3,.4));
  g.add(tube([[2.3,3.3,.4],[2.8,3.45,.45],[3.4,3.35,.5],[3.8,3.2,.5]],.1,mat.rubber,false,32));
  /* lower hose leaves the pump sideways, behind the belt, and stays outside the fan's sweep */
  g.add(cylZ(.1,.3,mat.alu,2.5,1.75,-.4));
  g.add(tube([[2.5,1.75,-.5],[2.52,1.6,-.95],[2.7,1.4,-1.2],[3.3,1.3,-1.25],[3.8,1.3,-1.25]],.1,mat.rubber,false,32));
});
addPart('starter',1,[-.6,0,-2.2],[-1.75,.35,-1.25],g=>{
  g.add(cylX(.28,.9,mat.black,0,0,0)); g.add(cylX(.14,.6,mat.steel,.05,.36,0)); g.add(cylX(.12,.2,mat.steel,.55,0,0));
});
addPart('coil',1,[.8,1.4,-1.4],[1.95,4.32,-.95],g=>{
  g.add(box(.62,.32,.42,mat.black,0,0,0)); g.add(box(.7,.05,.5,mat.steel,0,-.18,0));
  for(let i=0;i<4;i++)g.add(cylY(.045,.1,mat.black,-.22+i*.15,-.2,.12,10));
  g.add(box(.16,.12,.14,mat.black,.25,.18,-.08));
});
addPart('oilFilter',1,[0,-.4,-1.6],[.5,1.0,-1.3],g=>{
  g.add(cylZ(.3,.55,mat.filter,0,0,0)); g.add(cylZ(.31,.05,mat.steel,0,0,.25));
});
function plugs(side){return g=>{CX.forEach(x=>{const z=side*.95;
  const c=cylZ(.06,.32,mat.ceramic,x+.12,3.25,z); const h=cylZ(.09,.1,mat.steel,x+.12,3.25,z-side*.18); const t=cylZ(.075,.2,mat.rubber,x+.12,3.25,z+side*.24);
  g.add(c,h,t);});};}
/* HT leads: coil → plugs (exhaust-side leads run over the valve cover) */
addPart('wires',1,[0,2.6,-.4],[0,0,0],g=>{
  CX.forEach((x,i)=>{
    const c=[1.73+i*.15,4.12,-.83], px=x+.12;
    g.add(tube([c,[c[0],4.05,-.95],[(c[0]+px)/2,4.14,-1.08-i*.02],[px,3.65,-1.2],[px,3.25,-1.31]],.026,mat.red,false,40));
    g.add(tube([c,[c[0]-.1,4.3,-.6],[(c[0]+px)/2,4.3,-.3],[px,4.18,.45+i*.02],[px,3.65,1.3],[px,3.25,1.31]],.026,mat.red,false,48));
  });
});
addPart('plugsIn',1,[0,0,-1.3],[0,0,0],plugs(-1));
addPart('plugsEx',1,[0,0,1.3],[0,0,0],plugs(1));

/* ---------- STAGE 2: top end ---------- */
addPart('valveCover',2,[0,5.6,0],[0,0,0],g=>{
  g.add(box(4.25,.07,1.6,mat.cover,0,3.43,0));
  g.add(box(4.05,.52,1.4,mat.cover,0,3.72,0));
  g.add(box(3.7,.08,1.0,mat.cover,0,4.01,0));
  [-1.2,-.4,.4,1.2].forEach(x=>g.add(box(.06,.05,1.0,mat.cover,x,4.07,0)));
  for(let x=-1.8;x<=1.81;x+=.9){g.add(bolt(mat.steel,x,3.49,.74));g.add(bolt(mat.steel,x,3.49,-.74));}
  g.add(cylY(.17,.12,mat.black,-1.0,4.1,.32)); g.add(cylY(.12,.06,mat.black,-1.0,4.18,.32,8));
},{shell:true});
addPart('camshaft',2,[0,4.9,0],[0,CAMY,0],g=>{
  g.add(cylX(.09,4.3,mat.steel,0,0,0));
  [-2,-1,0,1,2].forEach(x=>g.add(cylX(.14,.12,mat.steel,x,0,0)));
  CX.forEach((x,i)=>{[-.2,.2].forEach((dx,j)=>{const a=PH[i]/2+(j?1.6:0)+i*.7;g.add(cylX(.15,.11,mat.steel,x+dx,Math.cos(a)*.05,Math.sin(a)*.05));});});
  g.add(cylX(.42,.07,mat.chain,2.2,0,0));
});
addPart('rockers',2,[0,4.4,0],[0,0,0],g=>{
  CX.forEach(x=>[-.2,.2].forEach((dx,j)=>{g.add(box(.1,.09,.46,mat.steel,x+dx,3.5,j?.18:-.18));}));
  g.add(cylX(.05,4.1,mat.steel,0,3.47,.33)); g.add(cylX(.05,4.1,mat.steel,0,3.47,-.33));
});
addPart('valves',2,[0,3.9,0],[0,0,0],g=>{
  CX.forEach(x=>[-.2,.2].forEach((dx,j)=>{const z=j?.25:-.25;
    g.add(cylY(.035,.8,mat.steel,x+dx,3.08,z,10)); g.add(cylY(.17,.04,mat.steel,x+dx,2.69,z)); g.add(cylY(.11,.25,mat.chain,x+dx,3.3,z,14));}));
});
addPart('head',2,[0,2.9,0],[0,0,0],g=>{
  g.add(box(4.2,.75,1.6,mat.alu,0,3.015,0));
  CX.forEach(x=>{g.add(box(.42,.36,.1,mat.alu,x,2.95,-.84));g.add(box(.42,.36,.1,mat.alu,x,2.95,.84));});
  [-2,-1,0,1,2].forEach(x=>g.add(box(.2,.2,.42,mat.alu,x,3.48,0)));
},{shell:true});
addPart('gasket',2,[0,2.3,0],[0,0,0],g=>{g.add(box(4.2,.04,1.6,mat.copper,0,2.62,0));});
addPart('timingChain',2,[1.0,0,0],[0,0,0],g=>{
  g.add(cylX(.22,.06,mat.chain,2.2,CY,0));
  g.add(box(.05,CAMY-CY,.05,mat.chain,2.2,(CAMY+CY)/2,.34)); g.add(box(.05,CAMY-CY,.05,mat.chain,2.2,(CAMY+CY)/2,-.34));
  g.add(box(.06,1.2,.08,mat.black,2.18,1.9,.46));
});

/* ---------- STAGE 3: bottom end ---------- */
addPart('crank',3,[0,-1.6,0],[0,CY,0],g=>{
  [-2,-1,0,1,2].forEach(x=>g.add(cylX(.2,.24,mat.steel,x,0,0)));
  g.add(cylX(.14,.4,mat.steel,2.25,0,0)); g.add(cylX(.35,.1,mat.steel,-2.15,0,0));
  CX.forEach((x,i)=>{const s=Math.cos(PH[i]);
    g.add(cylX(.18,.22,mat.steel,x,R*s,0));
    [-.17,.17].forEach(dx=>{g.add(box(.1,.98,.55,mat.steel,x+dx,s*.17,0));g.add(box(.1,.32,.85,mat.steel,x+dx,-s*.4,0));});
  });
});
const pistonKids=[];
addPart('pistons',3,[0,2.0,0],[0,0,0],g=>{
  CX.forEach(x=>{const p=new THREE.Group();p.position.x=x;
    p.add(cylY(.44,.55,mat.piston,0,.025,0)); [.24,.18,.12].forEach(y=>p.add(cylY(.447,.025,mat.ring,0,y,0)));
    p.add(cylX(.1,.72,mat.steel,0,0,0)); g.add(p); pistonKids.push(p);});
});
const rodKids=[];
addPart('rods',3,[0,1.0,0],[0,0,0],g=>{
  CX.forEach(()=>{const r=new THREE.Group();
    const beam=new THREE.BoxGeometry(.12,L,.2); beam.translate(0,L/2,0); r.add(new THREE.Mesh(beam,mat.rod));
    r.add(cylX(.25,.2,mat.rod,0,0,0)); r.add(cylX(.14,.18,mat.rod,0,L,0)); g.add(r); rodKids.push(r);});
});
addPart('flywheel',3,[-2.2,0,0],[-2.25,CY,0],g=>{
  g.add(cylX(1.15,.14,mat.steel,0,0,0,48));
  const t=new THREE.Mesh(new THREE.TorusGeometry(1.15,.05,8,64),mat.chain); t.rotation.y=Math.PI/2; g.add(t);
  g.add(cylX(.3,.18,mat.steel,.1,0,0));
});
addPart('oilPan',3,[0,-3.0,0],[0,0,0],g=>{
  g.add(box(4.2,.06,2.05,mat.pan,0,-.03,0));
  g.add(box(4.05,.42,1.88,mat.pan,0,-.24,0)); g.add(box(2.2,.5,1.5,mat.pan,-.6,-.65,0));
  for(let x=-1.8;x<=1.81;x+=.6){g.add(bolt(mat.steel,x,-.08,.98));g.add(bolt(mat.steel,x,-.08,-.98));}
  g.add(cylY(.07,.06,mat.steel,-.6,-.92,0));
},{shell:true});

/* ---------- part info (Persian) ---------- */
const INFO={
 block:{fa:'بلوک سیلندر',en:'Cylinder Block',d:'بدنه اصلی موتور که سیلندرها، مسیر آب و روغن و یاتاقان‌های اصلی میل‌لنگ در آن قرار دارند. لوله برنجی آب و لوله گیج روغن روی آن نصب‌اند.',s:[['چیدمان','۴ سیلندر خطی'],['قطر سیلندر','۸۹ میلی‌متر'],['متعلقات','پایه‌های موتور، پلاک مشخصات موتور']]},
 timingCover:{fa:'کاور تایمینگ',en:'Timing Cover / Timing Case',d:'زنجیر و چرخ‌دنده‌های تایم را می‌پوشاند و واترپمپ روی آن بسته می‌شود.',s:[['واشر','واشر کاور تایمینگ']]},
 crankPulley:{fa:'پولی میل‌لنگ',en:'Crankshaft Pulley',d:'تسمه دینام و واترپمپ را می‌چرخاند. کاسه‌نمد جلو میل‌لنگ پشت آن است.',s:[['محل','جلوی میل‌لنگ']]},
 waterPump:{fa:'واترپمپ و پروانه خنک‌کننده',en:'Water Pump & Cooling Fan',d:'واترپمپ آب را در موتور و رادیاتور به گردش درمی‌آورد. پروانه سفید هفت‌پره با کلاچ فن روی آن سوار است.',s:[['متعلقات','پولی واترپمپ، کلاچ فن، واشر واترپمپ']]},
 intake:{fa:'منیفولد هوا',en:'Intake Manifold',d:'هوای عبوری از دریچه گاز را در محفظه بالایی جمع کرده و به چهار سیلندر تقسیم می‌کند.',s:[['جنس','آلومینیوم'],['واشر','واشر منیفولد هوا']]},
 throttleBody:{fa:'دریچه گاز',en:'Throttle Body',d:'مقدار هوای ورودی به موتور را با پدال گاز کنترل می‌کند. سنسور موقعیت دریچه گاز (TPS) روی آن است.',s:[['سنسور','TPS']]},
 fuelRail:{fa:'ریل سوخت و انژکتورها',en:'Fuel Rail & Fuel Injectors',d:'ریل، بنزین تحت فشار را به چهار انژکتور می‌رساند و هر انژکتور سوخت را جلوی سوپاپ هوای همان سیلندر پاشش می‌کند.',s:[['تعداد انژکتور','۴ عدد'],['سیستم','انژکتوری چندنقطه‌ای (MPI)'],['متعلقات','رگلاتور فشار سوخت']]},
 exhaust:{fa:'منیفولد دود',en:'Exhaust Manifold',d:'گازهای خروجی چهار سیلندر را جمع کرده و به لوله اگزوز جلو می‌فرستد. یک حرارت‌گیر آلومینیومی روی آن است.',s:[['جنس','چدن'],['واشر','واشر منیفولد دود']]},
 alternator:{fa:'دینام',en:'Alternator / Generator',d:'برق خودرو را تأمین و باتری را شارژ می‌کند.',s:[['محرک','تسمه دینام']]},
 starter:{fa:'استارت',en:'Starter Motor',d:'هنگام روشن کردن، دنده استارت روی فلایویل را می‌چرخاند.',s:[['درگیری با','دنده استارت روی فلایویل']]},
 coil:{fa:'کویل جرقه',en:'Ignition Coil',d:'ولتاژ باتری را به ولتاژ بالا برای جرقه شمع‌ها تبدیل می‌کند. در نسخه انژکتوری جای دلکو را گرفته است.',s:[['کنترل','ECU موتور']]},
 wires:{fa:'وایر شمع',en:'Spark Plug Wire / High-Tension Lead',d:'جریان فشار قوی را از کویل به شمع‌ها می‌رسانند. وایرهای سمت دود از روی درپوش سوپاپ رد می‌شوند.',s:[['نوع','وایر فشار قوی']]},
 belt:{fa:'تسمه دینام',en:'Drive Belt / V-Belt',d:'نیروی پولی میل‌لنگ را به واترپمپ، پروانه و دینام منتقل می‌کند.',s:[['متعلقات','سفت‌کن تسمه جانبی']]},
 hoses:{fa:'شلنگ آب بالا و پایین',en:'Upper & Lower Radiator Hose',d:'شلنگ آب بالا آب داغ را از محفظه ترموستات به رادیاتور می‌برد و شلنگ آب پایین آب خنک را به واترپمپ برمی‌گرداند.',s:[['متعلقات','ترموستات، محفظه ترموستات']]},
 oilFilter:{fa:'فیلتر روغن',en:'Oil Filter',d:'ذرات معلق روغن موتور را پیش از رسیدن به یاتاقان‌ها جدا می‌کند.',s:[['پایه','پایه فیلتر روغن']]},
 plugsIn:{fa:'شمع موتور (سمت هوا)',en:'Spark Plugs – intake side',d:'شمع‌ها مخلوط سوخت و هوا را در محفظه احتراق آتش می‌زنند. این چهار شمع سمت منیفولد هوا هستند.',s:[['دو شمع در هر سیلندر','نیاز به تأیید']],flag:true},
 plugsEx:{fa:'شمع موتور (سمت دود)',en:'Spark Plugs – exhaust side',d:'شمع‌های سمت منیفولد دود.',s:[['دو شمع در هر سیلندر','نیاز به تأیید']],flag:true},
 valveCover:{fa:'درپوش سوپاپ',en:'Valve Cover / Rocker Cover',d:'روی سرسیلندر را می‌پوشاند و جلوی نشت روغن از میل‌سوپاپ و راکرها را می‌گیرد. درِ روغن و لوله بخار روغن روی آن است.',s:[['واشر','واشر درپوش سوپاپ']]},
 camshaft:{fa:'میل‌سوپاپ / میل‌بادامک',en:'Camshaft',d:'بادامک‌های آن از طریق اهرم‌های سوپاپ، سوپاپ‌ها را باز می‌کنند. با زنجیر از میل‌لنگ و با نصف دور آن می‌چرخد.',s:[['تعداد','یک عدد، رو (SOHC)'],['متعلقات','چرخ‌دنده میل‌سوپاپ']]},
 rockers:{fa:'اهرم سوپاپ / راکر آرم',en:'Rocker Arm & Rocker Shaft',d:'حرکت بادامک را به ساق سوپاپ منتقل می‌کنند و روی شفت راکر سوار هستند.',s:[['تعداد','۸ عدد']]},
 valves:{fa:'سوپاپ‌ها و فنر سوپاپ',en:'Intake & Exhaust Valves, Valve Springs',d:'سوپاپ هوا و سوپاپ دود ورود هوا و خروج دود را کنترل می‌کنند. فنر سوپاپ آن را پس از عبور بادامک می‌بندد.',s:[['تعداد','۸ (۴ هوا، ۴ دود)'],['متعلقات','بشقابک، خار، گاید و سیت سوپاپ']]},
 head:{fa:'سرسیلندر',en:'Cylinder Head',d:'محفظه احتراق، مجرای سوپاپ‌ها و محل نصب شمع‌ها. هوا از یک طرف وارد و دود از طرف دیگر خارج می‌شود.',s:[['جنس','آلومینیوم'],['متعلقات','پیچ‌های سرسیلندر']]},
 gasket:{fa:'واشر سرسیلندر',en:'Cylinder Head Gasket',d:'بین بلوک و سرسیلندر قرار می‌گیرد و فشار احتراق، آب و روغن را آب‌بندی می‌کند.',s:[['محل','روی بلوک سیلندر']]},
 timingChain:{fa:'زنجیر تایم',en:'Timing Chain',d:'میل‌سوپاپ را هم‌زمان با میل‌لنگ می‌چرخاند. سفت‌کن، کشش زنجیر را ثابت نگه می‌دارد.',s:[['نسبت','۲ به ۱'],['متعلقات','چرخ‌دنده میل‌لنگ تایمینگ']]},
 crank:{fa:'میل‌لنگ',en:'Crankshaft',d:'حرکت رفت‌وبرگشتی پیستون‌ها را به حرکت دورانی تبدیل می‌کند.',s:[['کورس','۹۶ میلی‌متر'],['متعلقات','یاتاقان‌های اصلی، واشر تراست، کاسه‌نمد جلو و عقب']]},
 pistons:{fa:'پیستون',en:'Piston',d:'فشار احتراق را دریافت کرده و از طریق شاتون به میل‌لنگ منتقل می‌کند. رینگ پیستون کمپرس و رینگ روغن روی آن است.',s:[['تعداد','۴ عدد'],['قطر','۸۹ میلی‌متر'],['متعلقات','پین پیستون، خار پین پیستون']]},
 rods:{fa:'شاتون',en:'Connecting Rod',d:'پیستون را به میل‌لنگ وصل می‌کند. سر کوچک بوش شاتون دارد و سر بزرگ یاتاقان شاتون.',s:[['تعداد','۴ عدد'],['متعلقات','پیچ و مهره شاتون']]},
 flywheel:{fa:'فلایویل',en:'Flywheel',d:'دور موتور را یکنواخت می‌کند و صفحه کلاچ روی آن قرار می‌گیرد. دنده استارت دور آن است.',s:[['متعلقات','دنده استارت روی فلایویل']]},
 oilPan:{fa:'کارتر روغن',en:'Oil Pan / Oil Sump',d:'مخزن روغن موتور در پایین بلوک. درپوش تخلیه روغن در کف آن است.',s:[['واشر','واشر کارتر روغن'],['متعلقات','پیچ‌های کارتر روغن']]}
};


/* ---------- hover tip on the model, details as text under it ---------- */
const tip=q('.z24-tip'), card=q('.z24-part');
let hovered=null, pinned=null, xray=false;
const HL=new THREE.Color(0x7a4300), NONE=new THREE.Color(0x000000);
function setHighlight(id,v){const p=byId[id];if(!p)return;p.mats.forEach(m=>{m.emissive.copy(v?HL:NONE);});}
function showInfo(id){
  if(!card) return;
  const d=INFO[id];
  card.classList.toggle('on',!!d);
  if(!d) return;
  card.querySelector('.z24-pn').textContent=fa()?d.fa:d.en;
  card.querySelector('.z24-pe').textContent=fa()?d.en:d.fa;
  const desc=card.querySelector('.z24-pd'), dl=card.querySelector('.z24-ps');
  desc.textContent=fa()?d.d:''; desc.hidden=!fa();
  dl.innerHTML=''; dl.hidden=!fa();
  if(fa()) d.s.forEach(([k,v])=>{ if(/تأیید/.test(v)) return; const dt=document.createElement('dt');dt.textContent=k;const dd=document.createElement('dd');dd.textContent=v;dl.append(dt,dd);});
}
const ray=new THREE.Raycaster(), ndc=new THREE.Vector2();
function pick(cx,cy){
  const r=canvas.getBoundingClientRect(); ndc.set(((cx-r.left)/r.width)*2-1, -((cy-r.top)/r.height)*2+1);
  ray.setFromCamera(ndc,camera);
  const hits=ray.intersectObjects(engine.children,true);
  for(const h of hits){const id=h.object.userData.pid; if(!id)continue; if(xray&&byId[id].shell)continue; return id;}
  return null;
}
function setHover(id){
  if(id===hovered)return;
  if(hovered&&hovered!==pinned)setHighlight(hovered,false);
  hovered=id; if(id)setHighlight(id,true);
  showInfo(id||pinned);
}
let pointer=null, dragging=false;
on(canvas,'pointermove',e=>{ if(e.pointerType!=='mouse')return; pointer={x:e.clientX,y:e.clientY}; dragging=e.buttons>0; });
on(canvas,'pointerleave',()=>{pointer=null;setHover(null);tip.hidden=true;});
on(canvas,'click',e=>{
  if(orbit.lastMoved>6){orbit.lastMoved=0;return;}
  const id=pick(e.clientX,e.clientY);
  if(pinned&&pinned!==id)setHighlight(pinned,false);
  pinned=id; if(id){setHighlight(id,true);} showInfo(id);
});
/* language switch: re-render the texts the script wrote */
const langObs=new MutationObserver(()=>{ showInfo(hovered||pinned); setZoom(zoom); });
langObs.observe(H,{attributes:true,attributeFilter:['lang']});
off.push(()=>langObs.disconnect());

/* ---------- toggles ---------- */
let running=false;
const btnRun=q('[data-z="run"]'), btnX=q('[data-z="xray"]');
on(btnRun,'click',()=>{running=!running;btnRun.setAttribute('aria-pressed',running);});
on(btnX,'click',()=>{xray=!xray;btnX.setAttribute('aria-pressed',xray);
  parts.forEach(p=>{if(!p.shell)return;p.mats.forEach(m=>{m.transparent=xray;m.opacity=xray?.16:1;m.depthWrite=!xray;m.needsUpdate=true;});});});

/* ---------- colour mode ---------- */
const modeBtns=qa('[data-z-mode]');
function applyPalette(mode){
  const pal=PALETTE[mode];
  parts.forEach(p=>p.mats.forEach(m=>{const v=pal[m.name];if(!v)return;m.color.setHex(v[0]);m.metalness=v[1];m.roughness=v[2];
    m.envMapIntensity=mode==='real'?.55:0;
    const b=mode==='real'?BUMP[m.name]:0; m.bumpMap=b?grainTex:null; m.bumpScale=b||1; m.needsUpdate=true;}));
  scene.environment=mode==='real'?envTex:null;
  hemi.intensity=mode==='real'?.3:.95; d1.intensity=mode==='real'?1.05:1.25; d2.intensity=mode==='real'?.35:.55;
  renderer.toneMappingExposure=mode==='real'?.72:.88;
  modeBtns.forEach(b=>b.setAttribute('aria-pressed',b.dataset.zMode===mode));
  try{localStorage.setItem('z24-color',mode);}catch(e){}
}
modeBtns.forEach(b=>on(b,'click',()=>applyPalette(b.dataset.zMode)));
let startMode='real'; try{const s=localStorage.getItem('z24-color'); if(s==='edu'||s==='real')startMode=s;}catch(e){}
applyPalette(startMode);

/* ---------- take apart: stage buttons and the slider under the model ---------- */
const railBtns=qa('[data-z-t]'), slider=q('[data-z="explode"]'), prog=q('.z24-progress');
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const range=(t,a,b)=>ease(clamp((t-a)/(b-a)));
let goal=0, sliding=false;
railBtns.forEach(b=>on(b,'click',()=>{goal=+b.dataset.zT;}));
if(slider){
  on(slider,'input',()=>{goal=+slider.value/100;sliding=true;});
  on(slider,'change',()=>{sliding=false;});
}
let curStep=-1;
function setStep(i){if(i===curStep)return;curStep=i;railBtns.forEach((b,j)=>b.setAttribute('aria-current',j===i));}

/* ---------- resize ---------- */
let fit=1;
function resize(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();fit=Math.max(1,1.35/camera.aspect)*(w<760?1.08:1);}
const ro=new ResizeObserver(resize); ro.observe(stage); off.push(()=>ro.disconnect());
resize();

/* ---------- kinematics ---------- */
function pose(th){
  CX.forEach((x,i)=>{const a=th+PH[i];const s=R*Math.sin(a),c=R*Math.cos(a);
    const pin=CY+c+Math.sqrt(L*L-s*s);
    pistonKids[i].position.y=pin;
    const r=rodKids[i]; r.position.set(x,CY+c,s); r.rotation.x=Math.atan2(-s,pin-(CY+c));});
  byId.crank.g.rotation.x=th; byId.crankPulley.g.rotation.x=th; byId.flywheel.g.rotation.x=th;
  byId.camshaft.g.rotation.x=th/2; byId.waterPump.g.rotation.x=th*1.3;
}

/* ---------- framing: fit camera to the bounding sphere of the (exploded) engine ---------- */
pose(0);
parts.forEach(p=>{ p.g.updateMatrixWorld(true); p.box=new THREE.Box3().setFromObject(p.g); p.box.min.sub(p.g.position); p.box.max.sub(p.g.position); });
const fitBox=new THREE.Box3(), tmpBox=new THREE.Box3(), fitSph=new THREE.Sphere();
function fitGoal(){
  fitBox.makeEmpty();
  parts.forEach(p=>{tmpBox.copy(p.box); tmpBox.min.add(p.g.position); tmpBox.max.add(p.g.position); fitBox.union(tmpBox);});
  fitBox.getBoundingSphere(fitSph);
  const vh=THREE.MathUtils.degToRad(camera.fov)/2, hh=Math.atan(Math.tan(vh)*camera.aspect);
  return {c:fitSph.center, d:fitSph.radius/Math.sin(Math.min(vh,hh))*.98};
}
/* manual zoom: 100 = whole engine fits */
const zoomEl=q('[data-z="zoom"]'), zoomVal=q('.z24-zval');
let zoom=100;
function setZoom(v){zoom=Math.min(+zoomEl.max,Math.max(+zoomEl.min,Math.round(v)));zoomEl.value=zoom;zoomVal.textContent=zoom.toLocaleString(fa()?'fa-IR':'en-US')+(fa()?'٪':'%');}
on(zoomEl,'input',()=>setZoom(+zoomEl.value));
on(q('[data-z="in"]'),'click',()=>setZoom(zoom+15));
on(q('[data-z="out"]'),'click',()=>setZoom(zoom-15));
on(q('[data-z="fit"]'),'click',()=>setZoom(100));
setZoom(100);

/* ---------- loop: paused while off screen, stops for good once root leaves the page ---------- */
let visible=true;
const io=new IntersectionObserver(es=>{ visible=es[es.length-1].isIntersecting; if(visible&&!raf){last=performance.now();raf=requestAnimationFrame(frame);} });
io.observe(root); off.push(()=>io.disconnect());

let et=0, theta=0, last=performance.now(), raf=0, dead=false;
const tgt=new THREE.Vector3(), dir=new THREE.Vector3();
let camDist=0;
function frame(now){
  raf=0;
  if(!root.isConnected){destroy();return;}
  if(!visible)return;
  const dt=Math.min(.05,(now-last)/1000); last=now;
  et+= reduce? (goal-et) : (goal-et)*Math.min(1,dt*(sliding?14:4));
  const e=[0,range(et,.1,.32),range(et,.34,.58),range(et,.6,.84)];
  parts.forEach(p=>{p.g.position.copy(p.base).addScaledVector(p.off,e[p.stage]);});
  ground.position.y=-1.0-3.2*e[3];
  if(running) theta+=dt*5;
  pose(theta);

  setStep(et<.1?0:et<.34?1:et<.6?2:et<.86?3:4);
  if(prog) prog.style.width=(et*100)+'%';
  if(slider&&!sliding) slider.value=Math.round(et*100);

  const g=fitGoal(), goalDist=g.d*100/zoom, sm=reduce||!camDist?1:Math.min(1,dt*6);
  tgt.lerp(g.c,sm); camDist+=(goalDist-camDist)*sm;
  if(orbit.auto) orbit.yaw+=dt*.12;
  else if(!orbit.drag){ orbit.yaw+=orbit.vy; orbit.pitch=clampP(orbit.pitch+orbit.vp); orbit.vy*=.9; orbit.vp*=.9; }
  dir.set(Math.cos(orbit.pitch)*Math.cos(orbit.yaw), Math.sin(orbit.pitch), Math.cos(orbit.pitch)*Math.sin(orbit.yaw));
  controls.target.copy(tgt);
  camera.position.copy(tgt).addScaledVector(dir,camDist);
  camera.lookAt(tgt);

  if(pointer&&!dragging){const id=pick(pointer.x,pointer.y);setHover(id);
    if(id){tip.hidden=false;tip.textContent=fa()?INFO[id].fa:INFO[id].en;const r=stage.getBoundingClientRect();tip.style.left=(pointer.x-r.left)+'px';tip.style.top=(pointer.y-r.top)+'px';}
    else tip.hidden=true;}
  else if(dragging){tip.hidden=true;}
  renderer.render(scene,camera);
  raf=requestAnimationFrame(frame);
}
raf=requestAnimationFrame(frame);

function destroy(){
  if(dead)return; dead=true;
  if(raf)cancelAnimationFrame(raf);
  off.forEach(f=>f());
  scene.traverse(o=>{ if(o.geometry)o.geometry.dispose(); if(o.material)[].concat(o.material).forEach(m=>m.dispose()); });
  envTex.dispose(); grainTex.dispose(); pmrem.dispose();
  renderer.dispose(); renderer.forceContextLoss();
}
return destroy;
}

window.NXZ24 = { mount: mount };
})();
