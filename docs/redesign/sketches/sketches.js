import * as THREE from 'three';import {RoundedBoxGeometry as RB} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
const R=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});R.setSize(1280,800);R.setPixelRatio(1);R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.toneMapping=THREE.NoToneMapping;document.body.append(R.domElement);
const ENV=new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture;
const M=(c,e=0)=>new THREE.MeshPhysicalMaterial({color:c,roughness:.45,clearcoat:.55,clearcoatRoughness:.25,envMap:ENV,envMapIntensity:.28,emissive:c,emissiveIntensity:e});
let S;const add=(g,c,p,r=[0,0,0],par=S,e=0)=>{const m=new THREE.Mesh(g,typeof c=='object'?c:M(c,e));m.position.set(...p);m.rotation.set(...r);m.castShadow=m.receiveShadow=true;par.add(m);return m};
const box=(w,h,d,c,p,r,par,e)=>add(new RB(w,h,d,4,Math.min(w,h,d)*.22),c,p,r,par,e);
const cyl=(a,b,h,c,p,r,par,e)=>add(new THREE.CylinderGeometry(a,b,h,40),c,p,r,par,e);
const sph=(r,c,p,s=[1,1,1],par=S,e)=>{const m=add(new THREE.SphereGeometry(r,40,28),c,p,[0,0,0],par,e);m.scale.set(...s);return m};
const limb=(a,b,r,c,par)=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A);const m=add(new THREE.CapsuleGeometry(r,d.length(),8,20),c,A.clone().add(B).multiplyScalar(.5).toArray(),[0,0,0],par);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return m};
const grp=(p,r=0,s=1)=>{const g=new THREE.Group();g.position.set(...p);g.rotation.y=r;g.scale.setScalar(s);S.add(g);return g};
// seated figure: origin at seat, floor is `drop` below
function you(p,r,drop=.75,s=1){const g=grp(p,r,s),H='#f6e7cf',K='#f7cfa8',P='#6d5a86';
 const b=sph(.5,H,[0,.55,0],[1,1.25,.85],g);b.rotation.x=-.08;sph(.3,H,[0,1.08,-.12],[1.25,.6,1.1],g);
 sph(.56,K,[0,1.62,.04],[1,.95,.95],g);
 add(new THREE.SphereGeometry(.585,40,28,0,Math.PI*2,0,1.2),'#33211d',[0,1.66,-.02],[-.3,0,0],g);
 add(new THREE.TorusGeometry(.62,.06,14,40,Math.PI),'#ff5d3a',[0,1.66,0],[0,0,0],g);for(const x of[-.6,.6])cyl(.21,.21,.17,'#ff5d3a',[x,1.6,0],[0,0,Math.PI/2],g);
 for(const x of[-1,1]){limb([x*.44,.9,0],[x*.6,.42,.28],.15,H,g);limb([x*.6,.42,.28],[x*.34,.28,.66],.14,H,g);sph(.15,K,[x*.28,.27,.76],[1,1,1],g);
  limb([x*.24,.12,.1],[x*.32,.14,.85],.2,P,g);limb([x*.32,.1,.88],[x*.34,-drop+.3,1.0],.17,P,g);box(.34,.26,.62,'#fff4e2',[x*.34,-drop+.13,1.14],[0,0,0],g);box(.36,.09,.64,'#ff8f4a',[x*.34,-drop+.045,1.14],[0,0,0],g)}
 return g}
function pal(p,r,s=1){const g=grp(p,r,s),c='#39b7a5';sph(.36,c,[0,.42,0],[1,1.12,.95],g);for(const x of[-1,1]){sph(.11,c,[x*.16,.07,.1],[1,.7,1.3],g);const h=add(new THREE.ConeGeometry(.08,.24,20),'#ffd166',[x*.18,.84,0],[0,0,-x*.3],g)}return g}
function crate(p,r,s=1){const g=grp(p,r,s);const c='#d98a4e';for(const z of[-.5,.5])for(const y of[.16,.46,.76])box(1.3,.22,.08,c,[0,y,z],[0,0,0],g);for(const x of[-.62,.62])for(const y of[.16,.46,.76])box(.08,.22,1,c,[x,y,0],[0,0,0],g);
 ['#ff5d7a','#ffd166','#39b7a5','#7b5cd6','#ff8f4a','#4aa8ff','#f6e7cf'].forEach((k,i)=>box(1.08,1.05,.06,k,[0,.66+(i==4?.28:0),-.36+i*.12],[-.1,0,0],g));
 [['#ffd166',-.35,.4],['#ff5d7a',.05,.55],['#39b7a5',.4,.36]].forEach(([k,x,y])=>cyl(.13,.13,.02,k,[x,y,.555],[Math.PI/2,0,0],g));return g}
