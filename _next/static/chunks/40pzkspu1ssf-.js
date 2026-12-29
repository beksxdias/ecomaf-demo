(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,2765,a=>{"use strict";var b=a.i(90072),c=a.i(23490),d=a.i(75053),e=a.i(66681),f=a.i(21664),g=a.i(51014),h=a.i(33834),i=a.i(10643);let j=`
attribute vec2 uv1;
#ifdef CAST
attribute vec2 uv2;
varying vec2 vCast;
#endif
#ifdef USE_INSTANCING
attribute vec2 spot;
#endif
varying vec2 vUv, vSpot;
varying vec3 vWorld, vFlat;
void main() {
  mat4 model = modelMatrix;
  vSpot = uv1;
  #ifdef USE_INSTANCING
    model = modelMatrix * instanceMatrix;
    vSpot = spot;
  #endif
  #ifdef CAST
    vCast = uv2 * 10.0 - 2.0;
  #endif
  vec4 world = model * vec4(position, 1.0);
  vUv = uv;
  vWorld = world.xyz;
  vFlat = mat3(model) * normal;
  gl_Position = projectionMatrix * viewMatrix * world;
}`,k=`
${e.M}
${i.u}
varying vec2 vUv, vSpot;
varying vec3 vFlat;
uniform sampler2D uLightMap;
/** 0 — скамья собрана, 1 — разобрана: для каждого состояния свой запечённый свет. */
uniform float uSpread;

vec3 ambientAt(vec2 spot) {
  vec3 together = texture2D(uLightMap, vec2(spot.x, spot.y * 0.5)).rgb;
  vec3 apart = texture2D(uLightMap, vec2(spot.x, spot.y * 0.5 + 0.5)).rgb;
  return baked(mix(together, apart, uSpread));
}`,l=`
${k}
${i.G}
uniform float uShade, uFlip;

/** В сиденье отражается спинка, а не стена за ней. */
vec4 backrest(vec3 g) {
  const vec3 face = vec3(0.0, 0.534, 0.845);
  vec3 r = reflect(normalize(vWorld - cameraPosition), g);
  float toward = dot(r, face);
  if (g.y < 0.7 || toward > -0.01) return vec4(0.0);
  vec3 p = vWorld - vec3(0.0, 0.527, -0.133);
  vec3 hit = p - r * dot(p, face) / toward;
  float up = dot(hit, vec3(0.0, 0.845, -0.534));
  float share = smoothstep(-0.12, 0.0, up) * (1.0 - smoothstep(0.24, 0.42, up)) * (1.0 - smoothstep(0.94, 1.12, abs(hit.x)));
  return vec4(uColor * (uSunColor * max(dot(face, uSun), 0.0) + 0.6), share * 0.85 * (1.0 - uSpread));
}

void main() {
  vec3 g = normalize(vFlat);
  vec3 t = normalize(vec3(1.0 - 2.0 * uFlip, 0.0, 0.0) - g * g.x * (1.0 - 2.0 * uFlip));
  vec2 slope = grain(vUv);
  vec3 n = normalize(g - slope.x * t - slope.y * cross(g, t));
  float tone = toneAt(vUv) * uShade;
  gl_FragColor = vec4(lit(uColor * tone, roughAt(tone), 0.0, n, g, ambientAt(vSpot), backrest(g)), 1.0);
}`,m=`
${k}
uniform sampler2D uTone, uCastRelief;
uniform vec3 uColor;
varying vec2 vCast;
void main() {
  vec3 g = normalize(vFlat);
  bool side = abs(g.x) > 0.6;
  vec3 b = side ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  vec3 t = side ? vec3(0.0, 0.0, -sign(g.x)) : normalize(cross(g, b));
  vec2 p = vec2(vCast.x, -vCast.y);
  const float s = 1.0 / 1024.0;
  vec2 slope = vec2(
    texture2D(uCastRelief, p + vec2(s, 0.0)).r - texture2D(uCastRelief, p - vec2(s, 0.0)).r,
    texture2D(uCastRelief, p - vec2(0.0, s)).r - texture2D(uCastRelief, p + vec2(0.0, s)).r) * 2.73;
  if (!side) slope += grain(vUv) * 0.55;
  vec3 n = normalize(g - slope.x * t - slope.y * b);
  float c = texture2D(uTone, p).r;
  gl_FragColor = vec4(lit(uColor * pow(c, 2.2) * 6.0, mix(0.58, 0.74, clamp((c - 0.2) * 2.0, 0.0, 1.0)), 0.0, n, g, ambientAt(vSpot), vec4(0.0)), 1.0);
}`,n=`
${k}
void main() {
  vec3 n = normalize(vFlat);
  gl_FragColor = vec4(lit(vec3(0.66, 0.67, 0.68), 0.34, 1.0, n, n, ambientAt(vSpot) * 0.85, vec4(0.0)), 1.0);
}`,o=a=>new b.Es(a),p=`
varying vec3 vWorld;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`,q=`
uniform vec3 uHaze;
uint mixBits(uint x) { x ^= x >> 16; x *= 0x45d9f3bu; x ^= x >> 16; x *= 0x45d9f3bu; x ^= x >> 16; return x; }
/** Постоянная случайная величина плиты: у каждой свой тон и свой участок фактуры. */
float chance(ivec2 cell, int k) {
  return float(mixBits(uint(cell.x) * 73856093u ^ uint(cell.y) * 19349663u ^ uint(k) * 83492791u) >> 8) / 16777215.0;
}
/** Доля плиты в пикселе у шва и наклон нормали на фаске. */
float slab(vec2 at, vec2 size, float gap, float bevel, out vec2 lean) {
  vec2 e = min(at, size - at) - gap * 0.5;
  float d = min(e.x, e.y);
  float px = max(length(fwidth(vWorld)) * 0.5, 1e-5);
  vec2 way = e.x < e.y ? vec2(at.x < size.x * 0.5 ? -1.0 : 1.0, 0.0) : vec2(0.0, at.y < size.y * 0.5 ? -1.0 : 1.0);
  lean = way * 0.7 * (1.0 - smoothstep(bevel - px, bevel + px, d));
  return smoothstep(-px, px, d);
}`,r=`
${e.M}
${q}
uniform sampler2D uPaving, uFloor, uFloorWide;
uniform vec3 uColor;
uniform float uSpread, uOpen;
void main() {
  float x = vWorld.x, y = -vWorld.z;
  int row = int(floor((1.6 - y) / 0.5));
  float along = x + 6.0 + float(row & 1) * 0.5;
  ivec2 cell = ivec2(int(floor(along)), row);
  vec2 at = vec2(fract(along), fract((1.6 - y) / 0.5) * 0.5);
  vec2 lean;
  float body = slab(at, vec2(1.0, 0.5), 0.005, 0.0032, lean);
  vec2 uv = vec2(x + chance(cell, 1) * 9.0, -(y + chance(cell, 2) * 9.0)) / 2.0;
  float tone = 1.0 + (chance(cell, 3) + chance(cell, 4) - 1.0) * 0.11;
  // Кромка шва поперёк взгляда ловит солнце и светлее плиты, продольный шов чуть темнее.
  bool crossing = min(at.x, 1.0 - at.x) < min(at.y, 0.5 - at.y);
  vec3 stone = uColor * textureGrad(uPaving, uv, dFdx(vWorld.xz) * 0.5, dFdy(vWorld.xz) * 0.5).r * 1.6 * tone;
  vec3 albedo = mix(stone * (crossing ? 1.06 : 0.84), stone, body);

  vec2 near = vec2((x + 1.7) / 3.4, 1.0 - (y + 1.1) / 2.2);
  vec2 inset = smoothstep(vec2(0.0), vec2(0.07), near) * smoothstep(vec2(0.0), vec2(0.07), 1.0 - near);
  vec3 wide = baked(texture2D(uFloorWide, vec2((x + 6.0) / 12.0, 1.0 - (y + 5.0) / 6.6)).rgb);
  wide = mix(wide, vec3(0.60, 0.645, 0.71), uOpen * smoothstep(0.2, 1.2, y));
  vec2 q = vec2(clamp(near.x, 0.002, 0.998), clamp(near.y, 0.002, 0.998) * 0.5);
  vec3 close = baked(mix(texture2D(uFloor, q).rgb, texture2D(uFloor, q + vec2(0.0, 0.5)).rgb, uSpread));
  vec3 ambient = mix(wide, close, inset.x * inset.y) * mix(crossing ? 1.0 : 0.85, 1.0, body);

  vec3 n = normalize(vec3(lean.x, 1.0, lean.y));
  vec3 color = lit(albedo, 0.78, 0.0, n, vec3(0.0, 1.0, 0.0), ambient, vec4(0.0));
  gl_FragColor = vec4(mix(color, uHaze, smoothstep(5.5, 11.0, length(vWorld.xz - vec2(0.0, 0.6)))), 1.0);
}`,s=`
${e.M}
${q}
uniform sampler2D uWall;
uniform vec3 uColor;
void main() {
  float x = vWorld.x + 6.82, z = vWorld.y - 0.016;
  float lap = floor(z / 4.2), rest = z - lap * 4.2;
  bool upper = rest > 2.7;
  // Слева стоит заголовок страницы: дальше первой панели швов нет.
  float panel = max(floor(x / 3.0), 1.0);
  float along = x - panel * 3.0;
  ivec2 cell = ivec2(int(panel), int(lap) * 2 + (upper ? 1 : 0));
  vec2 size = vec2(3.0, upper ? 1.5 : 2.7);
  vec2 at = vec2(panel < 1.5 ? max(along, 1.5) : along, upper ? rest - 2.7 : rest);
  vec2 lean;
  float body = z < 0.0 ? 0.0 : slab(at, size, 0.007, 0.004, lean);
  vec2 uv = vec2(vWorld.x + chance(cell, 5) * 5.0, -(vWorld.y + chance(cell, 6) * 5.0)) / 3.2;
  float tone = 1.0 + (chance(cell, 7) + chance(cell, 8) - 1.0) * 0.03;
  vec3 albedo = mix(vec3(0.03), uColor * textureGrad(uWall, uv, dFdx(vWorld.xy) * 0.3125, dFdy(vWorld.xy) * 0.3125).r * 1.6 * tone, body);
  vec3 n = normalize(vec3(lean.x, lean.y, 1.0));
  vec3 color = lit(albedo, 0.86, 0.0, n, vec3(0.0, 0.0, 1.0), vec3(0.690, 0.730, 0.782) * mix(0.3, 1.0, body), vec4(0.0));
  gl_FragColor = vec4(mix(color, uHaze, smoothstep(5.5, 11.0, abs(vWorld.x))), 1.0);
}`,t="/ecomaf-demo/models/bench/",u={azimuth:-52,height:40,center:new b.cE(0,.42,0),reach:1.5,search:.026,sky:[[2.6538,2.7348,2.7553],[-.1673,-.1244,-.0193],[-.0429,-.0095,.0662],[-.332,-.3486,-.3639],[-.0938,-.102,-.1108],[-.0067,.0045,.026],[.071,.0696,.0629],[-.1149,-.1204,-.1247],[.0749,.0768,.0775]]},v={seat:{slat:new b.cE(0,.1,0),bolt:new b.cE(0,.19,0)},back:{slat:new b.cE(0,.534*.26+.1,.2197),bolt:new b.cE(0,.3136,.338)}},[w,x,y]=[.325,-.325,1.12],z=(a,b,c,d=!1)=>d?[[a-.022,b-.022,c],[a+.022,b+.022,c]]:[[a-.022,b,c+.022],[a+.022,b,c-.022]],A=[[[-1.03,.004,.5],[1.03,.004,.5]],z(-1,.004,.5),z(1,.004,.5),[[-1,.004,.35],[-1,.004,.53]],[[1,.004,.35],[1,.004,.53]],[[-y,.004,w+.03],[-y,.004,x-.03]],z(-y,.004,w),z(-y,.004,x),[[-1.02,.004,w],[-y-.03,.004,w]],[[-1.02,.004,x],[-y-.03,.004,x]],[[-y,-.03,x],[-y,.81,x]],z(-y,0,x,!0),z(-y,.78,x,!0),[[-1.02,.78,x],[-y-.03,.78,x]]],B={length:new b.cE(0,.004,.5),depth:new b.cE(-y,.004,.02),height:new b.cE(-y,.83,x),color:new b.cE(-.92,.76,-.29),slat:new b.cE(.14,.76,-.29),support:new b.cE(-.9,.17,.2)};a.s(["BenchScene",0,class a{options;studio;daylight;surfaces;open;slats;bolts;boltHomes;sizes;tint;view;yaw;speed;want;drag;spread;size;stale;static async create(f){var i,k,q;let v,w,x,y,z,A,B,C,D={relief:{},slat:{},cast:{repeat:!0},"cast-relief":{repeat:!0},light:{mipmaps:!1},floor:{mipmaps:!1},"floor-wide":{mipmaps:!1},sky:{mipmaps:!1},paving:{repeat:!0},wall:{repeat:!0}},E=Object.keys(D),[F,...G]=await Promise.all([new c.f().loadAsync(`${t}bench.glb`),...E.map(a=>(0,g.f)(`${t}${a}.webp`,D[a]))]),H=Object.fromEntries(E.map((a,b)=>[a,G[b]]));await (0,d.f)();let I=new h.f(f.canvas),J=new e.L(u,H.sky,I.tick),K=(i=J.uniforms,v={value:0},w={value:o("#7a5243")},x={...i,uRelief:{value:H.relief},uLightMap:{value:H.light},uSpread:v},{spread:v,color:w,slat:(a,c)=>new b.Zg({vertexShader:j,fragmentShader:l,uniforms:{...x,uTone:{value:H.slat},uColor:w,uShade:{value:a},uFlip:{value:c}}}),cast:()=>new b.Zg({vertexShader:j,fragmentShader:m,defines:{CAST:""},uniforms:{...x,uTone:{value:H.cast},uCastRelief:{value:H["cast-relief"]},uColor:{value:new b.Es("#424548")}}}),zinc:()=>new b.Zg({vertexShader:j,fragmentShader:n,uniforms:x})}),{yard:L,open:M,haze:N}=(k=J.uniforms,q=K.spread,(y=new b.Es("#eceeeb")).addScalar(.04),z={value:0},A=new b.kE(new b.CQ(40,40).rotateX(-Math.PI/2),new b.Zg({vertexShader:p,fragmentShader:r,uniforms:{...k,uSpread:q,uOpen:z,uHaze:{value:y},uColor:{value:new b.Es("#c6c6c1")},uPaving:{value:H.paving},uFloor:{value:H.floor},uFloorWide:{value:H["floor-wide"]}}})),B=new b.kE(new b.CQ(40,12.6).translate(0,6.3,-1.6),new b.Zg({vertexShader:p,fragmentShader:s,uniforms:{...k,uHaze:{value:y},uColor:{value:new b.Es("#dcdcd8")},uWall:{value:H.wall}}})),(C=new b.C9).add(A,B),{yard:C,open:z,haze:y});I.renderer.setClearColor(N),I.scene.add(L),await (0,d.f)();let O=new a(f,I,J,K,M);return O.build(F.scene),await I.run({frame:O.frame,resize:O.resize}),O}constructor(a,b,c,d,e){this.options=a,this.studio=b,this.daylight=c,this.surfaces=d,this.open=e,this.slats=[],this.boltHomes=[],this.sizes=(0,f.f)(A,"#12301f"),this.yaw=0,this.speed=0,this.want=null,this.drag=null,this.spread={now:0,to:0},this.size={now:0,to:0},this.stale=!0,this.frame=a=>{let b=!1,c=(b,c,d)=>6e-4>Math.abs(c-b)?c:b+(c-b)*(1-Math.exp(-a*d));this.spread.now!==this.spread.to&&(this.spread.now=c(this.spread.now,this.spread.to,9),this.place(),b=!0);let d=this.size.to*Math.max(0,1-5*this.spread.now);this.size.now!==d&&(this.size.now=c(this.size.now,d,7),this.sizes.fade(.85*this.size.now),b=!0);let e=this.surfaces.color.value;return e.equals(this.tint.to)||(e.lerp(this.tint.to,1-Math.exp(-(9*a))),Math.abs(e.r-this.tint.to.r)+Math.abs(e.g-this.tint.to.g)+Math.abs(e.b-this.tint.to.b)<.002&&e.copy(this.tint.to),b=!0),null!==this.want?(this.yaw=c(this.yaw,this.want,6),this.yaw===this.want&&(this.want=null),b=!0):null===this.drag&&this.speed&&(this.yaw+=this.speed*a,this.speed*=Math.exp(-(4.5*a)),.01>Math.abs(this.speed)&&(this.speed=0),b=!0),this.aim(),this.stale&&(this.studio.scene.updateMatrixWorld(),this.daylight.cast(this.studio.renderer,this.studio.scene),this.stale=!1),this.report(),b||null!==this.drag},this.resize=(a,b)=>{let c=this.yaw-this.view.yaw;this.view=this.options.view(a,b),this.yaw=this.view.yaw+c,this.sizes.resize(a,b)},this.view=a.view(1440,800),this.yaw=this.view.yaw,this.tint={to:o(a.color)},d.color.value.copy(this.tint.to),b.scene.add(this.sizes.lines)}build(a){let c=new b.C9,d=[];for(let b of(a.updateMatrixWorld(!0),[...a.children])){if(b.name.startsWith("bolt")){d.push(b);continue}let{part:a,tone:e,flip:f}=b.userData;b.material=a?this.surfaces.slat(e,f):this.surfaces.cast(),a&&this.slats.push({mesh:b,home:b.position.clone(),part:a}),c.add(b)}let f=d[0].geometry,g=new b.YJ(f,this.surfaces.zinc(),d.length);g.frustumCulled=!1,f.setAttribute("spot",new b.VZ(new Float32Array(d.flatMap(a=>a.userData.light)),2)),this.boltHomes=d.map(a=>({matrix:a.matrixWorld.clone(),part:this.slats[a.userData.slat].part})),this.bolts=g,c.add(g),c.traverse(a=>a.layers.enable(e.m)),this.studio.scene.add(c),this.place()}place(){let a=this.spread.now;for(let{mesh:b,home:c,part:d}of this.slats)b.position.copy(c).addScaledVector(v[d].slat,a);let c=new b.nd;this.boltHomes.forEach((b,d)=>{let{bolt:e}=v[b.part];c.copy(b.matrix),c.elements[12]+=e.x*a,c.elements[13]+=e.y*a,c.elements[14]+=e.z*a,this.bolts.setMatrixAt(d,c)}),this.bolts.instanceMatrix.needsUpdate=!0,this.surfaces.spread.value=1-(1-a)**3,this.stale=!0}frame;aim(){let{camera:a,shift:b}=this.studio,{distance:c,height:d,fov:e,x:f,y:g,notes:h,swing:i=0}=this.view,j=this.yaw+i*this.spread.now;a.position.set(Math.sin(j)*c,d,Math.cos(j)*c-.02),a.rotation.set(0,j,0),a.updateMatrixWorld();let k=(.39-d)/c,l=Math.max(...["color","slat"].map(a=>{let b=this.seen(a,1);return-(b.y/b.z)})),m=Math.tan(e*Math.PI/360),n=Math.max(m,(l-k)/Math.max(.2,1-g-2*h/this.studio.height)),o=m+(n-m)*this.spread.now;a.fov=360*Math.atan(o)/Math.PI,b.set(f,g-k/o),this.open.value=Math.min(1,Math.max(0,(-1.2-a.position.z)/.8))}seen(a,b){let c=B[a].clone();return("color"===a||"slat"===a)&&c.addScaledVector(v.back.slat,b),c.applyMatrix4(this.studio.camera.matrixWorldInverse)}report(){let{camera:a,shift:b}=this.studio,c=1/Math.tan(a.fov*Math.PI/360),d={};for(let e of Object.keys(B)){let f=this.seen(e,this.spread.now);d[e]=this.studio.project(-(f.x/f.z)*(c/a.aspect)+b.x,-(f.y/f.z)*c+b.y)}this.options.onAnchors(d,this.size.now)}resize;setColor(a){this.tint.to=o(a),this.studio.invalidate()}setSpread(a){this.spread.to=a,this.studio.invalidate()}showSizes(a){this.size.to=+!!a,this.studio.invalidate()}dragStart(a){this.drag=a,this.want=null,this.speed=0,this.studio.invalidate()}dragMove(a){if(null===this.drag)return;let b=-((a-this.drag)/Math.max(this.studio.width,500)*4.2);this.yaw+=b,this.speed=.6*this.speed+60*b*.4,this.drag=a,this.studio.invalidate()}dragEnd(){null!==this.drag&&(this.drag=null,this.studio.invalidate())}turn(a){this.want=(this.want??this.yaw)+Math.PI/5*a,this.studio.invalidate()}dispose(){this.daylight.dispose(),this.studio.dispose()}}],2765)}]);