(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,11802,a=>{"use strict";var b=a.i(90072),c=a.i(23490),d=a.i(60476),e=a.i(75053),f=a.i(66681),g=a.i(21664),h=a.i(51014),i=a.i(33834),j=a.i(64728),k=a.i(10643);let l=`
uniform float uShift, uCut, uGrow;
varying vec3 vWorld, vOwn, vFlat;
#ifdef BAKED
attribute vec3 _light;
varying vec2 vLight;
#endif
#ifdef TONED
attribute vec3 _tone;
varying vec3 vTone;
#endif
#ifdef USE_INSTANCING
attribute vec3 tone;
varying vec3 vTone;
#endif
void main() {
  mat4 model = modelMatrix;
  #ifdef USE_INSTANCING
    model = modelMatrix * instanceMatrix;
    vTone = tone;
  #endif
  vec4 own = model * vec4(position, 1.0);
  #ifdef BAKED
    vLight = _light.xy * _light.xy;
  #endif
  #ifdef TONED
    vTone = _tone * _tone;
  #endif
  #ifdef HEAP
    own.xz = mix(HEAP.xy, own.xz, mix(0.35, 1.0, uGrow));
    own.y = own.y * uGrow - 0.0006 * (1.0 - uGrow);
  #endif
  vOwn = own.xyz;
  vWorld = own.xyz + vec3(uShift, 0.0, 0.0);
  vFlat = mat3(model) * normal;
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  // Обрезки плёнки и песчинки появляются целиком, когда до них доходит срез.
  #ifdef TONED
    if (max(0.09 + _light.z * 0.15, 0.104) > uCut) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
  #endif
  #ifdef USE_INSTANCING
    if (model[3].x > uCut) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
  #endif
}`,m=`
${f.M}
uniform float uCut;
varying vec3 vOwn, vFlat;
vec3 toLinear(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
/** Свет неба для этой грани; share — какая его часть доходит до точки. */
vec3 dim(vec3 n, float share) { vec3 s = skyAt(n); return s / luma(s) * share; }`,n=`
${m}
uniform sampler2D uSand, uSandRelief;
varying vec2 vLight;
/** Плитка фактуры 100 мм, высота песчинок до 1,1 мм. */
vec3 side(vec2 p, out vec2 slope) {
  vec2 uv = p / 0.1;
  const float s = 1.0 / 576.0;
  slope = 3.17 * vec2(
    texture2D(uSandRelief, uv + vec2(s, 0.0), -0.7).r - texture2D(uSandRelief, uv - vec2(s, 0.0), -0.7).r,
    texture2D(uSandRelief, uv + vec2(0.0, s), -0.7).r - texture2D(uSandRelief, uv - vec2(0.0, s), -0.7).r);
  return toLinear(texture2D(uSand, uv, -0.4).rgb);
}
void main() {
  if (vOwn.x > uCut + (texture2D(uSandRelief, vOwn.zy / 0.05).r - 0.5) * 0.007) discard;
  #ifdef SHADOW
    gl_FragColor = vec4(1.0);
  #else
    // Изнанка видна только в срезе: рисуем её как ровный торец.
    vec3 g = gl_FrontFacing ? normalize(vFlat) : vec3(1.0, 0.0, 0.0);
    vec3 w = pow(abs(g), vec3(6.0));
    w /= w.x + w.y + w.z;
    vec3 albedo = vec3(0.0), lean = vec3(0.0);
    vec2 slope;
    if (w.x > 0.02) { albedo += w.x * side(vOwn.zy, slope); lean += w.x * vec3(0.0, slope.y, slope.x); }
    if (w.y > 0.02) { albedo += w.y * side(vOwn.xz, slope); lean += w.y * vec3(slope.x, 0.0, slope.y); }
    if (w.z > 0.02) { albedo += w.z * side(vOwn.xy, slope); lean += w.z * vec3(slope.x, slope.y, 0.0); }
    vec3 n = normalize(g - lean + g * dot(lean, g));
    float share = gl_FrontFacing ? vLight.x : 0.22;
    gl_FragColor = vec4(lit(albedo, 0.88, 0.0, n, g, dim(g, share), vec4(0.0)), 1.0);
  #endif
}`,o=`
${m}
varying vec2 vLight;
varying vec3 vTone;
void main() {
  #ifdef SHADOW
    gl_FragColor = vec4(1.0);
  #else
    vec3 g = normalize(vFlat);
    bool front = dot(g, cameraPosition - vWorld) > 0.0;
    vec3 n = front ? g : -g;
    vec2 share = front ? vLight : vLight.yx;
    vec3 color = lit(vTone * 0.7, 0.34, 0.0, n, n, dim(n, share.x), vec4(0.0));
    float behind = max(dot(-n, uSun), 0.0);
    vec3 through = dim(-n, share.y);
    if (behind > 0.0) through += uSunColor * behind * sunAt(vWorld, -n);
    gl_FragColor = vec4(color + vTone * through * 0.36, 1.0);
  #endif
}`,p=`
${m}
${k.u}
${k.G}
void main() {
  if (vOwn.x < uCut) discard;
  #ifdef SHADOW
    gl_FragColor = vec4(1.0);
  #else
    vec3 g = normalize(vFlat);
    bool face = g.y > 0.38;
    vec3 p = vOwn * 1000.0;
    float w = face ? -p.z : p.y - 19.0 - sign(p.z) * 20.0;
    vec2 uv = vec2((p.x + 420.0) / 2048.0 + 0.26, ((face ? 51.0 : 357.0) - clamp(w, -50.4, 50.4)) / 408.0);
    const vec3 t = vec3(1.0, 0.0, 0.0);
    vec2 slope = grain(uv);
    vec3 n = normalize(g - slope.x * t - slope.y * cross(g, t));
    float tone = toneAt(uv);
    vec3 ambient = skyAt(g) * mix(0.7, 1.0, smoothstep(0.0, 0.02, vOwn.y));
    gl_FragColor = vec4(lit(uColor * tone, roughAt(tone), 0.0, n, g, ambient, vec4(0.0)), 1.0);
  #endif
}`,q=`
${m}
uniform sampler2D uSection;
void main() {
  vec3 n = normalize(vFlat);
  vec3 albedo = toLinear(texture2D(uSection, vec2(0.5 - vWorld.z / 0.088, 1.0 - vWorld.y / 0.038), -0.5).rgb);
  vec3 ambient = skyAt(n) * mix(0.75, 1.0, smoothstep(0.0, 0.02, vWorld.y));
  gl_FragColor = vec4(lit(albedo, 0.55, 0.0, n, n, ambient, vec4(0.0)), 1.0);
}`,r=`
${m}
uniform sampler2D uPowder;
uniform vec3 uColor;
#ifdef BAKED
varying vec2 vLight;
#endif
void main() {
  #ifdef SHADOW
    gl_FragColor = vec4(1.0);
  #else
    vec3 g = normalize(vFlat);
    vec2 uv = vOwn.xz / 0.06;
    const float s = 1.0 / 384.0;
    vec2 slope = 5.1 * vec2(
      texture2D(uPowder, uv + vec2(s, 0.0)).r - texture2D(uPowder, uv - vec2(s, 0.0)).r,
      texture2D(uPowder, uv + vec2(0.0, s)).r - texture2D(uPowder, uv - vec2(0.0, s)).r);
    vec3 n = normalize(g - vec3(slope.x, 0.0, slope.y));
    #ifdef BAKED
      float share = vLight.x;
    #else
      float share = 0.4;
    #endif
    gl_FragColor = vec4(lit(uColor, 0.95, 0.0, n, g, dim(g, share), vec4(0.0)), 1.0);
  #endif
}`,s=`
${m}
varying vec3 vTone;
void main() {
  #ifdef SHADOW
    gl_FragColor = vec4(1.0);
  #else
    vec3 n = normalize(vFlat);
    gl_FragColor = vec4(lit(vTone, 0.6, 0.0, n, n, skyAt(n) * 0.8, vec4(0.0)), 1.0);
  #endif
}`,t=`
varying vec3 vOwn;
uniform float uCut;
void main() {
  if (vOwn.x > uCut - 0.012) discard;
  gl_FragColor = vec4(0.03, 0.034, 0.038, 1.0);
}`,u=`
${m}
uniform sampler2D uStone, uFloor;
uniform vec3 uColor;
/** Насколько отошёл песок и насколько появилась плёнка. */
uniform vec2 uApart;
void main() {
  vec2 p = vWorld.xz;
  float stone = pow(texture2D(uStone, p / 0.6).r * 1.6, 1.4286);
  vec3 albedo = uColor * stone * mix(1.0, 0.42, smoothstep(0.22, 1.1, distance(p, vec2(0.04, 0.03))));
  // Запечённый свет вокруг предметов: участок 800 x 480 мм, два состояния друг под другом.
  vec2 near = vec2((p.x + 0.36) / 0.8, (p.y + 0.21) / 0.48);
  vec2 inset = smoothstep(vec2(0.0), vec2(0.06), near) * smoothstep(vec2(0.0), vec2(0.06), 1.0 - near);
  vec2 q = vec2(clamp(near.x, 0.002, 0.998), clamp(near.y, 0.002, 0.998) * 0.5);
  float apart = mix(uApart.x, uApart.y, smoothstep(0.07, 0.1, p.x));
  vec3 close = baked(mix(texture2D(uFloor, q).rgb, texture2D(uFloor, q + vec2(0.0, 0.5)).rgb, apart));
  vec3 ambient = mix(vec3(0.43, 0.48, 0.567), close, inset.x * inset.y);
  const vec3 n = vec3(0.0, 1.0, 0.0);
  gl_FragColor = vec4(lit(albedo, 0.74, 0.0, n, n, ambient, vec4(0.0)), 1.0);
}`,v="/ecomaf-demo/models/composite/",w={azimuth:-86,height:37,center:new b.cE(0,.02,.03),reach:.3,search:.012,sky:[[1.1771,1.2961,1.482],[.2871,.3242,.39],[.3123,.3316,.3509],[-.3914,-.4114,-.4295],[-.0732,-.08,-.0873],[.0705,.0763,.0825],[.0132,.014,.0133],[-.1099,-.1166,-.1226],[.0753,.0777,.0773]]},[x,y,z]=[-.2,.1,.2],[A,B]=[.088,.038],C={x:.158,z:.188,radius:.03,height:.015},D=a=>[[a-.004,8e-4,.09],[a+.004,8e-4,.086-.004]],E=(a,b)=>[[[a-.006,8e-4,.086],[b+.006,8e-4,.086]],D(a),D(b),[[a,8e-4,.062],[a,8e-4,.092]],[[b,8e-4,.062],[b,8e-4,.092]]],F={sand:{lines:E(x-.052,y-.052),label:new b.cE((x+y)/2-.052,8e-4,.086)},film:{lines:E(y,z),label:new b.cE((y+z)/2,8e-4,.086)},pigment:{lines:[[[C.x,8e-4,C.z+.036],[C.x,8e-4,C.z+.052]]],label:new b.cE(C.x,8e-4,C.z+.052)}},G=[{at:j.Q.sand[0],x:0,z:0,zoom:1},{at:j.Q.sand[1],x:-.085,z:.02,zoom:1.3},{at:j.Q.film[0],x:-.085,z:.02,zoom:1.3},{at:j.Q.film[1],x:.06,z:.02,zoom:1.14},{at:j.Q.pigment[0],x:.06,z:.02,zoom:1.14},{at:j.Q.pigment[1],x:-.005,z:.055,zoom:.96,whole:!0},{at:j.Q.press[0],x:-.005,z:.055,zoom:.96,whole:!0},{at:j.Q.press[1],x:0,z:0,zoom:1}],H=-38*Math.PI/180,I=27*Math.PI/180,J=(a,c)=>new b.pY(new b.Ow(a.map(([a,d])=>new b.wq(-a*c,d)))).rotateY(c*Math.PI/2);function K(a,c,e,f){let g=(0,d.I)(c),h=Math.round(a),i=new b.YJ(new b.Pg(1,0),void 0,h),j=new Float32Array(3*h),k=f.map(a=>new b.Es(a)),l=new b.nd,m=new b.as;for(let a=0;a<h;a++){let{x:c,z:d,radius:f}=e(g);m.set(g()-.5,g()-.5,g()-.5,g()).normalize(),l.compose(new b.cE(c,.75*f,d),m,new b.cE(f,f*(.75+.4*g()),f)),i.setMatrixAt(a,l),k[Math.floor(g()*k.length)].clone().multiplyScalar(.8+.35*g()).toArray(j,3*a)}return i.geometry.setAttribute("tone",new b.VZ(j,3)),i}let L=a=>-Math.log(1-a()),M=a=>Math.exp((a()+a()+a()-1.5)*.8);a.s(["CompositeScene",0,class a{options;studio;daylight;motion;bar;raw;lines;shown;view;progress;target;turned;speed;drag;pose;static async create(d){var g,j,k;let m,y,z,A,B=async(a,b)=>Object.fromEntries(await Promise.all(Object.keys(b).map(async c=>[c,await (0,h.f)(`${a}${c}.webp`,b[c])]))),[D,E,F]=await Promise.all([new c.f().loadAsync(`${v}composite.glb`),B(v,{sand:{repeat:!0},"sand-relief":{repeat:!0},cut:{},powder:{repeat:!0},floor:{mipmaps:!1},sky:{mipmaps:!1}}),B("/ecomaf-demo/models/bench/",{relief:{},slat:{},paving:{repeat:!0}})]);await (0,e.f)();let G=new i.f(d.canvas),H=new f.L(w,E.sky,G.tick),I={cut:{value:x},sandShift:{value:0},grow:{value:0},apart:{value:new b.wq}},J=(g={...E,...F},j=H.uniforms,k=[C.x,C.z],m={value:0},y=(a,c,d={},e={})=>{let f={...j,uCut:I.cut,uShift:m,uGrow:I.grow,...c};return{material:new b.Zg({vertexShader:l,fragmentShader:a,uniforms:f,defines:d,...e}),shadow:new b.Zg({vertexShader:l,fragmentShader:a,uniforms:f,defines:{...d,SHADOW:""},colorWrite:!1,...e})}},z=`vec3(${k[0].toFixed(4)}, ${k[1].toFixed(4)}, 0.0)`,A={value:new b.Es("#53382e")},{sand:y(n,{uShift:I.sandShift,uSand:{value:g.sand},uSandRelief:{value:g["sand-relief"]}},{BAKED:""},{side:b.Vs}),film:y(o,{},{BAKED:"",TONED:""},{side:b.Vs}),pigment:y(r,{uPowder:{value:g.powder},uColor:A},{BAKED:"",HEAP:z}),specks:y(r,{uPowder:{value:g.powder},uColor:A,uCut:{value:9}},{HEAP:z}),grains:y(s,{uShift:I.sandShift}),bar:y(p,{uRelief:{value:g.relief},uTone:{value:g.slat},uColor:{value:new b.Es("#7a5243")}}),cut:y(q,{uSection:{value:g.cut}}),fill:y(t,{}),table:y(u,{uStone:{value:g.paving},uFloor:{value:g.floor},uApart:I.apart,uColor:{value:new b.Es("#4a4d4b")}})});await (0,e.f)();let K=new a(d,G,H,I,J,Object.fromEntries(D.scene.children.map(a=>[a.name,a])));return await G.run({frame:K.frame,resize:K.resize}),K}constructor(a,c,e,h,i,k){var l;let m,n,o,p,q,r,s;this.options=a,this.studio=c,this.daylight=e,this.motion=h,this.bar=new b.C9,this.lines=j.r.map(a=>({name:a,...(0,g.f)(F[a].lines,"#e8ece9")})),this.shown={sand:0,film:0,pigment:0},this.progress=0,this.target=0,this.turned=0,this.speed=0,this.drag=null,this.pose="",this.frame=a=>{let b=!1;return this.progress!==this.target&&(this.progress=3e-4>Math.abs(this.target-this.progress)?this.target:(0,d.n)(this.progress,this.target,9,a),b=!0),null===this.drag&&this.speed&&(this.turned+=this.speed*a,this.speed=.01>Math.abs(this.speed)?0:this.speed*Math.exp(-(4.5*a)),b=!0),this.place(),this.aim(),this.report(),b||null!==this.drag},this.resize=(a,b)=>{for(let{resize:c}of(this.view=this.options.view(a,b),this.lines))c(a,b)},this.view=a.view(1440,800),c.scene.background=null,c.renderer.setClearColor(new b.Es("#161918"));let t=(a,{material:b,shadow:c},d=!0)=>(a.material=b,a.userData.shadow=c,a.frustumCulled=!1,d&&a.layers.enable(f.m),a),{x:u,z:v}=C,w=a.light?.5:1;this.raw={sand:[t(k.sand,i.sand),t(K(1900*w,5,a=>{let b=a(),c=(.005+.009*L(a)*(1+.8*a()))*(b<.42||b>.72&&b<.9?1:-1),d=a(),e=b<.72;return{x:e?x+(y-x)*d:c>0?x-c:y-c,z:e?c>0?A/2+c:-A/2+c:(d-.5)*A,radius:3e-4*M(a)}},["#d9c7a2","#cdb283","#c09c67","#e8dfcb","#b9b0a0","#a9825a","#d9c7a2","#6a5d50"]),i.grains)],film:[t(k.film,i.film),t(new b.kE(new b.kG(.084,.03,.072).translate(.15,.0155,0)),i.fill)],pigment:[t(k.pigment,i.pigment),t((m=520*w,n=u,o=v,K(m,8,a=>{let b=a()*Math.PI*2,c=1.05*C.radius+.0055*L(a);return{x:n+Math.cos(b)*c,z:o+Math.sin(b)*c,radius:26e-5*M(a)}},["#53382e"])),i.specks)]};let D=function(){let a=[],b=(b,c,d,e)=>{for(let f=0;f<=6;f++){let g=Math.PI/2*(e+f/6);a.push([b+d*Math.cos(g),c+d*Math.sin(g),Math.cos(g),Math.sin(g)])}},[c,d]=[A/2,B];return b(c-.006,d-.006,.006,0),b(-c+.006,d-.006,.006,1),b(-c+.0045,.0045,.0045,2),b(c-.0045,.0045,.0045,3),a}();this.bar.add(t(new b.kE((p=[],q=[],r=[],(l=D).forEach(([a,b,c,d],e)=>{p.push(x,b,a,z,b,a),q.push(0,d,c,0,d,c);let f=2*e,g=(e+1)%l.length*2;r.push(f,f+1,g+1,f,g+1,g)}),(s=new b.ld).setAttribute("position",new b.f5(new Float32Array(p),3)),s.setAttribute("normal",new b.f5(new Float32Array(q),3)),s.setIndex(r),s)),i.bar),t(new b.kE(J(D,-1)),i.cut,!1),t(new b.kE(J(D,1).translate(z,0,0)),i.cut,!1));let E=t(new b.kE(new b.CQ(6,6).rotateX(-Math.PI/2)),i.table,!1);c.scene.add(E,this.bar,...Object.values(this.raw).flat(),...this.lines.map(({lines:a})=>a))}frame;place(){let a=this.progress,b=([b,c])=>(0,d.O)((a-b)/(c-b)),c=b(j.Q.press),{cut:e,sandShift:f,grow:g,apart:h}=this.motion;e.value=c>0?z+.01+(x-z-.02)*(0,d.k)(c):x+(y-x)*(0,d.k)(b(j.Q.sand))+(z+.01-y)*(0,d.k)(b(j.Q.film));let i=1-(0,d.k)(2.6*c);f.value=-.052*(0,d.k)(b(j.Q.sand))*i,g.value=(0,d.k)(b(j.Q.pigment))*i,h.value.set((0,d.k)(b(j.Q.sand))*i,(0,d.k)(b(j.Q.film))*i);let k=1-(0,d.k)(6*c);for(let{name:a,fade:c}of(this.shown.sand=(0,d.k)((b(j.Q.sand)-.8)*5)*k,this.shown.film=(0,d.k)((b(j.Q.film)-.8)*5)*k,this.shown.pigment=(0,d.k)((b(j.Q.pigment)-.7)*4)*k,this.view.narrow&&(this.shown.film*=1-(0,d.k)(2*b(j.Q.pigment))),this.lines))c(.8*this.shown[a]);let l=[e,f,g].map(({value:a})=>a.toFixed(5)).join();if(l===this.pose)return;this.pose=l;let[,m]=this.bar.children;for(let a of(m.position.x=Math.max(e.value,x),this.bar.visible=e.value<z,this.raw.sand))a.visible=e.value>x;for(let a of this.raw.film)a.visible=e.value>y+.002;for(let a of this.raw.pigment)a.visible=g.value>.004;this.studio.scene.updateMatrixWorld(),this.daylight.cast(this.studio.renderer,this.studio.scene)}aim(){let{camera:a,shift:b}=this.studio,c=G.findIndex(({at:a})=>a>this.progress),e=G[c<0?G.length-1:c],f=G[c<0?G.length-1:Math.max(c-1,0)],g=e===f?0:(0,d.k)((this.progress-f.at)/(e.at-f.at)),h=a=>f[a]+(e[a]-f[a])*g,[i,j]=[f,e].map(({zoom:a,whole:b})=>b&&this.view.narrow?.79:a),k=H+this.turned;a.fov=360*Math.atan(Math.tan(this.view.fov*Math.PI/360)/(i+(j-i)*g))/Math.PI,a.position.set(h("x")+Math.sin(k)*Math.cos(I)*1.6,.012+1.6*Math.sin(I),h("z")+Math.cos(k)*Math.cos(I)*1.6),a.rotation.set(-I,k,0,"YXZ"),a.updateMatrixWorld(),b.set(this.view.x,this.view.y)}onCanvas(a){let{camera:b,shift:c}=this.studio,{x:d,y:e,z:f}=a.clone().applyMatrix4(b.matrixWorldInverse),g=1/Math.tan(b.fov*Math.PI/360);return this.studio.project(-(d/f)*(g/b.aspect)+c.x,-(e/f)*g+c.y)}report(){this.options.onAnchors({sand:this.onCanvas(F.sand.label),film:this.onCanvas(F.film.label),pigment:this.onCanvas(F.pigment.label)},this.shown)}resize;setProgress(a,b=!1){this.target=(0,d.O)(a),b&&(this.progress=this.target),this.studio.invalidate()}pick(a,c){let{camera:d,shift:e,width:f,height:g}=this.studio,h=Math.tan(d.fov*Math.PI/360),i=new b.cE((a/f*2-1-e.x)*h*d.aspect,(1-c/g*2-e.y)*h,-1).transformDirection(d.matrixWorld),k=new b.Wk(d.position,i),l=this.motion.cut.value,m={sand:l>x+.05?new b.VQ(new b.cE(x-.052,0,-A/2),new b.cE(Math.min(l,y)-.052,B,A/2)):null,film:l>z?new b.VQ(new b.cE(y,0,-A/2),new b.cE(z,B,A/2)):null,pigment:this.motion.grow.value>.8?new b.VQ(new b.cE(C.x-C.radius,0,C.z-C.radius),new b.cE(C.x+C.radius,C.height,C.z+C.radius)):null},n=null,o=1/0;for(let a of j.r){let c=m[a]&&k.intersectBox(m[a],new b.cE);!c||c.distanceTo(k.origin)>=o||(o=c.distanceTo(k.origin),n=a)}return n}dragStart(a){this.drag=a,this.speed=0}dragMove(a){if(null===this.drag)return;let b=-((a-this.drag)/Math.max(this.studio.width,500)*3.6);this.turned+=b,this.speed=.6*this.speed+60*b*.4,this.drag=a,this.studio.invalidate()}dragEnd(){this.drag=null,this.studio.invalidate()}dispose(){this.daylight.dispose(),this.studio.dispose()}}],11802)}]);