function deck(p,r,s=1){const g=grp(p,r,s);box(1.3,.2,1,'#7b5cd6',[0,.1,0],[0,0,0],g);cyl(.43,.43,.04,'#2a1c2e',[-.15,.23,0],[0,0,0],g);cyl(.15,.15,.045,'#ffd166',[-.15,.235,0],[0,0,0],g);limb([.5,.28,-.35],[.18,.28,.2],.025,'#fff4e2',g);return g}
const ball=(p,r=.28)=>{sph(r,'#f5803a',p);for(const q of[[0,0,0],[Math.PI/2,0,0]])add(new THREE.TorusGeometry(r,.012,8,40),'#3a1d18',p,q)};
const bg=(st)=>{const c=document.createElement('canvas');c.width=8;c.height=512;const g=c.getContext('2d'),l=g.createLinearGradient(0,0,0,512);st.forEach(([a,b])=>l.addColorStop(a,b));g.fillStyle=l;g.fillRect(0,0,8,512);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t};
const flat=c=>new THREE.MeshBasicMaterial({color:c});const ns=m=>{m.castShadow=m.receiveShadow=false;return m};
const cloud=(x,y,z,s,c='#ffc9b0')=>[[0,0,1],[.9,-.12,.75],[-.95,-.15,.7],[.4,.35,.7],[-1.6,-.3,.4],[1.6,-.28,.42]].forEach(([a,b,r])=>ns(sph(r*s,flat(c),[x+a*s,y+b*s,z],[1.15,.75,.5])));
let cam;const base=(sky,f,p,t,l=[-6,7,6])=>{S=new THREE.Scene();S.background=bg(sky);S.add(new THREE.HemisphereLight('#ffd9c9','#a0609a',2.1));const d=new THREE.DirectionalLight('#ffc07a',2.6);d.position.set(...l);d.castShadow=true;d.shadow.mapSize.set(2048,2048);d.shadow.radius=6;d.shadow.bias=-.0005;d.shadow.normalBias=.03;Object.assign(d.shadow.camera,{left:-8,right:8,top:8,bottom:-8,far:30});S.add(d);cam=new THREE.PerspectiveCamera(f,1.6,.1,200);cam.position.set(...p);cam.lookAt(...t)};
const SUN=[[0,'#7a4fa8'],[.38,'#f0688a'],[.66,'#ff9d5c'],[1,'#ffd98a']];
const scenes={open(){scenes.roof();S.children.filter(o=>o.isGroup).forEach(g=>{if(Math.abs(g.position.x+.5)<.01){g.position.x=-4.1;g.rotation.y=.5;g.position.z=.5;g.position.y=.62}else if(g.position.x>2.9){g.position.x=4.2;g.position.z=1.5}});cam.position.set(0,2.5,9.3);cam.lookAt(0,1.75,0)},
roof(){base(SUN,32,[1.2,3.1,10.5],[.2,1.5,0],[-5,7,5]);
 ns(add(new THREE.CircleGeometry(5.2,64),flat('#ffe9a8'),[3.5,3.2,-40]));cloud(-13,9.5,-38,1.7,'#ffa58f');cloud(13,10.5,-38,1.3,'#ffb08f');
 const far=[[-17,5,3],[-13.5,8,2.4],[-10.5,6,3],[-7.2,10.5,2.6],[-4.2,7,2.6],[-1.2,9,2.2],[1.6,5,2.6],[7,6,2.6],[10,9.5,2.4],[13,7,3],[16.5,5,3]];
 far.forEach(([x,h,w],i)=>ns(box(w,h,1.5,flat(i%2?'#c9587f':'#b54f80'),[x,h/2-5,-28])));ns(add(new THREE.ConeGeometry(1.3,2.6,4),flat('#c9587f'),[-7.2,6.7,-28],[0,.78,0]));
 [[-11,5,2.4],[-8.2,7,2],[-5,4.4,2.6],[4,3.6,2.4],[7,6,2],[10,4.4,2.4]].forEach(([x,h,w],i)=>{ns(box(w,h,1.2,flat('#7c3f7d'),[x,h/2-4.6,-18]));for(let a=0;a<3;a++)for(let b=0;b<Math.floor(h);b++)if((a*3+b*5+i)%4<2)ns(box(.22,.3,.1,flat('#ffcf7a'),[x-.6+a*.6,h-5.2-b*.75,-17.3]))});
 box(13,.5,7,'#e98f74',[0,-.25,0]);box(13,.75,.5,'#f7ac84',[0,.38,-2.6]);box(13.1,.14,.7,'#ffd0a0',[0,.8,-2.6]);
 box(1.5,.7,1,'#9a5fb5',[-.5,.36,-.7]);you([-.5,.72,-.75],.22,.72);crate([1.7,0,-.4],-.25);deck([-2.5,.62,-.8],.3);box(1.5,.62,1.1,'#c8714f',[-2.5,.31,-.8],[0,.3,0]);pal([2.95,0,.55],-.5,1.05);ball([-3.7,.28,.6]);
 box(1.4,1.5,1.2,'#f2b58c',[5,.75,-1.5]);cyl(.5,.5,.2,'#d97a5e',[5,1.6,-1.5]);
 for(let i=0;i<15;i++){const u=i/14;ns(sph(.075,flat('#fff0b8'),[-5.6+u*11.6,3.7-Math.sin(u*Math.PI*2%Math.PI)*.55,-2.2]))}for(const x of[-5.6,.2,6])cyl(.04,.04,3.1,'#7c3f7d',[x,2.2,-2.3])},
room(){base([[0,'#3d2450'],[1,'#3d2450']],30,[6.6,5.3,9.4],[-.2,1.25,-.2],[4,8,7]);
 box(7.4,.3,6.6,'#c8714f',[0,-.15,0]);box(7.4,5,.25,'#f08d7c',[0,2.4,-3.3]);box(.25,5,6.6,'#e57a78',[-3.7,2.4,0]);
 const w=bg(SUN);ns(add(new THREE.PlaneGeometry(2.9,2.1),new THREE.MeshBasicMaterial({map:w}),[.5,2.95,-3.15]));ns(add(new THREE.CircleGeometry(.5,40),flat('#fff0b8'),[.9,2.65,-3.14]));[[-.6,.6],[-.15,.95],[.3,.5],[1.5,.8]].forEach(([x,h])=>ns(add(new THREE.PlaneGeometry(.38,h),flat('#7c3f7d'),[x,1.9+h/2,-3.13])));
 for(const[a,b,c,d]of[[3.2,.16,.5,4.05],[3.2,.16,.5,1.85],[.16,2.3,-1.02,2.95],[.16,2.3,2.02,2.95],[.09,2.2,.5,2.95]])box(a,b,.22,'#ffe3c0',[c,d,-3.08]);
 cyl(2.05,2.05,.06,'#7b5cd6',[.3,.04,.2]);cyl(1.6,1.6,.07,'#ffd166',[.3,.045,.2]);cyl(1.15,1.15,.08,'#ff6d6d',[.3,.05,.2]);
 sph(.95,'#39a096',[.1,.4,-.5],[1.15,.62,1.05]);you([.2,.74,-.25],.45,.7);crate([2.05,0,-1.5],-.2);box(2.6,.8,1,'#b5623f',[-2.55,.42,-2.5]);deck([-2.75,.84,-2.5],0);pal([1.75,0,1.2],.1,1);ball([-2.7,.3,1.5],.3);
 [['#ffd166',-.9,3.5],['#39b7a5',.5,3.2],['#f6e7cf',1.8,3.6]].forEach(([c,z,y])=>box(.06,1.1,1.1,c,[-3.53,y,z]));box(.08,.1,3.9,'#ffe3c0',[-3.45,2.2,.5]);
 cyl(.04,.04,2.5,'#ffe3c0',[2.95,1.25,-2.6]);add(new THREE.CylinderGeometry(.28,.5,.55,32),'#ffe08a',[2.95,2.6,-2.6],[0,0,0],S,.7);cyl(.28,.2,.5,'#f6e7cf',[-3,.25,-.6]);for(let i=0;i<7;i++){const a=i*.9;const l=sph(.5,'#3fa070',[-3+Math.cos(a)*.28,.95+.12*(i%3),-.6+Math.sin(a)*.28],[.28,1,.12]);l.rotation.set(Math.sin(a)*.5,-a,-Math.cos(a)*.5)}},
isle(){base(SUN,34,[5.2,4.6,12.2],[0,.95,0],[-6,9,6]);ns(add(new THREE.CircleGeometry(4.6,64),flat('#ffe3a0'),[-5,-1.5,-30],[0,.35,0]));
 cloud(-11,3.6,-20,1.5,'#ffb59d');cloud(5.5,4.4,-18,1.2,'#ffc3a0');cloud(-5.4,-2,-3,.7,'#ffe1c8');cloud(5,-2.2,0,.8,'#ffe1c8');
 cyl(3.6,3.3,.5,'#f7a777',[0,-.25,0]);cyl(3.62,3.62,.14,'#57b894',[0,0,0]);cyl(3.2,2.1,1.1,'#c9587f',[0,-1.05,0]);cyl(2.1,.7,1.3,'#9c4580',[0,-2.2,0]);cyl(.7,.12,.7,'#7c3f7d',[0,-3.15,0]);
 add(new THREE.CylinderGeometry(1.7,1.7,.05,48),'#ff7f6b',[-.2,.09,.6]);add(new THREE.TorusGeometry(1.45,.03,8,60),'#fff4e2',[-.2,.13,.6],[Math.PI/2,0,0]);
 box(1.4,.6,.9,'#9a5fb5',[-.5,.36,-.5]);you([-.5,.7,-.5],.35,.6);crate([1.45,.07,-.3],-.2,.95);pal([1.7,.07,1.35],.1,1);ball([-1.9,.36,1.4]);box(1.4,.5,1,'#c8714f',[-2.35,.3,-.4],[0,.7,0]);deck([-2.35,.55,-.4],.7,.95);
 cyl(.07,.09,3.6,'#fff4e2',[.9,1.85,-2.3]);box(1.7,1.1,.1,'#fff4e2',[.9,3.6,-2.15],[0,.1,0]);box(.7,.45,.04,'#ff5d3a',[.9,3.45,-2.08],[0,.1,0]);add(new THREE.TorusGeometry(.32,.04,10,36),'#ff5d3a',[.95,3.15,-1.72],[Math.PI/2,0,0]);
 [[-1.9,-1.9,1.5],[-2.7,-1.3,1.0]].forEach(([x,z,h])=>{cyl(.09,.12,h,'#9c5a45',[x,h/2,z]);sph(.62,'#3fa070',[x,h+.35,z],[1,1,1])})}};

