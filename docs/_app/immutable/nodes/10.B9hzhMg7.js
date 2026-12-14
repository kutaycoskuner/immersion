import{f as U,a as $}from"../chunks/CS_yHAKg.js";import"../chunks/B33edt9P.js";import{w as Qe,o as ye}from"../chunks/BcnUV2js.js";import{p as Bt,g as Ut,j as M,e as E,M as ue,Y as Ye,k as p,i as T,n as Je,t as ut}from"../chunks/CrHPiG_Z.js";import{i as be}from"../chunks/B9LT5_lF.js";import{i as Xe}from"../chunks/DONUaTR5.js";import{b as Ze,a as Se,s as ke}from"../chunks/VO4hz3dI.js";import{V as C,a4 as Z,aH as tn,a5 as kt,c as dt,aD as ct,aK as en,az as nn,aA as Te,E as Ot,am as Tt,aL as on,Q as an,ar as sn,aM as Pe,r as St,u as rn,aB as ln,aC as un,aN as cn,l as B,av as rt,aO as lt,q as Nt,W as dn,b as hn,$ as Rt,aw as Ft,ax as fn,aP as pn,Y as mn,X as vn,aQ as wn,P as gn,aF as xn,aG as yn,aR as bn,aJ as Sn,f as kn}from"../chunks/cwHjyFx9.js";import{O as Tn,V as Pn,t as Mn,c as An,d as En}from"../chunks/DZssBqP5.js";import{c as _n,l as Ln,S as Cn}from"../chunks/BKWDIr4v.js";import{d as zn,s as Y}from"../chunks/Cem-L-Xa.js";import{e as gt,b as xt,s as G,g as Rn,d as Fn}from"../chunks/W2P2uEM7.js";import{A as Dn}from"../chunks/waEYqauQ.js";const Wn=7,Hn=Z.degToRad(30),Dt={min:.4,max:2,step:.2},On=90,Nn="WASD move · QE turn · RF zoom";function ce(n,e,t,o=0){const a=(n-o)/e,s=t>0?Math.floor(a+.001)+1:Math.ceil(a-.001)-1;return o+s*e}function yt(n,e,t){return n+(e-n)*(1-Math.exp(-10*t))}class jn{constructor(e,t,o){this.views=e,this.canvas=t,this.reach=o,this.home=this.angles(),this.homeHeight=this.halfHeight(),window.addEventListener("keydown",this.onKeyDown),window.addEventListener("keyup",this.onKeyUp),window.addEventListener("blur",this.release),t.addEventListener("wheel",this.onWheel,{capture:!0,passive:!1})}pressed=new Set;velocity=new C;turn;zoomTo;lastWheel=0;home;homeHeight;get scale(){return this.halfHeight()/this.homeHeight}update(e){this.handleZoom(e),this.handleRotation(e),this.handleMovement(e)}dispose(){window.removeEventListener("keydown",this.onKeyDown),window.removeEventListener("keyup",this.onKeyUp),window.removeEventListener("blur",this.release),this.canvas.removeEventListener("wheel",this.onWheel,{capture:!0})}handleMovement(e){const t=v=>this.pressed.has(v)?1:0,{camera:o,controls:a}=this.views,s=new C().setFromMatrixColumn(o.matrixWorld,0).setY(0).normalize(),c=new C(0,1,0).cross(s),m=s.multiplyScalar(t("KeyD")-t("KeyA")).addScaledVector(c,t("KeyW")-t("KeyS")).normalize().multiplyScalar(Wn*this.scale);for(const v of["x","z"])this.velocity[v]=yt(this.velocity[v],m[v],e);if(this.velocity.length()<.01)return void this.velocity.set(0,0,0);const d=a.target.clone().addScaledVector(this.velocity,e);d.x=Z.clamp(d.x,-this.reach,this.reach),d.z=Z.clamp(d.z,-this.reach,this.reach),o.position.add(d).sub(a.target),a.target.copy(d)}handleRotation(e){if(!this.turn)return;const t=this.angles(),{last:o}=this.turn;if(Math.abs(t.theta-o.theta)+Math.abs(t.phi-o.phi)>.001){this.turn=void 0;return}const a=Z.euclideanModulo(this.turn.theta-t.theta+Math.PI,2*Math.PI),s=t.theta+a-Math.PI;t.theta=yt(t.theta,s,e),t.phi=yt(t.phi,this.turn.phi,e);const c=Math.abs(s-t.theta)+Math.abs(this.turn.phi-t.phi)<.001;c&&t.set(t.radius,this.turn.phi,s);const{camera:m,controls:d}=this.views;m.position.setFromSpherical(t).add(d.target),m.lookAt(d.target),this.turn=c?void 0:{...this.turn,last:this.angles()}}handleZoom(e){if(this.zoomTo===void 0)return;const t=yt(this.scale,this.zoomTo,e),o=Math.abs(t-this.zoomTo)<.002;this.setScale(o?this.zoomTo:t),o&&(this.zoomTo=void 0)}rotate(e){const t=this.turn?.theta??this.angles().theta;this.turn={theta:ce(t,Hn,e,this.home.theta),phi:this.home.phi,last:this.angles()}}zoom(e){const t=ce(this.zoomTo??this.scale,Dt.step,e);this.zoomTo=Z.clamp(t,Dt.min,Dt.max)}onKeyDown=e=>{e.ctrlKey||e.metaKey||e.altKey||e.target?.closest?.('textarea, select, input:not([type="range"])')||(this.pressed.add(e.code),!e.repeat&&(e.code==="KeyQ"?this.rotate(-1):e.code==="KeyE"?this.rotate(1):e.code==="KeyR"?this.zoom(-1):e.code==="KeyF"&&this.zoom(1)))};onKeyUp=e=>void this.pressed.delete(e.code);release=()=>this.pressed.clear();onWheel=e=>{e.preventDefault(),e.stopImmediatePropagation(),!(!e.deltaY||e.timeStamp-this.lastWheel<On)&&(this.lastWheel=e.timeStamp,this.zoom(e.deltaY>0?1:-1))};angles(){const{camera:e,controls:t}=this.views;return new tn().setFromVector3(e.position.clone().sub(t.target))}halfHeight(){const{camera:e,perspective:t,controls:o}=this.views;return e instanceof kt?e.top/e.zoom:e.position.distanceTo(o.target)*Math.tan(Z.degToRad(t.fov/2))}setScale(e){const{camera:t,controls:o}=this.views;if(t instanceof kt)t.zoom=t.top/(e*this.homeHeight),t.updateProjectionMatrix();else{const a=t.position.clone().sub(o.target);t.position.copy(o.target).addScaledVector(a,e/this.scale)}}}const de=.45,In=[1.04,1,.94],he=[1.22,.88,.68],Gn=[.9,.96,1.08],Kn=[.6,.76,1.12],Vn=[.5,.6,1],Wt=(n,e,t)=>n.map((o,a)=>o+(e[a]-o)*t),fe=(n,e,t)=>{const o=Math.min(1,Math.max(0,(t-n)/(e-n)));return o*o*(3-2*o)};function $n(n){const e=(n-6)/12*Math.PI,t=Math.sin(e)<0,o=t?e-Math.PI:e,a=Math.sin(o),s=Math.cos(o),c=Math.hypot(s,a,de),m=fe(0,.3,a),d=t?m:0;return{direction:[s/c,a/c,de/c],strength:m*(t?.34:.72),ambient:t?.16-.06*d:.16+.06*m,litTint:t?Wt(he,Kn,m):Wt(he,In,fe(.1,.65,a)),shadeTint:Wt(Gn,Vn,t?.5+.5*d:.5-.5*m),night:t}}function Bn(n){const e=Math.round(n*60)%1440,t=o=>String(o).padStart(2,"0");return`${t(Math.floor(e/60))}:${t(e%60)}`}const Un=[.8,-.6],it={clouds:.35,wind:.4,sun:1,ambient:1,tint:[1,1,1],rain:0,snow:0,wet:0,cover:0,lightning:0},Me=[{...it,id:"sunny",note:"clear, a few clouds, a light wind"},{...it,id:"cloudy",note:"overcast: a weaker sun, softer shadows",clouds:.85,sun:.6,ambient:1.4,tint:[.94,.97,1]},{...it,id:"windy",note:"strong gusts, the clouds run",clouds:.5,wind:1},{...it,id:"rain",note:"rain, the ground gets wet",clouds:.8,wind:.45,sun:.45,ambient:1.45,tint:[.86,.94,1.02],rain:.35,wet:1},{...it,id:"storm",note:"heavy slanted rain, dark, lightning",clouds:1,wind:1,sun:.25,ambient:1.2,tint:[.76,.86,1.02],rain:.9,wet:1,lightning:1},{...it,id:"snow",note:"snow falls and slowly covers the ground",clouds:.6,wind:.25,sun:.65,ambient:1.5,tint:[.95,.98,1.04],snow:.8,cover:1}],jt=n=>Me.find(e=>e.id===n);function pe(n,e,t){return{...jt(n),clouds:e,wind:t}}const me=1.4,ve={wet:.35,cover:.12},qn=.3,we=(n,e,t,o)=>n+(e-n)*(1-Math.exp(-t*o));function Qn(n,e,t){const o=(a,s=me)=>we(n[a],e[a],s,t);return{clouds:o("clouds"),wind:o("wind"),sun:o("sun"),ambient:o("ambient"),tint:n.tint.map((a,s)=>we(a,e.tint[s],me,t)),rain:o("rain"),snow:o("snow"),wet:o("wet",ve.wet),cover:o("cover",e.cover<n.cover?qn:ve.cover),lightning:o("lightning")}}const st={seconds:.5,pauseFrom:4,pauseTo:11};function Yn(n){return n<0||n>=st.seconds?0:n<.07?1:n<.16?.15:.8*(1-(n-.16)/(st.seconds-.16))}const Ae=["stones","flowers","quads"],qt={show:{stones:!0,flowers:!0,quads:!1},weather:"sunny",hour:15.5,dayRuns:!1,lamp:"circle",lampStrength:.8,clouds:jt("sunny").clouds,wind:jt("sunny").wind,pixel:4,grass:40,blade:.7},Jn=.8,bt=n=>`${Math.round(n*100)} %`,Xn=[{key:"hour",label:"hour",min:0,max:24,step:.05,show:Bn,note:"the sun from 6 to 18, the moon at night"},{key:"lampStrength",label:"lamp",min:0,max:1.5,step:.01,show:bt,note:"how strong the lamp is"},{key:"clouds",label:"clouds",min:0,max:1,step:.01,show:bt,note:"their shadows drift over the field"},{key:"wind",label:"wind",min:0,max:1,step:.01,show:bt,note:"bends the grass in whole pixels, in gusts"},{key:"pixel",label:"pixel",min:1,max:8,step:1,show:n=>`${n} px`,note:"screen pixels per picture pixel"},{key:"grass",label:"grass",min:24,max:96,step:2,show:n=>`${n} px`,note:"the square a tuft is drawn on, in picture pixels; its tallest blade takes under half"},{key:"blade",label:"blade",min:.3,max:1.5,step:.05,show:bt,note:"how thick the blades are"}],Zn=[{id:"off",note:"only the sun or the moon"},{id:"circle",note:"the lamp circles over the field"},{id:"pointer",note:"the lamp follows the mouse"}],Ee=6,R={grass:1,stone:2,petal:3,lamp:4,rain:5,snow:6},to={grass:["#1b3a3f","#24554a","#33734b","#4f9450","#7fb454","#b5d365"],stone:["#2c3047","#434961","#62677c","#878b98","#b0b0b0","#dcd6c6"],petal:["#4a4a72","#7375a0","#a3a3c6","#d0cbe0","#f1ecf0","#fffdf2"],lamp:["#ffe9a8","#ffe9a8","#ffe9a8","#ffe9a8","#ffe9a8","#ffe9a8"],rain:["#3d5b78","#527590","#7197ab","#93b8c4","#b7d6da","#dceeea"],snow:["#454d66","#666f87","#929bab","#bcc2cb","#dfe5ea","#fbfdff"]},eo=n=>new dt().setStyle(n,ct);function ge(){return Object.keys(R).sort((e,t)=>R[e]-R[t]).flatMap(e=>to[e].map(eo))}const _e=64,no={o:{ramp:R.grass,shade:0},h:{ramp:R.grass,shade:1},r:{ramp:R.grass,shade:-1},s:{ramp:R.grass,shade:0,flower:!0},p:{ramp:R.petal,shade:.4,flower:!0},c:{ramp:R.lamp,shade:0,flower:!0}},tt=[{id:"low",weight:34,base:[8,53,7],blades:[[11,17,-4,6,"o"],[19,22,3,7,"o"],[28,17,-3,6,"o"],[37,24,5,7,"o"],[46,17,5,6,"o"]]},{id:"wide",weight:30,base:[8,55,8],blades:[[11,19,-4,7,"o"],[20,25,-4,7,"o"],[30,20,4,6,"o"],[38,25,4,7,"o"],[48,17,5,6,"o"]]},{id:"leaning",weight:20,base:[8,51,7],blades:[[12,19,6,6,"o"],[22,26,9,7,"o"],[33,21,8,7,"o"],[43,17,7,6,"o"]]},{id:"three",weight:.75,bunches:!0,blades:[[21,15,-5,7,"h"],[33,17,8,6,"r"],[27,27,9,9,"h"]]},{id:"fan",weight:.6,bunches:!0,blades:[[32,25,5,8,"r"],[22,17,-7,7,"r"],[27,27,-5,8,"h"],[37,18,8,7,"h"]]},{id:"pair",weight:.5,bunches:!0,blades:[[25,21,-7,8,"r"],[30,25,8,9,"h"],[22,12,-4,6,"h"]]},{id:"flower",weight:.2,bunches:!0,blades:[[29,28,1,3,"s"],[24,16,-6,7,"h"],[34,18,7,7,"r"]],blossom:[30,29]}],oo=[".ppp.","ppppp","ppcpp","ppppp",".ppp."],ao=[".p.","pcp",".p."],io=28;function so({base:n,blades:e,blossom:t},o,a=1){const s=o/_e,c=Array.from({length:o},()=>Array(o).fill(".")),[m,d,v]=(n??[0,0,0]).map(g=>Math.round(g*s));for(let g=0;g<v;g++){const f=g===v-1?1:0;c[g].fill("o",m+f,d+1-f)}for(const[g,f,w,S,y]of e){const A=Math.max(2,Math.round(f*s));for(let L=0;L<A;L++){const F=L/(A-1),et=Math.sin(Math.PI*Math.pow(.08+.92*F,.75)),nt=Math.max(1,Math.round(S*s*a*et)),r=Math.round((g+w*F*F)*s-nt/2);c[L].fill(y,Math.max(0,r),r+nt)}}if(t){const[g,f]=t.map(y=>Math.round(y*s)),w=o<io?ao:oo,S=(w.length-1)/2;w.forEach((y,A)=>[...y].forEach((L,F)=>{L!=="."&&(c[f+S-A][g-S+F]=L)}))}return c.reverse().map(g=>g.join(""))}function ro(n,e){const t=n*tt.length,o=new Float32Array(t*n*4);tt.forEach((s,c)=>so(s,n,e).forEach((m,d)=>[...m].forEach((v,g)=>{const f=no[v];if(!f)return;const w=((n-1-d)*t+c*n+g)*4;o.set([f.ramp,f.shade,f.flower?1:0,1],w)})));const a=new en(o,t,n,nn,Te);return a.minFilter=a.magFilter=Ot,a.needsUpdate=!0,a}function lo(n,e=.25){const t=tt.map(a=>a.bunches?a.weight*e*4:a.weight);let o=n*t.reduce((a,s)=>a+s,0);for(let a=0;a<tt.length;a++)if((o-=t[a])<0)return a;return tt.length-1}const N=44,uo=4.2,co=.7,ho=n=>Math.min(1,Math.max(0,(n-.5)/.3)),Ht=1.3,fo=[{shape:{kind:"box",size:[1.5,.4,1.5]},at:[-2.4,.2,-1.6],turn:[0,12,0]},{shape:{kind:"column",radius:.5,height:2.8},at:[-2.4,1.8,-1.6]},{shape:{kind:"box",size:[1.4,.35,1.4]},at:[-2.4,3.37,-1.6],turn:[0,12,0]},{shape:{kind:"box",size:[1.5,.4,1.5]},at:[1.6,.2,-2.6],turn:[0,-6,0]},{shape:{kind:"column",radius:.5,height:1.1},at:[1.6,.95,-2.6]},{shape:{kind:"column",radius:.45,height:1.9},at:[2.9,.42,.1],turn:[90,0,28]},{shape:{kind:"box",size:[1,1,1]},at:[-.9,.42,1.5],turn:[6,34,4]},{shape:{kind:"rock",radius:.75},at:[-4.8,.3,1.6],turn:[20,40,0]},{shape:{kind:"rock",radius:.4},at:[-3.9,.15,2.3],turn:[70,10,30]},{shape:{kind:"rock",radius:.55},at:[4.9,.2,-3.4],turn:[10,80,15]}];function Qt(n,e){const t=n.getAttribute("position").count;return n.setAttribute("ramp",new rn(new Float32Array(t).fill(e),1)),n}function po(n){return n.kind==="box"?new ln(...n.size):n.kind==="column"?new un(n.radius,n.radius,n.height,24):new cn(n.radius,0)}function mo(){return fo.map(({shape:n,at:e,turn:t=[0,0,0]})=>{const o=new on(...t.map(s=>s*Math.PI/180)),a=po(n);return a.applyQuaternion(new an().setFromEuler(o)),a.translate(...e).scale(Ht,Ht,Ht),Qt(a,R.stone)})}function vo(){return Qt(new Tt(N,N).rotateX(-Math.PI/2),R.grass)}function wo(){return Qt(new sn(.16,12,8),R.lamp)}function xe(n){const e=It(23),t=new Tt(1,1).translate(0,.5,0),o=new Pe;o.index=t.index,o.setAttribute("position",t.getAttribute("position"));const a=Float32Array.from({length:n*4},e);return o.setAttribute("random",new St(a,4)),o.instanceCount=n,o}function It(n){return()=>{n=n+1831565813|0;let e=Math.imul(n^n>>>15,1|n);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function go(n,e){const t=Math.ceil(N/e)+2,o=Array.from({length:t*t},n),a=s=>s*s*(3-2*s);return(s,c)=>{const[m,d]=[(s+N/2)/e,(c+N/2)/e],[v,g]=[Math.floor(m),Math.floor(d)],[f,w]=[a(m-v),a(d-g)],S=(y,A)=>o[(g+A)*t+v+y];return(S(0,0)*(1-f)+S(1,0)*f)*(1-w)+(S(0,1)*(1-f)+S(1,1)*f)*w}}function xo(n){const e=n/_e,t=co*e,o=It(7),a=Math.floor(N/t),s=new Float32Array(a*a*3),c=new Float32Array(a*a),m=go(o,uo*e),d=new Float32Array(a*a),v=It(11);for(let w=0;w<c.length;w++){const S=w%a,y=Math.floor(w/a);s[w*3]=(S+o())*t-N/2,s[w*3+2]=(y+o())*t-N/2,c[w]=lo(o(),ho(m(s[w*3],s[w*3+2])))}for(let w=0;w<d.length;w++)d[w]=v()<(tt[c[w]].bunches?.06:.003)?1:0;const g=new Tt(1,1).translate(0,.5,0),f=new Pe;return f.index=g.index,f.setAttribute("position",g.getAttribute("position")),f.setAttribute("foot",new St(s,3)),f.setAttribute("sprite",new St(c,1)),f.setAttribute("marked",new St(d,1)),f.instanceCount=c.length,f}const Le=`// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-12
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// Ground and objects: position and normal in the world, the surface's ramp.
in float ramp;

out vec3 vPosition;
out vec3 vNormal;
flat out float vRamp;

void main() {
	vec4 world = modelMatrix * vec4(position, 1.0);
	vPosition = world.xyz;
	vNormal = mat3(modelMatrix) * normal; // objects are turned and moved, not squeezed
	vRamp = ramp;
	gl_Position = projectionMatrix * viewMatrix * world;
}
`,yo=`// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-13
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// A tuft of grass: a sprite standing at \`foot\`, always facing the viewer. Its foot is put on a
// whole pixel of the picture and its size is a whole number of pixels, so the sprite is drawn
// pixel for pixel instead of being sampled between them.
in vec3 foot;
in float sprite;
in float marked;       // 1: its quad is drawn when uQuads is on

uniform vec2 uPicture;
uniform float uSpriteHeight;
uniform float uSpriteSize;
uniform bool uQuads;
uniform vec2 uWindDirection;

out vec2 vPixel;       // in the sprite, in its pixels, from the bottom left
flat out float vSprite;
flat out vec3 vFoot;
flat out float vMarked;
flat out float vAcross; // -1..1, the wind to the left or right of the view

void main() {
	// -------------------------------------------------------------
	// billboarding on the screen, snapped to pixels
	// -------------------------------------------------------------
	// only the foot is projected; the quad's corners are added as whole pixels
	vec4 clip = projectionMatrix * viewMatrix * vec4(foot, 1.0);
	// pixels one unit takes here; the same everywhere with the orthographic camera
	float perUnit = projectionMatrix[1][1] * uPicture.y * 0.5 / clip.w;
	float size = max(2.0, 2.0 * round(uSpriteHeight * perUnit * 0.5));
	if (abs(size - uSpriteSize) < 2.5) size = uSpriteSize; // drawn for this zoom: pixel for pixel
	vec2 at = round((clip.xy / clip.w * 0.5 + 0.5) * uPicture);
	at += vec2(position.x, position.y) * size; // x -0.5..0.5, y 0..1
	// -------------------------------------------------------------
	// depth of the billboard
	// -------------------------------------------------------------
	// the depth of a tuft standing upright, so objects cut it where they should
	vec4 raised = projectionMatrix * viewMatrix * vec4(foot + vec3(0.0, position.y * uSpriteHeight, 0.0), 1.0);

	// -------------------------------------------------------------
	// pass to fragment: flat, the same for the whole tuft
	// -------------------------------------------------------------
	vPixel = vec2(position.x + 0.5, position.y) * uSpriteSize;
	vSprite = sprite;
	vFoot = foot;
	vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
	vAcross = clamp(dot(right.xz, uWindDirection) * 1.2, -1.0, 1.0);
	vMarked = uQuads ? marked : 0.0;
	gl_Position = vec4((at / uPicture * 2.0 - 1.0) * raised.w, raised.z, raised.w);
	gl_Position.z -= vMarked * 0.02 * raised.w; // a shown quad is not covered by other tufts
}
`,Ce=`// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-12
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// One triangle pair over the whole target; the fragment shaders read gl_FragCoord.
void main() {
	gl_Position = vec4(position.xy, 0.0, 1.0);
}
`,bo=`// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-13
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// The ground under the grass: its ramp with no shade, so a gap between tufts does not show.
in vec3 vPosition;
in vec3 vNormal;
flat in float vRamp;

layout(location = 0) out vec4 outSurface;  // ramp id (0: nothing), shade in light levels
layout(location = 1) out vec4 outNormal;   // facing, and 1 for an object (it gets edges)
layout(location = 2) out vec4 outPosition; // where it is lit

void main() {
	// -------------------------------------------------------------
	// deferred shading: describe the surface, no light here
	// -------------------------------------------------------------
	outSurface = vec4(vRamp, 0.0, 0.0, 1.0);
	outNormal = vec4(normalize(vNormal), 0.0);
	outPosition = vec4(vPosition, 1.0);
}
`,So=`// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-13
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// The objects: one ramp each, with a few worn pixels.
in vec3 vPosition;
in vec3 vNormal;
flat in float vRamp;

layout(location = 0) out vec4 outSurface;  // ramp id (0: nothing), shade in light levels
layout(location = 1) out vec4 outNormal;   // facing, and 1 for an object (it gets edges)
layout(location = 2) out vec4 outPosition; // where it is lit

float hash(vec3 p) {
	return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
}

void main() {
	vec3 normal = normalize(vNormal);
	// -------------------------------------------------------------
	// worn pixels: hash on a 3D grid
	// -------------------------------------------------------------
	// patches of 1/6 x 1/12 unit; taken a little inside, so a face does not flicker between two
	float patchy = hash(floor((vPosition - normal * 0.02) * vec3(6.0, 12.0, 6.0)));
	float shade = patchy > 0.93 ? 0.6 : patchy < 0.12 ? -0.6 : 0.0;

	// -------------------------------------------------------------
	// deferred shading: describe the surface, no light here
	// -------------------------------------------------------------
	outSurface = vec4(vRamp, shade, 0.0, 1.0);
	outNormal = vec4(normal, 1.0);
	outPosition = vec4(vPosition, 1.0);
}
`,ko=`// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-13
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// A pixel of a tuft. It is lit as the ground at the tuft's foot -- same place, same normal --
// so a tuft has one light over it and the edge of a light or a shadow follows the blades.
in vec2 vPixel;
flat in float vSprite;
flat in vec3 vFoot;
flat in float vAcross;                    // -1..1, the wind to the left or right of the view
flat in float vMarked;                   // 1: show the quad this tuft is drawn on

uniform sampler2D uSprites;
uniform float uSpriteCount;
uniform float uSpriteSize;
uniform float uTime;
uniform float uWind;
uniform vec2 uWindDirection;              // on the ground, where it blows to
uniform bool uFlowers;                    // false: they are left out, stem and blossom

layout(location = 0) out vec4 outSurface;  // ramp id (0: nothing), shade in light levels, 1: not under snow
layout(location = 1) out vec4 outNormal;   // facing, and 1 for an object (it gets edges)
layout(location = 2) out vec4 outPosition; // where it is lit

const float FRAMES = 8.0;                 // the wind moves in steps, this many a second
const float GUST_SPEED = 2.6;

// -------------------------------------------------------------
// value noise
// -------------------------------------------------------------
float hash(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float noise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(
		mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
		mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
		f.y
	);
}

void main() {
	// -------------------------------------------------------------
	// wind sway: whole rows by whole pixels
	// -------------------------------------------------------------
	// a gust is a patch of noise travelling over the field
	float time = floor(uTime * FRAMES) / FRAMES;
	float gust = smoothstep(0.45, 0.85, noise(vFoot.xz * 0.28 - uWindDirection * time * GUST_SPEED * 0.28));
	float flutter = 0.35 * sin(time * 5.0 + hash(vFoot.xz) * 6.28);

	// the higher a row, the further it leans -- by whole pixels, and in a curve: the foot stands
	float height = floor(vPixel.y) / uSpriteSize;
	float lean = round((gust * 3.2 * vAcross + flutter) * uWind * height * height * uSpriteSize * 0.17);
	float x = floor(vPixel.x) - lean;
	bool inside = x >= 0.0 && x < uSpriteSize;
	if (!inside && vMarked < 0.5) discard;

	// -------------------------------------------------------------
	// sprite lookup: one texel, not filtered
	// -------------------------------------------------------------
	ivec2 at = ivec2(int(x + vSprite * uSpriteSize), int(vPixel.y));
	vec4 pixel = inside ? texelFetch(uSprites, at, 0) : vec4(0.0);

	// -------------------------------------------------------------
	// debug: show the quad
	// -------------------------------------------------------------
	// a shown quad: its border in the lamp's colour (ramp 4), its empty pixels dark
	if (vMarked > 0.5) {
		vec2 cell = floor(vPixel);
		bool border = min(cell.x, cell.y) < 0.5 || max(cell.x, cell.y) > uSpriteSize - 1.5;
		if (border) pixel = vec4(4.0, 0.0, 0.0, 1.0);
		else if (pixel.r < 0.5) pixel = vec4(1.0, -3.0, 0.0, 1.0);
	}
	// -------------------------------------------------------------
	// alpha cutout: discard, no blending
	// -------------------------------------------------------------
	if (pixel.r < 0.5 || (!uFlowers && pixel.b > 0.5)) discard;

	// -------------------------------------------------------------
	// color pass from ground to grass
	// -------------------------------------------------------------
	// the ground's normal and the foot's position for every pixel of the tuft: the light pass
	// then gives all of them one colour, the one the ground has there
	// a bent tuft shows more of its blades to the sky
	float shade = pixel.g + gust * uWind * height * 0.5;

	float standsOut = abs(pixel.g) > 0.5 || pixel.b > 0.5 ? 1.0 : 0.0; // looks out of the snow
	outSurface = vec4(pixel.r, shade, standsOut, 1.0);
	outNormal = vec4(0.0, 1.0, 0.0, 0.0);
	outPosition = vec4(vFoot, 1.0);
}
`,To=`// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-13
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// The light, for every surface at once: how much reaches a pixel, counted in whole levels,
// and its ramp's colour at that level.
uniform highp sampler2D uTexSurface;
uniform highp sampler2D uTexNormal;
uniform highp sampler2D uTexPosition;
uniform highp sampler2D uTexSun;         // the objects' depth from the sun

uniform vec3 uRamps[RAMP_COLORS];        // LEVELS colours per ramp, one ramp after another
uniform vec3 uSunDirection;              // towards the sun or the moon
uniform float uSunStrength;
uniform mat4 uSunMatrix;                 // world to the sun's picture, 0..1
uniform float uAmbient;                  // light that also reaches the shadows
uniform vec3 uLitTint;
uniform vec3 uShadeTint;
uniform float uClouds;
uniform vec2 uWindDirection;
uniform float uCloudTime;                // seconds, faster with the wind
uniform vec3 uWeatherTint;
uniform float uWet;                      // 0..1
uniform float uSnowCover;                // 0..1 of the ground lies under snow
uniform float uFlash;                    // 0..1, lightning
uniform vec3 uLampPosition;
uniform float uLampStrength;
uniform float uTime;

layout(location = 0) out vec4 outColor;  // the colour, and the level (0..1) as alpha

const float PATCHES = 1.7;               // levels between the darkest and the lightest patch
const float LAMP_REACH = 5.0;            // units
const float LAMP_STEPS = 4.0;            // rings of lamp colour
const vec3 LAMP_TINT = vec3(1.26, 1.02, 0.62);
const float LAMP_RAMP = 4.0;
const float RAIN_RAMP = 5.0;
const float SNOW_RAMP = 6.0;

// -------------------------------------------------------------
// value noise
// -------------------------------------------------------------
// random numbers on a grid, blended smoothly between; clumps: three octaves of it
float hash(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float noise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(
		mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
		mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
		f.y
	);
}
float clumps(vec2 p) {
	return noise(p) * 0.6 + noise(p * 2.3 + 7.0) * 0.28 + noise(p * 5.1 + 3.0) * 0.12;
}

// -------------------------------------------------------------
// object shadows: shadow map
// -------------------------------------------------------------
// 1 in the sun, 0 behind an object. The two small numbers are the bias: without it a surface
// shadows itself in stripes
float sunReaches(vec3 p, vec3 normal) {
	vec3 at = (uSunMatrix * vec4(p + normal * 0.06, 1.0)).xyz;
	if (any(lessThan(at, vec3(0.0))) || any(greaterThan(at, vec3(1.0)))) return 1.0;
	return at.z - 0.0006 > texture(uTexSun, at.xy).r ? 0.0 : 1.0;
}

// -------------------------------------------------------------
// cloud shadows: drifting noise
// -------------------------------------------------------------
// 1 under clear sky, down to 0.25 under the middle of a cloud; they drift
float cloudLight(vec3 p) {
	vec2 at = p.xz - uSunDirection.xz / max(uSunDirection.y, 0.3) * p.y;
	float cover = clumps(at * 0.11 - uWindDirection * 0.055 * uCloudTime + 20.0);
	float edge = mix(0.95, 0.3, uClouds);
	return 1.0 - 0.75 * smoothstep(edge, edge + 0.16, cover) * step(0.001, uClouds);
}

void main() {
	// -------------------------------------------------------------
	// deferred shading: read what the surface pass wrote
	// -------------------------------------------------------------
	ivec2 at = ivec2(gl_FragCoord.xy);
	vec4 surface = texelFetch(uTexSurface, at, 0);
	if (surface.r < 0.5) {
		outColor = vec4(0.0);
		return;
	}
	vec3 normal = texelFetch(uTexNormal, at, 0).xyz;
	vec3 p = texelFetch(uTexPosition, at, 0).xyz;
	float ramp = floor(surface.r + 0.5);
	float shade = surface.g;

	// -------------------------------------------------------------
	// snow cover: the ramp is swapped, patch by patch
	// -------------------------------------------------------------
	// what lies flat gets white where the noise is below the cover, so the patches grow; grass is
	// covered tuft by tuft (one foot each), the accent blades and the flowers look out
	bool flatTop = ramp == 1.0 || (ramp == 2.0 && normal.y > 0.6);
	if (uSnowCover > 0.0 && flatTop && surface.b < 0.5) {
		float height = noise(p.xz * 0.6 + 40.0) * 0.6 + noise(p.xz * 1.9 + 9.0) * 0.4;
		if (height < uSnowCover * 1.15 - 0.12) {
			ramp = SNOW_RAMP;
			shade = shade * 0.5 + 0.9; // snow throws light back
		}
	}

	// -------------------------------------------------------------
	// flat patches: low-frequency noise on the shade
	// -------------------------------------------------------------
	// the meadow is not even: wide patches of lusher and drier grass, each one flat colour.
	// Only wide noise here: fine noise breaks the patches into grain
	if (ramp == 1.0 || ramp == SNOW_RAMP) shade += (noise(p.xz * 0.2) * 0.8 + noise(p.xz * 0.5 + 5.0) * 0.2 - 0.5) * PATCHES;
	if (ramp == 1.0 || ramp == 2.0) shade -= 0.45 * uWet; // wet is darker

	// -------------------------------------------------------------
	// directional light: sun or moon
	// -------------------------------------------------------------
	float direct = max(dot(normal, uSunDirection), 0.0);
	// blades stand up: they catch a low sun the flat ground would miss
	if (ramp == 1.0 || ramp == 3.0 || ramp >= RAIN_RAMP) direct = mix(direct, 0.62, 0.5);
	direct *= uSunStrength;
	direct *= sunReaches(p, normal) * cloudLight(p);

	// -------------------------------------------------------------
	// point light: the lamp
	// -------------------------------------------------------------
	// less with the distance, none from LAMP_REACH on
	vec3 toLamp = uLampPosition - p;
	float near = clamp(1.0 - length(toLamp) / LAMP_REACH, 0.0, 1.0);
	float facing = max(dot(normal, normalize(toLamp)), 0.0) * 0.7 + 0.3;
	float lamp = near * near * facing * uLampStrength * 2.2;
	lamp *= 1.0 - 0.75 * smoothstep(0.1, 0.5, direct); // hardly seen in full sun

	// -------------------------------------------------------------
	// color quantization
	// -------------------------------------------------------------
	// the light counted in levels, the level an index into the ramp; the shade is added before
	// the floor, so it moves a pixel over an edge sooner or later
	float light = (uAmbient + direct + lamp * 0.7 + uFlash * 0.4) * float(LEVELS);
	int level = clamp(int(floor(light + shade)), 0, LEVELS - 1);
	vec3 color = uRamps[(int(ramp) - 1) * LEVELS + level];

	// -------------------------------------------------------------
	// color quantization of the lamp's tint
	// -------------------------------------------------------------
	// in steps too, else it would bring a gradient back
	float glow = clamp(floor((lamp + shade * 0.08) * LAMP_STEPS + 0.35) / LAMP_STEPS, 0.0, 1.0);
	if (ramp != LAMP_RAMP) {
		color *= direct > 0.12 ? uLitTint : uShadeTint;
		color *= mix(uWeatherTint, vec3(1.05, 1.1, 1.25), uFlash);
		color = mix(color, uRamps[(int(ramp) - 1) * LEVELS + level] * LAMP_TINT, glow);
	}

	outColor = vec4(color, float(level) / float(LEVELS - 1));
}
`,Po=`// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-13
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// Rain, without any state: where a drop is follows from the time alone. Each drop falls, splashes
// for a moment and starts again somewhere else over the field. Its quad is the box, in picture
// pixels, around the streak; rain-frag draws the line in it.
in vec4 random;        // 0..1 each, per drop

uniform float uTime;
uniform float uWind;
uniform vec2 uWindDirection;
uniform float uAmount;  // 0..1 of the drops fall
uniform vec2 uPicture;

flat out vec2 vHead;    // the streak's ends, in picture pixels
flat out vec2 vTail;
flat out vec3 vPlace;   // in the world, where it is lit
flat out float vSplash; // 0 while falling, then 0..1

const float HEIGHT = 14.0;     // units it falls
const float SPEED = 21.0;      // units a second
const float LENGTH = 0.6;      // of the streak, units
const float SPLASH = 0.2;      // seconds
const float SLANT = 0.4;       // units sideways per unit down, at full wind

vec2 hash2(vec2 p) {
	return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453);
}
vec3 project(vec3 p) {
	vec4 clip = projectionMatrix * viewMatrix * vec4(p, 1.0);
	return vec3((clip.xy / clip.w * 0.5 + 0.5) * uPicture, clip.z / clip.w);
}

void main() {
	// -------------------------------------------------------------
	// stateless particle: fall, splash, again somewhere else
	// -------------------------------------------------------------
	float fall = HEIGHT / SPEED;
	float clock = uTime / (fall + SPLASH) + random.x;
	float t = fract(clock) * (fall + SPLASH);
	vec2 spot = (hash2(random.zw * 91.7 + mod(floor(clock), 512.0)) - 0.5) * FIELD;
	float y = max(HEIGHT - SPEED * t, 0.0);
	vec2 slant = -uWindDirection * SLANT * uWind; // comes from where the wind does
	vec3 head = vec3(spot.x + slant.x * y, y, spot.y + slant.y * y);
	vec3 tail = head + vec3(slant.x, 1.0, slant.y) * LENGTH;

	vSplash = t > fall ? (t - fall) / SPLASH : 0.0;
	vPlace = head;
	if (vSplash > 0.0) head.y = tail.y = 0.4; // on the grass, not under it

	// -------------------------------------------------------------
	// its box on the screen, whole pixels
	// -------------------------------------------------------------
	vec3 headAt = project(head);
	vHead = floor(headAt.xy);
	vTail = floor(project(tail).xy);
	vec2 low = min(vHead, vTail);
	vec2 high = max(vHead, vTail) + 1.0;
	if (vSplash > 0.0) {
		low = vHead - vec2(2.0, 0.0);
		high = vHead + vec2(3.0, 2.0);
	}
	vec2 at = mix(low, high, vec2(position.x + 0.5, position.y));
	gl_Position = vec4(at / uPicture * 2.0 - 1.0, headAt.z, 1.0);
	if (random.y >= uAmount) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); // not falling: out of sight
}
`,Mo=`// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-13
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// A raindrop: a line one pixel wide, then a small splash. It writes surface data like everything
// else, so the light pass darkens it at night and the lamp lights it.
flat in vec2 vHead;
flat in vec2 vTail;
flat in vec3 vPlace;
flat in float vSplash;

layout(location = 0) out vec4 outSurface;  // ramp id (0: nothing), shade in light levels
layout(location = 1) out vec4 outNormal;   // facing, and 1 for an object (it gets edges)
layout(location = 2) out vec4 outPosition; // where it is lit

const float RAIN = 5.0;                   // its ramp

void main() {
	vec2 at = floor(gl_FragCoord.xy);
	if (vSplash > 0.0) {
		// -------------------------------------------------------------
		// splash: two drawings, close to the ground and then apart
		// -------------------------------------------------------------
		vec2 from = vec2(abs(at.x - vHead.x), at.y - vHead.y);
		vec2 drop = vSplash < 0.5 ? vec2(1.0, 0.0) : vec2(2.0, 1.0);
		if (from != drop) discard;
	} else {
		// -------------------------------------------------------------
		// streak: one pixel per row, as a pixel artist draws a steep line
		// -------------------------------------------------------------
		float along = (at.y - vHead.y) / max(abs(vTail.y - vHead.y), 1.0);
		if (at.x != floor(mix(vHead.x, vTail.x, clamp(along, 0.0, 1.0)) + 0.5)) discard;
	}

	outSurface = vec4(RAIN, 0.0, 0.0, 1.0);
	outNormal = vec4(0.0, 1.0, 0.0, 0.0);
	outPosition = vec4(vPlace, 1.0);
}
`,Ao=`// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-13
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// Snowflakes, without any state, like the rain (rain-vrtx): a flake sinks, swings from side to
// side and starts again above another place. One or two picture pixels wide.
in vec4 random;        // 0..1 each, per flake

uniform float uTime;
uniform float uWind;
uniform vec2 uWindDirection;
uniform float uAmount;  // 0..1 of the flakes fall
uniform vec2 uPicture;

flat out vec3 vPlace;   // in the world, where it is lit

const float HEIGHT = 13.0;     // units it falls
const float SPEED = 1.9;       // units a second
const float SWING = 0.35;      // units to each side
const float SLANT = 1.1;       // units sideways per unit down, at full wind

vec2 hash2(vec2 p) {
	return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453);
}

void main() {
	// -------------------------------------------------------------
	// stateless particle: sink and swing, again somewhere else
	// -------------------------------------------------------------
	float clock = uTime * SPEED * (0.75 + 0.5 * random.z) / HEIGHT + random.x;
	float y = HEIGHT * (1.0 - fract(clock)) + 0.3;
	vec2 spot = (hash2(random.zw * 91.7 + mod(floor(clock), 512.0)) - 0.5) * FIELD;
	float swing = uTime * (0.8 + random.w) + random.z * 6.28;
	spot += vec2(sin(swing), cos(swing * 0.7)) * SWING - uWindDirection * SLANT * uWind * y;
	vPlace = vec3(spot.x, y, spot.y);

	// -------------------------------------------------------------
	// a square on the screen, whole pixels
	// -------------------------------------------------------------
	vec4 clip = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
	float size = random.w > 0.65 ? 2.0 : 1.0;
	vec2 at = floor((clip.xy / clip.w * 0.5 + 0.5) * uPicture) + vec2(position.x + 0.5, position.y) * size;
	gl_Position = vec4(at / uPicture * 2.0 - 1.0, clip.z / clip.w, 1.0);
	if (random.y >= uAmount) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); // not falling: out of sight
}
`,Eo=`// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-13
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// A snowflake in the air: surface data only, lit by the light pass. The snow that lies on the
// ground is made there too (light-frag, snow cover).
flat in vec3 vPlace;

layout(location = 0) out vec4 outSurface;  // ramp id (0: nothing), shade in light levels
layout(location = 1) out vec4 outNormal;   // facing, and 1 for an object (it gets edges)
layout(location = 2) out vec4 outPosition; // where it is lit

const float SNOW = 6.0;                   // its ramp

void main() {
	outSurface = vec4(SNOW, 1.2, 0.0, 1.0); // a little brighter than the snow on the ground
	outNormal = vec4(0.0, 1.0, 0.0, 0.0);
	outPosition = vec4(vPlace, 1.0);
}
`,_o=`// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-13
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// The objects' edges, then up to the screen: each screen pixel takes the picture pixel it lies
// in. An edge is one pixel wide because only one of the two pixels at it is drawn: the nearer
// one at an outline, the one facing up more at a fold.
uniform highp sampler2D uTexLight;
uniform highp sampler2D uTexSurface;
uniform highp sampler2D uTexNormal;
uniform highp sampler2D uTexPosition;
uniform highp sampler2D uTexSun;

uniform vec2 uScreen;
uniform float uPixel;                    // screen pixels per picture pixel
uniform vec2 uShift;                     // how far the camera is from the picture's whole pixel
uniform vec3 uEye;
uniform vec3 uForward;
uniform vec3 uBackground;
uniform int uStage;                      // src/lib/pixelworld/stages.ts

layout(location = 0) out vec4 outColor;

const float OUTLINE_DARK = 0.55;
const float FOLD_LIGHT = 1.28;
const float STEP_BACK = 0.35;            // units a neighbour lies further back at an outline

// -------------------------------------------------------------
// depth from the position texture
// -------------------------------------------------------------
float distanceAt(ivec2 at) {
	if (texelFetch(uTexSurface, at, 0).r < 0.5) return 1e6;
	return dot(texelFetch(uTexPosition, at, 0).xyz - uEye, uForward);
}

// -------------------------------------------------------------
// outlines: depth edges (outer) and normal edges (inner)
// -------------------------------------------------------------
// the factor for the colour: darker on an outline, lighter on a fold, else 1
float edge(ivec2 at) {
	vec4 here = texelFetch(uTexNormal, at, 0);
	if (here.a < 0.5) return 1.0;        // only objects have edges
	float distanceHere = distanceAt(at);
	bool outline = false;
	bool fold = false;
	ivec2 around[4] = ivec2[4](ivec2(1, 0), ivec2(-1, 0), ivec2(0, 1), ivec2(0, -1));
	for (int i = 0; i < 4; i++) {
		ivec2 next = at + around[i];
		vec4 there = texelFetch(uTexNormal, next, 0);
		float back = distanceAt(next) - distanceHere;
		if (back > STEP_BACK) outline = true;
		else if (there.a > 0.5 && abs(back) < STEP_BACK && dot(here.xyz, there.xyz) < 0.75) {
			// the fold belongs to the side that faces up more
			vec3 up = vec3(0.3, 1.0, 0.2);
			if (dot(here.xyz - there.xyz, up) > 0.01) fold = true;
		}
	}
	return outline ? OUTLINE_DARK : fold ? FOLD_LIGHT : 1.0;
}

void main() {
	// -------------------------------------------------------------
	// pixelation: upscaling, with the camera snap given back (uShift)
	// -------------------------------------------------------------
	vec2 picture = vec2(textureSize(uTexLight, 0));
	ivec2 at = ivec2(floor((gl_FragCoord.xy - uScreen * 0.5) / uPixel + picture * 0.5 + uShift));

	// -------------------------------------------------------------
	// stages: one of the textures this pass reads
	// -------------------------------------------------------------
	if (uStage == 6) {
		vec2 uv = (gl_FragCoord.xy - uScreen * 0.5) / min(uScreen.x, uScreen.y) + 0.5;
		bool inside = all(greaterThan(uv, vec2(0.0))) && all(lessThan(uv, vec2(1.0)));
		outColor = vec4(inside ? vec3(1.0 - texture(uTexSun, uv).r) : uBackground, 1.0);
		return;
	}

	vec4 surface = texelFetch(uTexSurface, at, 0);
	vec4 lit = texelFetch(uTexLight, at, 0);
	vec3 color;
	if (surface.r < 0.5) color = uBackground;
	else if (uStage == 1) color = lit.rgb;
	else if (uStage == 2) color = vec3(lit.a);
	else if (uStage == 3) {
		vec3 ramps[6] = vec3[6](vec3(0.3, 0.6, 0.35), vec3(0.5, 0.5, 0.6), vec3(0.9), vec3(1.0, 0.85, 0.5), vec3(0.4, 0.65, 0.9), vec3(0.95, 0.97, 1.0));
		color = ramps[int(surface.r + 0.5) - 1] * (1.0 + surface.g * 0.5);
	}
	else if (uStage == 4) color = texelFetch(uTexNormal, at, 0).xyz * 0.5 + 0.5;
	else if (uStage == 5) color = fract(texelFetch(uTexPosition, at, 0).xyz);
	else color = lit.rgb * edge(at);

	outColor = vec4(color, 1.0);
}
`,_={uTime:{value:0},uWind:{value:.5},uWindDirection:{value:new B(...Un)},uPicture:{value:new B(1,1)},uTexSurface:{value:null},uTexNormal:{value:null},uTexPosition:{value:null},uTexSun:{value:null}},Gt=new rt({glslVersion:lt,vertexShader:Le,fragmentShader:bo}),ze=new rt({glslVersion:lt,vertexShader:Le,fragmentShader:So}),J=new rt({glslVersion:lt,vertexShader:yo,fragmentShader:ko,uniforms:{uTime:_.uTime,uWind:_.uWind,uWindDirection:_.uWindDirection,uFlowers:{value:!0},uQuads:{value:!1},uSprites:{value:null},uSpriteCount:{value:tt.length},uSpriteSize:{value:1},uSpriteHeight:{value:.6},uPicture:_.uPicture}}),Re=(n,e)=>new rt({glslVersion:lt,vertexShader:n,fragmentShader:e,defines:{FIELD:N.toFixed(1)},uniforms:{uTime:_.uTime,uWind:_.uWind,uWindDirection:_.uWindDirection,uPicture:_.uPicture,uAmount:{value:0}}}),Kt=Re(Po,Mo),Vt=Re(Ao,Eo),X=new rt({glslVersion:lt,vertexShader:Ce,fragmentShader:To,defines:{LEVELS:Ee,RAMP_COLORS:ge().length},uniforms:{..._,uRamps:{value:ge()},uSunDirection:{value:new C(0,1,0)},uSunStrength:{value:.8},uSunMatrix:{value:new Nt},uAmbient:{value:.2},uLitTint:{value:new dt(1,1,1)},uShadeTint:{value:new dt(1,1,1)},uClouds:{value:.4},uCloudTime:{value:0},uWeatherTint:{value:new dt(1,1,1)},uWet:{value:0},uSnowCover:{value:0},uFlash:{value:0},uLampPosition:{value:new C},uLampStrength:{value:0}}}),H=new rt({glslVersion:lt,vertexShader:Ce,fragmentShader:_o,defines:{LEVELS:Ee},uniforms:{..._,uTexLight:{value:null},uScreen:{value:new B(1,1)},uPixel:{value:4},uShift:{value:new B},uEye:{value:new C},uForward:{value:new C},uBackground:{value:new dt(0,0,0)},uStage:{value:0}}}),Lo=[{id:0,label:"final",note:"pass 4, outlines and pixelation: depth and normal edges, scaled up"},{id:1,label:"lit",note:"pass 3, color quantization: the ramp’s colour at the light level"},{id:2,label:"levels",note:"pass 3, color quantization: the level alone, dark 0 to white 5"},{id:3,label:"ramps",note:"pass 2, surface data: which ramp a pixel takes, and its shade"},{id:4,label:"normals",note:"pass 2, surface data: the normals, for light and inner edges; grass has the ground’s"},{id:5,label:"position",note:"pass 2, color pass from ground to grass: where it is lit; a tuft at its foot"},{id:6,label:"sun",note:"pass 1, object shadows: the shadow map, depth from the sun"}],Co=[{id:"light",label:"light",note:"deferred shading: color quantization with ramps, flat patches, object and cloud shadows, point light",material:X},{id:"grass",label:"grass",note:"alpha cutout, wind sway in whole pixels, color pass from ground to grass",material:J},{id:"ground",label:"ground",note:"surface data only: ramp, normal, position",material:Gt},{id:"objects",label:"objects",note:"surface data, worn pixels from a hash",material:ze},{id:"rain",label:"rain",note:"stateless particles: a one pixel line, then a splash",material:Kt},{id:"snow",label:"snow",note:"stateless particles: flakes; the snow that lies is in light",material:Vt},{id:"final",label:"final pass",note:"outlines from depth and normal edges, pixelation, stages",material:H}],Fe="immersion.pixelworld.show";function zo(){const n={...qt.show};try{const e=JSON.parse(localStorage.getItem(Fe)??"{}");for(const t of Ae)typeof e?.[t]=="boolean"&&(n[t]=e[t])}catch{}return n}const O=Qe({...qt,show:zo()});{let n;O.subscribe(({show:e})=>{if(e!==n){n=e;try{localStorage.setItem(Fe,JSON.stringify(e))}catch{}}})}const $t=_n(Lo,Co);var Ro=U('<div style="position: relative;"><canvas style="display: block;"></canvas> <!></div>');function Fo(n,e){Bt(e,!0);const t=()=>ke(O,"$WORLD",o),[o,a]=Se(),s=20,c=new C(24,23,24),m=new C(-.3,.6,-.3),d=2048,v=16,g=1,f=4e3,w=4e3,S={radius:2.6,height:2.4,bob:.25,speed:.6};let y,A=Ye(void 0);ye(()=>{const r=new dn({canvas:y,antialias:!1});r.setPixelRatio(window.devicePixelRatio),r.setClearColor(0,0);const l=new hn,h=[];function k(i,u){const x=new Rt(i,u);return h.push(i),l.add(x),x}k(vo(),Gt);const D=mo().map(i=>k(i,ze));for(const i of D)i.layers.enable(g);const b=k(wo(),Gt),K=new Rt(void 0,J);K.frustumCulled=!1,l.add(K);let ot,at="";function Pt(i){const{grass:u,blade:x}=t(),z=Math.max(8,2*Math.round(u/i/2));at!==`${z} ${x}`&&(at=`${z} ${x}`,ot?.dispose(),ot=ro(z,x),J.uniforms.uSprites.value=ot,J.uniforms.uSpriteSize.value=z)}function Yt(){K.geometry.dispose(),K.geometry=xo(t().grass)}Yt();const De=k(xe(f),Kt),We=k(xe(w),Vt);De.frustumCulled=We.frustumCulled=!1;const Mt={minFilter:Ot,magFilter:Ot},ht=new Ft(2,2,{...Mt,type:Te,count:3}),ft=new Ft(2,2,{...Mt,depthBuffer:!1}),pt=new Ft(d,d,Mt);pt.depthTexture=new fn(d,d,pn);const mt=_;[mt.uTexSurface.value,mt.uTexNormal.value,mt.uTexPosition.value]=ht.textures,mt.uTexSun.value=pt.depthTexture,H.uniforms.uTexLight.value=ft.texture;const q=new kt(-v,v,v,-v,1,81);q.layers.set(g);const Jt=new mn({side:vn}),He=new Nt().makeTranslation(.5,.5,.5).multiply(new Nt().makeScale(.5,.5,.5)),vt=new Rt(new Tt(2,2),X);vt.frustumCulled=!1;const Oe=new wn;function Xt(i,u){vt.material=i,r.setRenderTarget(u),r.render(vt,Oe)}const At=new gn(s,1,1,400);At.position.copy(c);const j=new Tn(At,r.domElement);j.target.copy(m),j.screenSpacePanning=!1,j.enableRotate=!1,j.mouseButtons.LEFT=xn.PAN,j.touches.ONE=yn.PAN,j.update();const V=new Pn(At,j,{ortho:!0});V.toggleOrtho(),ue(A,V);const Et=new jn(V,y,N/2),W=new B,I=new B;let _t=0;function Zt(){const i=r.getDrawingBufferSize(new B);_t=Math.max(1,Math.round(t().pixel*window.devicePixelRatio)),I.copy(i).divideScalar(_t),W.set(2*Math.ceil(I.x/2)+2,2*Math.ceil(I.y/2)+2),ht.setSize(W.x,W.y),ft.setSize(W.x,W.y),H.uniforms.uScreen.value.copy(i),H.uniforms.uPixel.value=_t,_.uPicture.value.copy(W);const u=2*c.distanceTo(m)*Math.tan(Z.degToRad(s/2));J.uniforms.uSpriteHeight.value=t().grass*u/I.y}function Lt(){r.setSize(window.innerWidth,window.innerHeight),V.resize(window.innerWidth,window.innerHeight),Zt()}Lt(),window.addEventListener("resize",Lt);const Ct=new C,zt=new C,te=new C;function Ne(){const i=V.camera.clone();i.setViewOffset(I.x,I.y,(I.x-W.x)/2,(I.y-W.y)/2,W.x,W.y),i.updateMatrixWorld(),i.matrixWorld.extractBasis(Ct,zt,te);const u=H.uniforms.uShift.value;if(u.set(0,0),i instanceof kt){const x=(i.top-i.bottom)/i.zoom/I.y,z=i.position.dot(Ct)/x,Q=i.position.dot(zt)/x;u.set(z-Math.round(z),Q-Math.round(Q)),i.position.addScaledVector(Ct,-u.x*x).addScaledVector(zt,-u.y*x),i.updateMatrixWorld()}return H.uniforms.uEye.value.copy(i.position),H.uniforms.uForward.value.copy(te).negate(),i}function je(i){const u=$n(i),x=X.uniforms;x.uSunDirection.value.set(...u.direction),x.uSunStrength.value=u.strength,x.uAmbient.value=u.ambient,x.uLitTint.value.setRGB(...u.litTint,ct),x.uShadeTint.value.setRGB(...u.shadeTint,ct),q.position.set(...u.direction).multiplyScalar(40),q.lookAt(0,0,0),q.updateMatrixWorld(),x.uSunMatrix.value.copy(He).multiply(q.projectionMatrix).multiply(q.matrixWorldInverse)}let P=pe(t().weather,t().clouds,t().wind);const Ie=window.matchMedia("(prefers-reduced-motion: reduce)"),Ge=()=>st.pauseFrom+Math.random()*(st.pauseTo-st.pauseFrom);let wt=-2;function Ke(i){P=Qn(P,pe(t().weather,t().clouds,t().wind),i);const u=X.uniforms;_.uWind.value=P.wind,u.uClouds.value=P.clouds,u.uCloudTime.value+=i*(.4+1.6*P.wind),u.uSunStrength.value*=P.sun,u.uAmbient.value*=P.ambient,u.uWeatherTint.value.setRGB(...P.tint,ct),u.uWet.value=P.wet,u.uSnowCover.value=P.cover<.01?0:P.cover,Kt.uniforms.uAmount.value=P.rain<.005?0:P.rain,Vt.uniforms.uAmount.value=P.snow<.005?0:P.snow;const x=P.lightning>.5&&!Ie.matches;x&&(wt+=i),wt>st.seconds&&(wt=-Ge()),u.uFlash.value=x?Yn(wt):0}const ee=new B(0,0),ne=new bn,Ve=new Sn(new C(0,1,0),-2.4),oe=i=>ee.set(i.clientX/window.innerWidth*2-1,1-i.clientY/window.innerHeight*2);y.addEventListener("pointermove",oe);function $e(i){const{lamp:u,lampStrength:x}=t();if(b.visible=u!=="off",X.uniforms.uLampStrength.value=b.visible?x:0,u==="circle"){const z=i*S.speed;b.position.set(Math.cos(z)*S.radius,S.height+Math.sin(i*1.7)*S.bob,Math.sin(z)*S.radius)}else u==="pointer"&&(ne.setFromCamera(ee,V.camera),ne.ray.intersectPlane(Ve,b.position));X.uniforms.uLampPosition.value.copy(b.position)}const ae=Ln(r,$t),Be=$t.stage.subscribe(i=>H.uniforms.uStage.value=i),Ue=Mn.themeStore.subscribe(()=>H.uniforms.uBackground.value.setStyle(An("--bg"),ct));let{pixel:ie,grass:se}=t();const qe=new kn;let re=0;function le(){re=requestAnimationFrame(le);const i=Math.min(qe.getDelta(),.1),u=_.uTime.value+=i;t().dayRuns&&O.update(Q=>({...Q,hour:(Q.hour+i*Jn)%24}));const x=t().grass!==se;x&&Yt(),(x||t().pixel!==ie)&&Zt(),{pixel:ie,grass:se}=t(),V.update(),Et.update(i),j.update(),Pt(Et.scale),je(t().hour),$e(u);for(const Q of D)Q.visible=t().show.stones;J.uniforms.uFlowers.value=t().show.flowers,J.uniforms.uQuads.value=t().show.quads,Ke(i);const z=Ne();l.overrideMaterial=Jt,r.setRenderTarget(pt),r.render(l,q),l.overrideMaterial=null,r.setRenderTarget(ht),r.render(l,z),Xt(X,ft),Xt(H,null),ae.settle()}return le(),()=>{cancelAnimationFrame(re),window.removeEventListener("resize",Lt),y.removeEventListener("pointermove",oe),Be(),Ue(),ae.dispose(),Et.dispose(),V.dispose(),ue(A,void 0),j.dispose();for(const i of[...h,K.geometry,vt.geometry])i.dispose();for(const i of[ht,ft,pt])i.dispose();Jt.dispose(),ot?.dispose(),r.dispose()}});var L=Ro(),F=M(L);Ze(F,r=>y=r,()=>y);var et=E(F,2);{var nt=r=>{En(r,{get controller(){return p(A)}})};Xe(et,r=>{p(A)&&r(nt)})}T(L),$(n,L),Ut(),a()}var Do=U("<button> </button>"),Wo=U('<label class="row svelte-zlx6kj"><span class="name svelte-zlx6kj"> </span> <input type="range" class="svelte-zlx6kj"/> <span class="value svelte-zlx6kj"> </span></label>'),Ho=U("<button> </button>"),Oo=U("<button> </button>"),No=U(`<div class="settings svelte-zlx6kj"><div class="row weathers svelte-zlx6kj"></div> <!> <div class="row svelte-zlx6kj"><span class="name svelte-zlx6kj">lamp is</span> <!></div> <div class="row svelte-zlx6kj"><span class="name svelte-zlx6kj">show</span> <!></div> <div class="row svelte-zlx6kj"><span class="name svelte-zlx6kj">day</span> <button title="lets the hour run: a day in 30 seconds"> </button> <button class="pixel-button svelte-zlx6kj" title="all settings as at the start">reset</button></div> <p class="credit svelte-zlx6kj"> </p> <p class="credit svelte-zlx6kj">inspired by <a href="https://www.youtube.com/@t3ssel8r" target="_blank" rel="noreferrer">t3ssel8r</a>'s awesome work</p></div>`);function jo(n,e){Bt(e,!1);const t=()=>ke(O,"$WORLD",o),[o,a]=Se(),s=(r,l)=>O.update(h=>({...h,[r]:l}));be();var c=No(),m=M(c);gt(m,5,()=>Me,r=>r.id,(r,l)=>{var h=Do();let k;h.__click=()=>O.update(b=>({...b,weather:p(l).id,clouds:p(l).clouds,wind:p(l).wind}));var D=M(h,!0);T(h),ut(()=>{k=xt(h,1,"pixel-button svelte-zlx6kj",null,k,{selected:t().weather===p(l).id}),G(h,"title",p(l).note),Y(D,p(l).id)}),$(r,h)}),T(m);var d=E(m,2);gt(d,1,()=>Xn,r=>r.key,(r,l)=>{var h=Wo(),k=M(h),D=M(k,!0);T(k);var b=E(k,2);Rn(b),b.__input=at=>s(p(l).key,Number(at.currentTarget.value));var K=E(b,2),ot=M(K,!0);T(K),T(h),ut((at,Pt)=>{G(h,"title",p(l).note),Y(D,p(l).label),G(b,"min",p(l).min),G(b,"max",p(l).max),G(b,"step",p(l).step),Fn(b,t()[p(l).key]),G(b,"aria-valuetext",at),Y(ot,Pt)},[()=>p(l).show(t()[p(l).key]),()=>p(l).show(t()[p(l).key])]),$(r,h)});var v=E(d,2),g=E(M(v),2);gt(g,1,()=>Zn,r=>r.id,(r,l)=>{var h=Ho();let k;h.__click=()=>O.update(b=>({...b,lamp:p(l).id}));var D=M(h,!0);T(h),ut(()=>{k=xt(h,1,"pixel-button svelte-zlx6kj",null,k,{selected:t().lamp===p(l).id}),G(h,"title",p(l).note),Y(D,p(l).id)}),$(r,h)}),T(v);var f=E(v,2),w=E(M(f),2);gt(w,1,()=>Ae,r=>r,(r,l)=>{var h=Oo();let k;h.__click=()=>O.update(b=>({...b,show:{...b.show,[p(l)]:!b.show[p(l)]}}));var D=M(h,!0);T(h),ut(()=>{k=xt(h,1,"pixel-button svelte-zlx6kj",null,k,{selected:t().show[p(l)]}),G(h,"aria-pressed",t().show[p(l)]),G(h,"title",`${t().show[p(l)]?"hide":"show"} the ${p(l)??""}`),Y(D,p(l))}),$(r,h)}),T(f);var S=E(f,2),y=E(M(S),2);let A;y.__click=()=>O.update(r=>({...r,dayRuns:!r.dayRuns}));var L=M(y,!0);T(y);var F=E(y,2);F.__click=()=>O.set({...qt}),T(S);var et=E(S,2),nt=M(et,!0);T(et),Je(2),T(c),ut(()=>{A=xt(y,1,"pixel-button svelte-zlx6kj",null,A,{selected:t().dayRuns}),Y(L,t().dayRuns?"❚❚ runs":"▶ run"),Y(nt,Nn)}),$(n,c),Ut(),a()}zn(["click","input"]);var Io=U('<div class="settings-body svelte-1kiauf0"><!></div>'),Go=U('<main style="margin: 0; padding: 0; overflow: hidden;"><!> <!> <div class="settings-slot svelte-1kiauf0"><!></div></main>');function na(n,e){Bt(e,!1),ye(()=>(document.body.classList.add("no-scroll","over-picture"),()=>document.body.classList.remove("no-scroll","over-picture"))),be();var t=Go(),o=M(t);Fo(o,{});var a=E(o,2);Cn(a,{get bench(){return $t},storageKey:"immersion.pixelworld.panel"});var s=E(a,2),c=M(s);Dn(c,{title:"world",children:(m,d)=>{var v=Io(),g=M(v);jo(g,{}),T(v),$(m,v)},$$slots:{default:!0}}),T(s),T(t),$(n,t),Ut()}export{na as component};
