import{f as we,a as xe}from"../chunks/CS_yHAKg.js";import"../chunks/B33edt9P.js";import{o as be,a as Ie}from"../chunks/BcnUV2js.js";import{M as F,k as f,ai as Ke,p as ye,I as Ye,K as Qe,g as Ce,L as R,j as De,e as Se,i as Pe}from"../chunks/CrHPiG_Z.js";import{i as ze}from"../chunks/B9LT5_lF.js";import{i as Xe}from"../chunks/DONUaTR5.js";import{b as Ze}from"../chunks/VO4hz3dI.js";import{c as Je,l as en,S as nn}from"../chunks/BKWDIr4v.js";import{av as k,c,l as rn,V as l,X as tn,b as ve,a5 as on,$ as M,am as V,aw as H,E as S,ax as me,ay as ge,az as an,aA as ln,P as sn,W as un,M as fe,s as cn,p as dn,A as vn,ar as mn,Y as gn,I as fn,r as hn,a3 as pn,aB as wn,aC as xn,f as bn,aD as yn,B as Cn,L as Dn,d as Sn}from"../chunks/cwHjyFx9.js";import{b as he}from"../chunks/BObYEzq5.js";import{t as Pn,O as zn,V as Ln,c as pe,f as I,a as Tn,b as Mn,d as Nn}from"../chunks/DZssBqP5.js";import{m as Fn}from"../chunks/Dq4GI0ov.js";import{G as kn}from"../chunks/uV1HjWku.js";function G(z){var x=Ke(0);return function(){return arguments.length===1?(F(x,f(x)+1),arguments[0]):(f(x),z())}}const _n=`// fullscreen-quad.vert\r
varying vec2 vUv;\r
\r
void main() {\r
    vUv = uv;\r
    gl_Position = vec4(position.xy, 0.0, 1.0);\r
}`,qn=`precision highp float;

uniform sampler2D uTexColor;        // color render target
uniform sampler2D uTexScrDepth;
uniform sampler2D uTexObjDepth;
uniform sampler2D uTexNormal;

uniform float uCameraNear;
uniform float uCameraFar;

uniform vec2 uResolution;           // screen size
uniform float uOutlineThickness;    // e.g., 1.0..3.0 pixels
uniform float uOutlineStrength;     // intensity of the outline
uniform vec3 uBackground;           // the page background, as the page has it (sRGB): where nothing is drawn
uniform int uStage;                 // what to show: 0 final, 1 colour, 2 normals, 3 object depth, 4 scene depth, 5 outlines (src/lib/pixel/stages.ts)

varying vec2 vUv;

// --------------------------------------------
// depth linearization
// --------------------------------------------
// Converts non-linear depth to linear [0..1]
float linearizeDepth(float depth) {
    float z = depth * 2.0 - 1.0;
    return (2.0 * uCameraNear * uCameraFar) /
           (uCameraFar + uCameraNear - z * (uCameraFar - uCameraNear));
}

// --------------------------------------------
// read normal
// --------------------------------------------
vec3 getNormal(vec2 uv){
    vec3 n = texture2D(uTexNormal, uv).rgb;
    return n * 2.0 - 1.0;
}

// --------------------------------------------
// depth edge detection
// --------------------------------------------
float detectDepthEdge(vec2 uv, vec2 texel){

    float centerDepth = linearizeDepth(texture2D(uTexScrDepth, uv).r);
    float diff = 0.0;
    float d;

    d = linearizeDepth(texture2D(uTexScrDepth, uv + vec2(texel.x,0.0)).r);
    diff = max(diff, abs(centerDepth - d));

    d = linearizeDepth(texture2D(uTexScrDepth, uv - vec2(texel.x,0.0)).r);
    diff = max(diff, abs(centerDepth - d));

    d = linearizeDepth(texture2D(uTexScrDepth, uv + vec2(0.0,texel.y)).r);
    diff = max(diff, abs(centerDepth - d));

    d = linearizeDepth(texture2D(uTexScrDepth, uv - vec2(0.0,texel.y)).r);
    diff = max(diff, abs(centerDepth - d));

    // Apply tolerance
    // todo: uniformize outline tolerance
    if(diff < 1.5) {
        diff = 0.0;
    }

    return diff;
}

// --------------------------------------------
// normal edge detection
// --------------------------------------------
float detectNormalEdge(vec2 uv, vec2 texel){

    vec3 center = getNormal(uv);
    float diff = 0.0;

    vec2 offsets[4];
    offsets[0] = vec2(texel.x,0.0);
    offsets[1] = vec2(-texel.x,0.0);
    offsets[2] = vec2(0.0,texel.y);
    offsets[3] = vec2(0.0,-texel.y);

    for(int i=0;i<4;i++){

        vec2 uvOffset = uv + offsets[i];

       float objectDepth = linearizeDepth(texture2D(uTexObjDepth, vUv).r);
       float sceneDepth  = linearizeDepth(texture2D(uTexScrDepth, vUv).r); 

        // discard outlines where object is fully behind scene
        if(objectDepth - sceneDepth > 0.001){
            continue;
        }

        vec3 n = getNormal(uvOffset);
        diff = max(diff, 1.0 - dot(center,n));
    }

    return diff;
}


void main() {
    //      assign variables
    // -------------------------------------------------------------
    vec4 color = texture2D(uTexColor, vUv);

    vec2 texel = uOutlineThickness / uResolution;

    float depthEdge  = detectDepthEdge(vUv, texel);
    float normalEdge = detectNormalEdge(vUv, texel);

        // Assign colors for edges
    // vec3 depthColor  = vec3(1.0, 0.0, 0.0); // red for depth edges (outer)
    // vec3 normalColor = vec3(0.0, 1.0, 0.0); // green for normal edges (inner)

    // Combine edges: depth outer, normal inner
    // vec3 edgeColor = max(depthEdge * depthColor, normalEdge * normalColor);
    vec3 outlineColor = vec3(1.0); 

    depthEdge  = clamp(depthEdge  * uOutlineStrength, 0.0, .8);
    normalEdge = clamp(normalEdge * uOutlineStrength, 0.0, 1.0);

    float edge = max(depthEdge, normalEdge);


    //      debug finals
    // -------------------------------------------------------------
    //  print color
    // ------------------------------------------
    // gl_FragColor = color;


    //  print obj depth
    // ------------------------------------------
    // float centerObjDepth = linearizeDepth(texture2D(uTexObjDepth, vUv).r);
    // float normalizedDepth = (centerObjDepth - uCameraNear) / (uCameraFar - uCameraNear);
    // normalizedDepth = 1.0 - normalizedDepth;  // invert: closest → white, farthest → black
    // gl_FragColor = vec4(vec3(normalizedDepth), 1.0);
    
    
    //  print screen depth
    // ------------------------------------------
    // float centerDepth = linearizeDepth(texture2D(uTexScrDepth, vUv).r);
    // float normalizedDepth = (centerDepth - uCameraNear) / (uCameraFar - uCameraNear);
    // normalizedDepth = 1.0 - normalizedDepth;  // invert: closest → white, farthest → black
    // gl_FragColor = vec4(vec3(normalizedDepth), 1.0);


    // print obj normals
    // ------------------------------------------
    // // read stored normal (0..1)
    // vec3 normal = texture2D(uTexNormal, vUv).rgb;
    // // decode to [-1..1]
    // normal = normal * 2.0 - 1.0;
    // // visualize: map back to [0..1]
    // normal = normal * 0.5 + 0.5;
    // gl_FragColor = vec4(normal, 1.0);

    // final color
    // ------------------------------------------
    // Blend outline with original color
    // vec3 finalColor = mix(vec3(0.1), edgeColor, edge);
    //      stages: one of the textures this pass reads, or the outline alone
    // -------------------------------------------------------------
    if (uStage == 1) {
        gl_FragColor = vec4(color.rgb, 1.0);
        return;
    }
    if (uStage == 2) {
        gl_FragColor = vec4(texture2D(uTexNormal, vUv).rgb, 1.0);
        return;
    }
    if (uStage == 3 || uStage == 4) {
        float raw = uStage == 3 ? texture2D(uTexObjDepth, vUv).r : texture2D(uTexScrDepth, vUv).r;
        float near = 1.0 - (linearizeDepth(raw) - uCameraNear) / (uCameraFar - uCameraNear);
        gl_FragColor = vec4(vec3(near), 1.0);
        return;
    }
    if (uStage == 5) {
        gl_FragColor = vec4(mix(uBackground, outlineColor, edge), 1.0);
        return;
    }

    // where nothing was drawn (depth at the far end) the page background, as the other pages
    // show it: the colour target is linear and written here unconverted, so the scene's own
    // background colour would come out far too dark (#121212 -> black)
    vec3 base = texture2D(uTexScrDepth, vUv).r >= 1.0 ? uBackground : color.rgb;
    vec3 finalColor = mix(base, outlineColor, edge);
    gl_FragColor = vec4(finalColor, 1.0);
}`,Le=new k({vertexShader:_n,fragmentShader:qn,uniforms:{uTexColor:{value:null},uTexScrDepth:{value:null},uTexObjDepth:{value:null},uTexNormal:{value:null},uCameraFar:{value:null},uCameraNear:{value:null},uResolution:{value:new rn(800,600)},uOutlineThickness:{value:1},uOutlineStrength:{value:1},uBackground:{value:new c(0,0,0)},uStage:{value:0}}}),An=`// precision highp float;\r
\r
varying vec3 vWorldPos;\r
varying vec3 vNormal;\r
\r
void main() {\r
    vNormal = normalize(normalMatrix * normal);\r
    vWorldPos = (modelMatrix * vec4(position,1.0)).xyz;\r
\r
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorldPos,1.0);\r
}`,En=`precision highp float;\r
\r
uniform vec3 uPointLightPos;\r
uniform vec3 uPointLightColor;\r
uniform vec3 uAmbient;\r
uniform vec3 uBaseColor;\r
\r
varying vec3 vWorldPos;\r
varying vec3 vNormal;\r
\r
vec3 quantizeColor(vec3 color, float levels) {\r
    return floor(color * levels) / levels;\r
}\r
\r
void main() {\r
    // variables\r
    // -------------------------------------------------------------\r
    float quantLevels = 5.0;\r
\r
    // lighting parameteres\r
    // -------------------------------------------------------------\r
    vec3 lightDir = normalize(uPointLightPos - vWorldPos);\r
    float diffuse = max(dot(normalize(vNormal), lightDir), 0.0);\r
\r
    // illumination\r
    // -------------------------------------------------------------\r
    vec3 lighting = diffuse * uPointLightColor + uAmbient;\r
\r
\r
    // color quantization\r
    // -------------------------------------------------------------\r
    vec3 qLighting = quantizeColor(lighting, quantLevels);\r
    // fallback if quantized lighting is too low\r
    if(length(qLighting) <= 0.01) {\r
        qLighting = uAmbient;\r
    }\r
    // qLighting = lighting;\r
\r
    // final color\r
    vec3 illumination = uBaseColor * qLighting;\r
\r
    gl_FragColor = vec4(illumination, 1.0);\r
}`,Te=new k({vertexShader:An,fragmentShader:En,transparent:!1,side:2,uniforms:{uMap:{value:null},uTime:{value:0},uPointLightPos:{value:new l(0,10,0)},uPointLightColor:{value:new c(1,1,1)},uAmbient:{value:new c(.1,.1,.1)},uBaseColor:{value:new c(.8,.8,.8)}}}),Un=`varying vec2 vUv;\r
varying vec3 vWorldPos;\r
varying vec3 vNormal;\r
\r
void main() {\r
    // -----------------------------\r
    // pass these to fragment\r
    // -----------------------------\r
    vUv = uv;\r
    vNormal = normalize(mat3(modelMatrix) * normal);\r
    vWorldPos = (modelMatrix * vec4(position, 1.0)).xyz; // world position\r
\r
    // -----------------------------\r
    // apply matrices\r
    // -----------------------------\r
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\r
}\r
\r
`,jn=`// precision highp float\r
uniform vec3 uColor;\r
uniform vec3 uPointLightPos;\r
uniform vec3 uPointLightColor;\r
uniform vec3 uAmbient;\r
uniform sampler2D uMap;\r
\r
varying vec2 vUv;\r
varying vec3 vNormal;\r
varying vec3 vWorldPos;\r
\r
vec3 quantizeColor(vec3 color, float levels) {\r
    return floor(color * levels) / levels;\r
}\r
\r
void main() {\r
\r
    // variables\r
    // ----------------------------------------------------------\r
    float quantizationLevels = 5.0;\r
\r
    // lighting parameters calculation\r
    // ----------------------------------------------------------\r
    vec3    lightDir = normalize(uPointLightPos - vWorldPos);\r
    float   diffuse = max(dot(vNormal, lightDir), 0.0);\r
    vec3    lighting = (diffuse * uPointLightColor + uAmbient);\r
\r
    // sample base color\r
    // ----------------------------------------------------------\r
    vec4    baseColor = texture2D(uMap, vUv);\r
\r
\r
\r
    // quantize lighting\r
    // ----------------------------------------------------------\r
    vec3 qLighting = quantizeColor(lighting, quantizationLevels);\r
    if(length(qLighting) <= 0.05) qLighting = uAmbient;\r
\r
\r
    // calculate illumination\r
    // ----------------------------------------------------------\r
    vec3 illumination = baseColor.xyz * qLighting;\r
    gl_FragColor = vec4(illumination, 1.0);\r
\r
}\r
\r
\r
`,Me=new k({vertexShader:Un,fragmentShader:jn,transparent:!1,side:2,uniforms:{uMap:{value:null},uColor:{value:new c(12238779)},uPointLightPos:{value:new l(0,10,0)},uPointLightColor:{value:new c(1,1,1)},uAmbient:{value:new c(.1,.1,.1)}}}),Gn=`precision highp float;\r
\r
attribute vec3 instancePos;\r
\r
uniform vec3 uPointLightPos;\r
uniform vec3 uPointLightColor;\r
uniform vec3 uAmbient;\r
\r
uniform sampler2D uGroundTex;\r
uniform float uTime;\r
uniform float uGroundHalfSize;\r
\r
varying vec2 vUv;\r
varying vec3 vWorldPos;\r
varying vec3 vNormal;\r
varying vec3 vLeafIllumination;\r
\r
vec3 quantizeColor(vec3 color, float levels) {\r
    return floor(color * levels) / levels;\r
}\r
\r
\r
void main() {\r
\r
    // -------------------------------------------------------------\r
    // billboarding\r
    // -------------------------------------------------------------\r
    // ----- based on camera but ignore pitch (y-axis rotation)\r
    // camera forward direction in world space\r
    vec3 camForward = normalize(vec3(\r
        -viewMatrix[0][2],\r
        -viewMatrix[1][2],\r
        -viewMatrix[2][2]\r
    ));\r
\r
    // remove pitch (ignore Y)\r
    // camForward.y = 0.0;\r
    camForward = normalize(camForward);\r
\r
    // build billboard basis\r
    // vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), camForward));\r
    // vec3 up = vec3(0.0, 1.0, 0.0);\r
\r
\r
    // ----- based on camera\r
    vec3 worldUp = vec3(0.0, 1.0, 0.0);\r
    vec3 right = normalize(cross(worldUp, camForward));\r
    vec3 up = normalize(cross(camForward, right));\r
\r
    // construct vertex\r
    vec3 worldPos =\r
        instancePos +\r
        right * position.x +\r
        up * position.y;\r
\r
    // -------------------------------------------------------------\r
    // pass to fragment directly 1\r
    // -------------------------------------------------------------\r
    vUv = uv;\r
\r
    // -------------------------------------------------------------\r
    // grass sway animation\r
    // -------------------------------------------------------------\r
    float heightMask = vUv.y;          // 0 bottom, 1 top\r
    float windStrength = .02;\r
\r
    float wind =\r
        sin(uTime * 2.0 + instancePos.x * 0.5 + instancePos.z * 0.5)\r
        * windStrength;\r
\r
    worldPos += right * wind * heightMask;\r
\r
    // -------------------------------------------------------------\r
    // pass to fragment directly 2\r
    // -------------------------------------------------------------\r
    // vNormal = normalize(mat3(modelMatrix) * normal);\r
    vNormal = vec3(0.0, 1.0, 0.0);\r
    // vNormal = normalize(cross(right, up));\r
\r
    vWorldPos = worldPos;\r
\r
    // -------------------------------------------------------------\r
    // calculate lighting here as we want uniform color on same leaf\r
    // -------------------------------------------------------------\r
    float groundSize = uGroundHalfSize * 2.0;\r
\r
    // uv\r
    // (0,1) ----------- (1,1)\r
    // |                 |\r
    // |                 |\r
    // |                 |\r
    // (0,0) ----------- (1,0)\r
    vec2 groundUV = (instancePos.xz + uGroundHalfSize) / groundSize;\r
    groundUV.y = 1.0 - groundUV.y;\r
\r
    // sample base color\r
    vec3 baseColor = texture2D(uGroundTex, groundUV).rgb;\r
\r
    float quantizationLevels = 5.0;\r
    vec3 lightDir = normalize(uPointLightPos - instancePos);\r
    float diffuse = max(dot(vNormal, lightDir), 0.0);\r
    vec3 lighting = diffuse * uPointLightColor + uAmbient;\r
\r
    // // quantize lighting\r
    vec3 qLighting = quantizeColor(lighting, quantizationLevels);\r
    if(length(qLighting) <= 0.05) qLighting = uAmbient;\r
\r
    vLeafIllumination = qLighting * baseColor;\r
\r
\r
    // -------------------------------------------------------------\r
    // apply matrices\r
    // -------------------------------------------------------------\r
    gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);\r
}`,Wn=`precision highp float;\r
\r
uniform vec3 uPointLightPos;\r
uniform vec3 uPointLightColor;\r
uniform vec3 uAmbient;\r
\r
uniform sampler2D uMap;\r
\r
varying vec2 vUv;\r
varying vec3 vNormal;\r
varying vec3 vWorldPos;\r
varying vec3 vLeafIllumination;\r
\r
void main() {\r
\r
    // remove transparent zones\r
    // -------------------------------------------------------------\r
    vec4 tex = texture2D(uMap, vUv);\r
    // discard fully transparent pixels\r
    if(tex.a < 0.5) discard;\r
\r
    // final pixel color \r
    // -------------------------------------------------------------\r
    gl_FragColor = vec4(vLeafIllumination, tex.a);\r
\r
}`,Ne=new k({vertexShader:Gn,fragmentShader:Wn,transparent:!1,side:1,uniforms:{uMap:{value:null},uGroundTex:{value:null},uGroundHalfSize:{value:10},uTime:{value:0},uPointLightPos:{value:new l(0,10,0)},uPointLightColor:{value:new c(1,1,1)},uAmbient:{value:new c(.1,.1,.1)},uGrassTint:{value:new c(.4,1,.4)}}}),On=[{id:0,label:"final",note:"pass 4: the scene colour with the outlines, scaled up to the screen"},{id:1,label:"colour",note:"pass 3: the scene colour at pixel resolution, before the outlines"},{id:2,label:"normals",note:"pass 1: the objects’ normals (direction as colour)"},{id:3,label:"object depth",note:"pass 2: the objects’ depth, near white, far black"},{id:4,label:"scene depth",note:"pass 3: the whole scene’s depth, near white, far black"},{id:5,label:"outlines",note:"pass 4: only the outlines, found from the depths and normals"}],Bn=[{id:"post",label:"final pass",note:"outlines: depth edge and normal edge detection, upscaling",material:Le},{id:"objects",label:"objects",note:"point light, color quantization",material:Te},{id:"ground",label:"ground",note:"point light on a ground texture, color quantization",material:Me},{id:"grass",label:"grass",note:"alpha cutout; its light comes per leaf from the vertex shader (color pass from the ground)",material:Ne}],K=Je(On,Bn),$n=`varying vec3 vNormal;\r
void main() {\r
    // view-space normal\r
    vNormal = normalize(normalMatrix * normal); \r
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\r
}`,Rn=`        varying vec3 vNormal;\r
        void main() {\r
            // map from [-1,1] to [0,1] for storage\r
            gl_FragColor = vec4(vNormal * 0.5 + 0.5, 1.0);\r
        }`,Vn=new k({vertexShader:$n,fragmentShader:Rn,side:tn});var N=G(()=>Me),g=G(()=>Ne),P=G(()=>Te),r=G(()=>Le),Hn=we('<div style="position: relative;"><canvas style="display: block; margin: 0; padding: 0; overflow: hidden;"></canvas> <!></div>');function In(z,x){ye(x,!1);let b=R(),y=R(),o,t,a,C={},h=null;console.log("Running in production?",!0),new kn;let _=R();const Fe=Pn.themeStore.subscribe(n=>{F(_,n)});function ke(n){if(h&&o.remove(h),h=n,h){o.add(h);const d=new Sn().setFromObject(h),i=d.getCenter(new l),u=d.getSize(new l),p=Math.max(u.x,u.y,u.z),L=t.fov*(Math.PI/180);let m=Math.abs(p/2*Math.tan(L/2));m*=1.5,t.position.set(i.x,i.y,i.z+m),t.lookAt(i.x,i.y,i.z)}}function Y(){o&&(o.background=new c(pe("--bg")),r().uniforms.uBackground.value.setStyle(pe("--bg"),yn),Ae(f(_)))}function _e(n){return getComputedStyle(document.documentElement).getPropertyValue(n).trim()}function qe(n){return!n||typeof n!="string"?(console.warn(`Invalid color input: "${n}". Defaulting to white.`),"#ffffff"):n.startsWith("#")&&n.length===9?n.substring(0,7):n.startsWith("#")&&n.length===7?n:(console.warn(`Invalid color input: "${n}". Defaulting to white.`),"#ffffff")}function Ae(n){const d=qe(_e("--col"));I.uniforms.uColor.value.set(d)}function q(n,d,i,u){let p;i=="z"?p=[new l(-n,0,0),new l(n,0,0)]:p=[new l(0,0,-n),new l(0,0,n)];const L=new Cn().setFromPoints(p),m=new Dn(L,u);return i=="z"?m.position.z=d:m.position.x=d,m}be(()=>{o=new ve;const n=new bn;Y();const d=2,i=Math.floor(window.innerWidth/d),u=Math.floor(window.innerHeight/d),p=new ve,L=new on(-1,1,1,-1,0,1),m=new M(new V(2,2),r());p.add(m);const v=new H(i,u);v.texture.minFilter=S,v.texture.magFilter=S,v.depthTexture=new me(i,u),v.depthTexture.type=ge,v.depthBuffer=!0;const w=new H(i,u);w.texture.minFilter=S,w.texture.magFilter=S,w.depthTexture=new me(i,u),w.depthTexture.type=ge,w.depthBuffer=!0;const D=new H(i,u);D.texture.minFilter=S,D.texture.magFilter=S,D.texture.format=an,D.texture.type=ln,t=new sn(75,window.innerWidth/window.innerHeight,.1,100),r(r().uniforms.uTexColor.value=v.texture),r(r().uniforms.uTexScrDepth.value=v.depthTexture),r(r().uniforms.uTexObjDepth.value=w.depthTexture),r(r().uniforms.uCameraNear.value=t.near),r(r().uniforms.uCameraFar.value=t.far),r().uniforms.uResolution.value.set(window.innerWidth,window.innerHeight),r(r().uniforms.uOutlineThickness.value=.6),r(r().uniforms.uOutlineStrength.value=.5),a=new un({canvas:f(b),antialias:!0}),a.setSize(window.innerWidth,window.innerHeight);const X=new zn(t,a.domElement);t.position.set(0,8,16),t.lookAt(0,2,0);const Z=()=>{a.setSize(window.innerWidth,window.innerHeight),t.aspect=window.innerWidth/window.innerHeight,t.updateProjectionMatrix()};window.addEventListener("resize",Z);for(let e=-10;e<10;e++)e!=0&&(o.add(q(10,e,"x",I)),o.add(q(10,e,"z",I)));o.add(q(10,0,"z",Tn)),o.add(q(10,0,"x",Mn)),new fe({color:8947848,roughness:.5,metalness:0});const J=new cn,ee=J.load(`${he}/textures/grassblades02-alpha-128.png`),ne=J.load(`${he}/textures/heightmap03-1k.png`);ee.anisotropy=a.capabilities.getMaxAnisotropy(),g(g().uniforms.uMap.value=ee),g(g().uniforms.uGroundTex.value=ne),N(N().uniforms.uMap.value=ne);const s=new dn(16777215,2,30);s.position.set(3,3,0),s.intensity=12,o.add(s);const je=new vn(16777215,.1);o.add(je);const Ge=new M(new mn(.1,8,8),new gn({color:16777215}));s.add(Ge);const We=new V(20,20,1,1),A=new M(We,N());A.rotation.x=-Math.PI/2,A.position.y=0,A.layers.set(0),o.add(A);const O=.6,Oe=new V(O,O),re=20,te=2800,oe=[];for(let e=0;e<te;e++){const T=(Math.random()-.5)*re,He=(Math.random()-.5)*re;oe.push(new l(T,O/6,He))}const E=new fn(Oe,g(),te),ae=[];oe.forEach((e,T)=>{ae.push(e.x,e.y,e.z)}),E.geometry.setAttribute("instancePos",new hn(new Float32Array(ae),3)),E.geometry.getAttribute("instancePos").needsUpdate=!0,E.layers.set(0),o.add(E);const U=new pn;o.add(U),new fe({color:11184810,roughness:.4,metalness:.1});const B=new M(new wn(1,1,1),P());B.position.set(-2,.5,0),B.rotateY(64),U.add(B);const ie=new M(new xn(.6,.6,1.5,32),P());ie.position.set(0,.75,-2),U.add(ie),U.traverse(e=>{e.layers.set(1)});const j=.1;function Be(){if(C.w&&t.position.add(t.getWorldDirection(new l).multiplyScalar(j)),C.s&&t.position.add(t.getWorldDirection(new l).multiplyScalar(-j)),C.a){const e=new l(-1,0,0);e.applyQuaternion(t.quaternion),t.position.add(e.multiplyScalar(j))}if(C.d){const e=new l(1,0,0);e.applyQuaternion(t.quaternion),t.position.add(e.multiplyScalar(j))}}const $e=e=>!!e.target?.closest?.('input, textarea, select, [contenteditable="true"]'),le=e=>{$e(e)||(C[e.key.toLowerCase()]=!0)},se=e=>C[e.key.toLowerCase()]=!1;window.addEventListener("keydown",le),window.addEventListener("keyup",se);const ue=en(a,K),Re=K.stage.subscribe(e=>r(r().uniforms.uStage.value=e)),$=new Ln(t,X);F(y,$);let ce=0;function de(){const e=n.getElapsedTime();ce=requestAnimationFrame(de),N().uniforms.uPointLightPos.value.copy(s.position),N().uniforms.uPointLightColor.value.copy(s.color),g().uniforms.uPointLightPos.value.copy(s.position),g().uniforms.uPointLightColor.value.copy(s.color),g(g().uniforms.uTime.value=n.getElapsedTime()),P().uniforms.uPointLightPos.value.copy(s.position),P().uniforms.uPointLightColor.value.copy(s.color),P(P().uniforms.uTime.value=n.getElapsedTime());const T=3;s.position.x=Math.cos(e)*T,s.position.z=Math.sin(e)*T,s.position.y=3+Math.sin(e*1),o.overrideMaterial=Vn,t.layers.disableAll(),t.layers.enable(1),a.setRenderTarget(D),a.setViewport(0,0,i,u),a.clear(),a.render(o,t),a.setRenderTarget(w),a.clear(),a.render(o,t),o.overrideMaterial=null,t.layers.enableAll(),a.setRenderTarget(v),a.clear(),a.render(o,t),r(r().uniforms.uTexNormal.value=D.texture),r(r().uniforms.uTexObjDepth.value=w.depthTexture),r(r().uniforms.uTexColor.value=v.texture),r(r().uniforms.uTexScrDepth.value=v.depthTexture),m.material=r(),a.setRenderTarget(null),a.setViewport(0,0,window.innerWidth,window.innerHeight),a.render(p,L),ue.settle(),$.update(),X.update(),Be()}de();const Ve=Fn.subscribe(ke);return()=>{cancelAnimationFrame(ce),$.dispose(),F(y,void 0),window.removeEventListener("resize",Z),window.removeEventListener("keydown",le),window.removeEventListener("keyup",se),Ve(),Fe(),Re(),ue.dispose(),h&&o.remove(h),a.dispose()}}),Ie(()=>{}),Ye(()=>f(_),()=>{typeof window<"u"&&f(_)&&Y()}),Qe(),ze();var W=Hn(),Q=De(W);Ze(Q,n=>F(b,n),()=>f(b));var Ee=Se(Q,2);{var Ue=n=>{Nn(n,{get controller(){return f(y)}})};Xe(Ee,n=>{f(y)&&n(Ue)})}Pe(W),xe(z,W),Ce()}var Kn=we('<main style="margin: 0; padding: 0; overflow: hidden;"><!> <!></main>');function ur(z,x){ye(x,!1),be(()=>(document.body.classList.add("no-scroll"),()=>document.body.classList.remove("no-scroll"))),ze();var b=Kn(),y=De(b);In(y,{});var o=Se(y,2);nn(o,{get bench(){return K},storageKey:"immersion.pixel.panel"}),Pe(b),xe(z,b),Ce()}export{ur as component};