const INK='#2b1633';
const lid=(x,y,z,w,par,ry=0)=>add(new THREE.TorusGeometry(w,.017,8,24,Math.PI),flat(INK),[x,y,z],[0,ry,Math.PI],par);
function tape(p,r,c,par=S,s=1,l='#fff4e2'){const g=new THREE.Group();g.position.set(...p);g.rotation.set(...r);g.scale.setScalar(s);par.add(g);box(.72,.46,.11,c,[0,0,0],[0,0,0],g);box(.58,.27,.02,l,[0,.04,.055],[0,0,0],g);box(.3,.1,.02,INK,[0,.02,.064],[0,0,0],g);for(const x of[-.16,.16])cyl(.055,.055,.03,'#fff4e2',[x,.02,.068],[Math.PI/2,0,0],g);box(.36,.07,.03,INK,[0,-.18,.05],[0,0,0],g);return g}
function boom(p,r,s=1){const g=grp(p,r,s);box(2.1,1,.6,'#7b4fd8',[0,.5,0],[0,0,0],g);for(const x of[-.7,.7]){cyl(.35,.35,.08,'#ffc23d',[x,.46,.29],[Math.PI/2,0,0],g);cyl(.27,.27,.1,INK,[x,.46,.3],[Math.PI/2,0,0],g);sph(.1,'#ff5da2',[x,.46,.34],[1,1,.6],g)}
 box(.62,.46,.06,INK,[0,.5,.29],[0,0,0],g);tape([0,.5,.32],[0,0,0],'#ff6d4a',g,.72);['#ff5da2','#ffc23d','#33c4b3','#fff4e2'].forEach((c,i)=>box(.14,.08,.12,c,[-.27+i*.18,1.02,.14],[0,0,0],g));add(new THREE.TorusGeometry(.9,.055,12,40,Math.PI),'#fff4e2',[0,.95,-.12],[0,0,0],g).scale.y=.42;return g}
function tapebox(p,r,s=1){const g=grp(p,r,s);box(1.7,.12,1,'#ff8a3d',[0,.06,0],[0,0,0],g);for(const z of[-.46,.46])box(1.7,.48,.08,'#ff8a3d',[0,.27,z],[0,0,0],g);for(const x of[-.81,.81])box(.08,.48,.95,'#ff8a3d',[x,.27,0],[0,0,0],g);
 ['#33c4b3','#ff5da2','#ffc23d','#7b4fd8','#4aa8ff','#ff6d4a'].forEach((c,i)=>{tape([-.4,.45+(i==3?.2:0),-.34+i*.135],[-.15,0,0],c,g,1);tape([.38,.45+(i==1?.18:0),-.34+i*.135],[-.15,0,0],['#ffc23d','#4aa8ff','#ff6d4a','#33c4b3','#ff5da2','#7b4fd8'][i],g,1)});
 cyl(.15,.15,.02,'#ffc23d',[-.5,.27,.51],[Math.PI/2,0,0],g);cyl(.12,.12,.02,'#33c4b3',[-.1,.22,.51],[Math.PI/2,0,0],g);box(.4,.2,.02,'#ff5da2',[.4,.28,.51],[0,0,.15],g);return g}
const pals=[
(p,r,s)=>{const g=grp(p,r,s),c='#9a7bf0',d='#7753d6';sph(.5,c,[.42,.36,-.12],[1.35,.8,1],g);sph(.42,c,[-.3,.38,.2],[1.1,.92,1],g);sph(.2,'#ffe3cf',[-.34,.27,.56],[1.25,.8,.8],g);sph(.06,INK,[-.34,.36,.71],[1.3,.8,.7],g);lid(-.5,.45,.575,.075,g,-.25);lid(-.16,.45,.585,.075,g,.2);
 for(const x of[-1,1]){const e=sph(.2,d,[-.3+x*.46,.32,.16],[.55,1.55,.85],g);e.rotation.z=x*.28}sph(.14,c,[-.62,.1,.52],[1,.6,1.35],g);sph(.14,c,[0,.1,.56],[1,.6,1.35],g);const t=sph(.13,d,[1.08,.3,-.2],[1.5,.9,.9],g);t.rotation.z=.5;return g},
(p,r,s)=>{const g=grp(p,r,s),c='#ffd9e6';[[0,.42,0,.46],[-.48,.32,.02,.34],[.5,.33,0,.36],[-.24,.68,-.06,.32],[.24,.72,-.04,.34],[.82,.22,-.02,.22],[-.8,.21,0,.2]].forEach(([x,y,z,q])=>sph(q,c,[x,y,z],[1,.95,.9],g));lid(-.17,.42,.425,.075,g);lid(.17,.42,.425,.075,g);sph(.035,INK,[0,.34,.43],[1.2,.8,.5],g);for(const x of[-.3,.3])sph(.07,'#ff8fb3',[x,.33,.375],[1.2,.7,.4],g);for(const x of[-.22,.22])sph(.12,'#ffb3cb',[x,.07,.3],[1,.65,1.3],g);return g},
(p,r,s)=>{const g=grp(p,r,s),c='#ffb52e',d='#e8662c';sph(.56,c,[.3,.4,-.15],[1.3,.78,1],g);sph(.42,c,[-.34,.4,.24],[1.18,.9,.95],g);for(const x of[-1,1]){sph(.15,c,[-.34+x*.33,.74,.16],[1,1,.6],g);sph(.085,'#ff8fb3',[-.34+x*.33,.75,.235],[1,1,.5],g)}
 sph(.16,'#fff1da',[-.34,.31,.6],[1.35,.8,.6],g);sph(.05,INK,[-.34,.38,.69],[1.3,.8,.6],g);lid(-.54,.48,.6,.075,g,-.25);lid(-.14,.48,.6,.075,g,.2);for(const a of[-.28,.05,.38]){const b=add(new THREE.TorusGeometry(.5,.045,10,40,2.2),d,[.42+a,.38,-.15],[0,Math.PI/2,0],g);b.rotation.set(0,Math.PI/2,0);b.rotation.z=.47;b.scale.set(1.14-Math.abs(a-.05)*.45,.88-Math.abs(a-.05)*.35,1)}
 const tl=new THREE.CatmullRomCurve3([[.95,.2,-.1],[1.1,.14,.35],[.7,.13,.62],[.25,.13,.66]].map(a=>new THREE.Vector3(...a)));add(new THREE.TubeGeometry(tl,30,.1,14),c,[0,0,0],[0,0,0],g);sph(.115,d,[.22,.13,.66],[1.3,1,1],g);return g}];
function tex(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');f(g,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=16;return t}
const wrap=(g,t,x,y,w,l)=>{let a='';for(const k of t.split(' ')){if(g.measureText(a+k).width>w){g.fillText(a,x,y);y+=l;a=''}a+=k+' '}g.fillText(a,x,y);return y+l};
const F=(g,s,b=700)=>g.font=`${b} ${s}px Fredoka,Nunito,system-ui,sans-serif`;
const SUM='Tracks job applications, scores how well a résumé fits a posting, and drafts edits without inventing experience.';
const shot=(g,x,y,w)=>{const im=window.SHOT,h=w*im.height/im.width;g.drawImage(im,x,y,w,h);return h};
const face=(c,p)=>new THREE.MeshStandardMaterial({map:c,roughness:.85,...p});
function roomBase(){scenes.room();const kill=S.children.filter(o=>o.isGroup&&(Math.abs(o.position.x+2.75)<.01||Math.abs(o.position.x-2.05)<.01||(Math.abs(o.position.x-1.75)<.01)));kill.forEach(o=>S.remove(o))}
scenes.roomWide=()=>{roomBase();S.children.filter(o=>(o.isGroup&&Math.abs(o.position.x-.2)<.01)||(o.position.x==.1&&o.position.z==-.5)).forEach(o=>{o.position.x+=.55;o.position.z-=.15});S.children.filter(o=>o.position.x==-2.55&&o.position.z==-2.5).forEach(o=>S.remove(o));
 boom([-1.55,.06,-.75],.45,1.0);pals[0]([.05,.1,1.5],.12,.8);tapebox([2.45,0,.2],-.25,.95);tape([-1.55,.14,.55],[-Math.PI/2,0,.4],'#33c4b3');tape([-.85,.14,.2],[-Math.PI/2,0,-.2],'#ff5da2');
 const l=new THREE.PointLight('#ffc46b',9,7);l.position.set(2.7,2.2,-2.2);S.add(l)};
scenes.roomPhone=()=>{scenes.roomWide();cam.fov=47;cam.updateProjectionMatrix();cam.position.set(4.6,6.4,11.4);cam.lookAt(.3,1.1,-.1)};
function ltape(p,r,c,t,s=1){const g=tape(p,r,c,S,s);const q=new THREE.Mesh(new THREE.PlaneGeometry(.56,.12),new THREE.MeshBasicMaterial({map:tex(560,120,(x,w,h)=>{x.fillStyle='#fff4e2';x.fillRect(0,0,w,h);x.fillStyle=INK;F(x,62);x.textAlign='center';x.fillText(t,w/2,82)})}));q.position.set(0,.125,.0665);g.add(q);return g}
const panel=(w,h)=>tex(w,h,(g)=>{const k=w/900;g.scale(k,k);const H=h/k;g.fillStyle='#fbead0';g.fillRect(0,0,900,H);g.fillStyle='#e9788f';g.fillRect(0,0,900,26);g.fillStyle=INK;F(g,34,500);g.fillText('Now playing',60,100);F(g,82);g.fillText('Job Search Copilot',60,190);F(g,40,500);const y=wrap(g,SUM,60,268,780,56);g.save();g.beginPath();const ih=780*SHOT.height/SHOT.width;g.roundRect(60,y,780,ih,22);g.clip();shot(g,60,y,780);g.restore();F(g,40,500);const z=wrap(g,'Every application, its contacts and interviews in one place.',60,y+ih+62,780,54);
 g.fillStyle='#f0b04a';g.beginPath();g.roundRect(60,z+6,220,78,39);g.fill();g.fillStyle=INK;F(g,38);g.fillText('GitHub',105,z+58);g.fillStyle='#d9c3a4';g.beginPath();g.roundRect(868,60,12,H-120,6);g.fill();g.fillStyle='#7b4fd8';g.beginPath();g.roundRect(868,60,12,170,6);g.fill()});
function player(open){S=null;base([[0,'#f08d7c'],[1,'#f08d7c']],30,[0,2,8],[0,1.4,0],[-4,7,6]);box(16,8,.3,'#f08d7c',[0,3,-2.2]);box(12,.5,3.4,'#b5623f',[0,-.25,-.3]);
 const l=new THREE.PointLight('#ffc46b',14,9);l.position.set(3.4,3.6,.4);S.add(l)}
const rug=(x,z)=>{cyl(4.6,4.6,.05,'#7b5cd6',[x,.0,z]);cyl(3.9,3.9,.06,'#ffd166',[x,.005,z]);cyl(3.1,3.1,.07,'#ff6d6d',[x,.01,z])};
scenes.pick=()=>{player();rug(0,.2);boom([-.55,.04,-.8],.06,1.6);pals[0]([2.55,.05,.1],-.3,.95);ltape([-1.75,.38,1.15],[-.22,.12,0],'#33c4b3','Anthony',1.3);ltape([-.4,.42,1.3],[-.2,0,-.04],'#ff5da2','Job Search',1.35);ltape([.95,.38,1.15],[-.22,-.12,0],'#ffc23d','NeetCode',1.3);cam.position.set(0,2.9,8.2);cam.lookAt(.1,1.05,0)};
const float=(x,y,z,w,h,ry,t)=>{const g=grp([x,y,z],ry);box(w,h,.2,'#7b4fd8',[0,0,0],[0,0,0],g);const q=new THREE.Mesh(new THREE.PlaneGeometry(w-.26,h-.26),new THREE.MeshBasicMaterial({map:t}));q.position.set(0,0,.108);g.add(q)};
scenes.panel=()=>{player();rug(-1,.2);boom([-2.0,.04,-.9],.14,1.4);pals[0]([-.95,.05,1.15],.1,.72);ltape([-3.05,.32,.75],[-.25,.2,0],'#33c4b3','Anthony',1.0);ltape([-2.2,.32,1.05],[-.25,.1,0],'#ffc23d','NeetCode',1.0);float(1.75,2.0,.1,2.9,3.1,-.1,panel(1375,1480));cam.position.set(0,2.6,8.2);cam.lookAt(-.05,1.5,0)};
scenes.pickPhone=()=>{player();rug(0,.4);boom([0,.04,-1.1],0,1.3);pals[0]([.45,.05,.5],-.1,.75);ltape([-.6,.34,1.55],[-.4,.1,.03],'#33c4b3','Anthony',1.15);ltape([.55,.34,1.6],[-.4,-.1,-.03],'#ffc23d','NeetCode',1.15);ltape([0,.3,2.4],[-.5,0,-.03],'#ff5da2','Job Search',1.2);cam.fov=34;cam.updateProjectionMatrix();cam.position.set(0,4.9,9.2);cam.lookAt(0,.75,0)};
scenes.panelPhone=()=>{player();rug(0,-.4);boom([0,.04,-2.2],0,1.25);pals[0]([.1,.05,-.75],-.1,.62);float(0,.75,1.6,2.3,2.7,0,panel(1250,1480));S.children[S.children.length-1].rotation.x=-.5;cam.fov=34;cam.updateProjectionMatrix();cam.position.set(0,6.2,9.2);cam.lookAt(0,.75,.1)};
window.draw=(k,w,h)=>{R.setSize(w,h);scenes[k]();cam.aspect=w/h;cam.updateProjectionMatrix();R.render(S,cam);return R.domElement.toDataURL('image/png')};
window.go=k=>{scenes[k]();R.render(S,cam);R.outputColorSpace=THREE.SRGBColorSpace;return R.domElement.toDataURL('image/jpeg',.88)};document.title='ready';
