// Scroll Site engine. One scroll value drives the camera, the parts, the light and the words.
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {toCreasedNormals} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js'
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js'
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js'

export const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t
export const ease=(x,a=0,b=1)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
// rows [[x, v, v...]] -> smooth curve through them that never overshoots a stop
export function track(rows){
  const n=rows.length,w=rows[0].length-1,slope=[]
  for(let i=0;i<n;i++)slope.push(Array.from({length:w},(_,j)=>{
    if(!i||i===n-1)return 0
    const a=(rows[i][j+1]-rows[i-1][j+1])/(rows[i][0]-rows[i-1][0]),b=(rows[i+1][j+1]-rows[i][j+1])/(rows[i+1][0]-rows[i][0])
    return a*b<=0?0:2*a*b/(a+b)}))
  return x=>{
    let i=0;while(i<n-2&&x>rows[i+1][0])i++
    if(n===1)return w===1?rows[0][1]:rows[0].slice(1)
    const A=rows[i],B=rows[i+1],h=B[0]-A[0],t=clamp((x-A[0])/h),t2=t*t,t3=t2*t
    const v=Array.from({length:w},(_,j)=>A[j+1]*(2*t3-3*t2+1)+slope[i][j]*h*(t3-2*t2+t)+B[j+1]*(3*t2-2*t3)+slope[i+1][j]*h*(t3-t2))
    return w===1?v[0]:v}
}

// ---------- places: the backdrop, the light on the product and the floor all come from the same formula ----------
const PLACES={
  studio:{id:0,sun:[-3,5,4],light:0xffffff,power:1.5,env:1,floor:[.030,.031,.034],wet:0},
  day:   {id:1,sun:[5,5,3], light:0xfff1dc,power:3.2,env:.8,floor:[.02,.06,.09],wet:1},
  sunset:{id:2,sun:[6,1.5,-4],light:0xffa765,power:3.4,env:1.05,floor:[.012,.016,.026],wet:1},
  night: {id:3,sun:[-4,5,-3],light:0xa8c4ff,power:1.6,env:1.3,floor:[.006,.009,.016],wet:1},
  photo: {id:4,sun:[4,5,3], light:0xffffff,power:2,env:1,floor:[.05,.05,.05],wet:0},
}
const SKY=`
uniform vec3 tint;uniform sampler2D photo;uniform float cloudTime;
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return v;}
float card(vec3 d,vec3 n,vec3 u,vec2 s,float soft){float k=dot(d,n);if(k<=0.)return 0.;vec3 p=d/k;vec2 q=abs(vec2(dot(p,u),dot(p,cross(n,u))))-s;return smoothstep(soft,-soft,max(q.x,q.y));}
vec3 place(float id,vec3 d,float lit){
  float y=max(d.y,0.);
  if(id<.5){ // studio: dark sweep, softboxes only in the light and the reflections
    vec3 c=mix(vec3(.030,.032,.037),vec3(.007,.0075,.009),smoothstep(-.05,.6,d.y));
    if(lit>0.){
      c+=lit*(vec3(5.2)*card(d,vec3(0.,1.,0.),vec3(1.,0.,0.),vec2(1.05,.62),.10)
        +vec3(8.6,8.9,9.4)*card(d,normalize(vec3(-1.,.28,.35)),normalize(vec3(.35,0.,1.)),vec2(.16,.95),.04)
        +vec3(3.4,3.7,4.3)*card(d,normalize(vec3(1.,.15,.10)),normalize(vec3(-.1,0.,1.)),vec2(.34,.8),.12)
        +vec3(1.5)*card(d,normalize(vec3(.25,.35,1.)),normalize(vec3(1.,0.,-.25)),vec2(.7,.3),.25)
        +tint*3.*card(d,normalize(vec3(.35,.12,-1.)),normalize(vec3(1.,0.,.35)),vec2(.9,.12),.08));
      c+=lit*vec3(.10)*smoothstep(1.,-1.,d.y);
    }
    return c;
  }
  if(id>3.5){vec3 c=texture2D(photo,vec2(.5+atan(d.x,-d.z)/6.2831853,.5+asin(clamp(d.y,-1.,1.))/3.14159265)).rgb;return c;}
  vec3 s=id<1.5?normalize(vec3(5.,5.,3.)):id<2.5?normalize(vec3(3.2,.30,-4.)):normalize(vec3(-3.,2.2,-4.));
  float m=max(dot(normalize(vec3(d.x,max(d.y,-.02),d.z)),s),0.);vec3 c;float cover;vec3 bright,dark;
  if(id<1.5){c=mix(vec3(.62,.74,.86),vec3(.10,.25,.58),pow(y,.55));c+=vec3(1.,.9,.7)*(pow(m,24.)*.25+pow(m,900.)*30.);cover=.50;bright=vec3(1.05,1.03,1.);dark=vec3(.50,.57,.67);}
  else if(id<2.5){float w=pow(m,3.);c=mix(mix(vec3(.46,.24,.24),vec3(1.25,.50,.16),w),mix(vec3(.05,.09,.22),vec3(.22,.16,.26),w),pow(y,.42));c+=vec3(1.,.48,.16)*(pow(m,14.)*.55+pow(m,160.)*1.6)+vec3(1.,.72,.42)*smoothstep(.9990,.9996,m)*14.;cover=.47;bright=mix(vec3(.50,.27,.30),vec3(1.9,.78,.32),pow(m,2.));dark=vec3(.13,.11,.19);}
  else{c=mix(vec3(.035,.055,.11),vec3(.004,.007,.02),pow(y,.45));c+=vec3(.55,.68,1.)*(pow(m,40.)*.06+smoothstep(.9988,.9993,m)*9.);vec2 g=vec2(atan(d.x,d.z),d.y)*170.,i=floor(g);float r=h2(i);c+=vec3(.8,.9,1.)*step(.985,r)*smoothstep(.45,.0,length(fract(g)-.5))*r*.9*smoothstep(.04,.3,y)*(1.-lit);cover=.56;bright=vec3(.09,.12,.20);dark=vec3(.012,.018,.035);}
  if(d.y>.004){
    vec2 p=d.xz/(d.y+.10)*.62+vec2(cloudTime*.006,0.);float a=fbm(p*1.25+4.),b=fbm(p*1.25+4.+s.xz*.16);
    float k=smoothstep(cover,cover+.26,a)*smoothstep(.0,.16,d.y);c=mix(c,mix(bright,dark,clamp((b-cover)*2.6+.15,0.,1.)),k*.9);
  }
  return c;
}
uniform vec4 where; // place A, place B, how far between them, softboxes in reflections
vec3 around(vec3 d,float lit){vec3 a=place(where.x,d,lit);return where.z<=0.?a:mix(a,place(where.y,d,lit),where.z);}
uniform vec2 res;
vec3 backdrop(vec3 d){float st=mix(where.x<.5?1.:0.,where.y<.5?1.:0.,where.z);vec2 q=(gl_FragCoord.xy/res-vec2(.5,.52))*vec2(res.x/res.y,1.15);
  return around(d,0.)+st*(tint*.13+.03)*exp(-dot(q,q)*3.4);}
`
const passV='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}'
const worldV='varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}'

function noiseVolume(n=48){ // soft tiling 3D noise for the mist
  const d=new Uint8Array(n**3),hash=(x,y,z)=>{let h=x*374761393+y*668265263+z*2147483647;h=(h^h>>>13)*1274126177;return((h^h>>>16)>>>0)/4294967295}
  const at=(x,y,z,f)=>{const X=x*f/n,Y=y*f/n,Z=z*f/n,i=Math.floor(X),j=Math.floor(Y),k=Math.floor(Z),s=v=>v*v*(3-2*v),a=s(X-i),b=s(Y-j),c=s(Z-k),g=(p,q,r)=>hash((i+p)%f,(j+q)%f,(k+r)%f+f*7)
    return mix(mix(mix(g(0,0,0),g(1,0,0),a),mix(g(0,1,0),g(1,1,0),a),b),mix(mix(g(0,0,1),g(1,0,1),a),mix(g(0,1,1),g(1,1,1),a),b),c)}
  let i=0;for(let z=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++)d[i++]=255*(at(x,y,z,4)*.55+at(x,y,z,8)*.3+at(x,y,z,16)*.15)
  const t=new T.Data3DTexture(d,n,n,n);t.format=T.RedFormat;t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;t.unpackAlignment=1;t.needsUpdate=true;return t
}

// ---------- sound: real recordings, looped, louder and brighter with the button ----------
const lane=(s,hold,move)=>({gain:(s.idle??.25)+(s.hold??.6)*hold+(s.move??.15)*move,tone:mix(s.tone??1800,16000,clamp(hold+move*.2)**2),rate:1+(s.speed??.25)*hold})
async function graph(ctx,sounds){
  const out=ctx.createGain(),lim=ctx.createDynamicsCompressor();out.gain.value=0;lim.threshold.value=-10;lim.ratio.value=8;out.connect(lim).connect(ctx.destination)
  const lanes=await Promise.all(sounds.map(async s=>{
    const raw=s.data.slice().buffer,buf=await ctx.decodeAudioData(raw),n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain()
    n.buffer=buf;n.loop=true;f.type='lowpass';g.gain.value=0;n.connect(f).connect(g).connect(out);n.start();return{s,n,f,g}}))
  return(t,on,hold,move)=>{out.gain.setTargetAtTime(on,t,.12);for(const l of lanes){const v=lane(l.s,hold,move);l.g.gain.setTargetAtTime(v.gain,t,.08);l.f.frequency.setTargetAtTime(v.tone,t,.08);l.n.playbackRate.setTargetAtTime(v.rate,t,.15)}}
}

export async function start(cfg,build,assets){
  const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],still=location.search.includes('still'),calm=matchMedia('(prefers-reduced-motion: reduce)').matches
  const last=cfg.chapters.length-1
  const gl=new T.WebGLRenderer({canvas:$('#stage'),antialias:false,powerPreference:'high-performance'})
  gl.toneMapping=T.AgXToneMapping;gl.toneMappingExposure=cfg.exposure??1.35;gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,1,.01,400),stage=new T.Group(),hero=new T.Group(),fx=new T.Group();scene.add(stage,fx);stage.add(hero)
  const accent=new T.Color(cfg.accent),white=new T.DataTexture(new Uint8Array([128,128,128,255]),1,1);white.needsUpdate=true
  const sky={tint:{value:accent},photo:{value:white},cloudTime:{value:0},where:{value:new T.Vector4()},res:{value:new T.Vector2(1,1)}}
  const envB={value:null},envMix={value:0},frames=[],parts=[],patched=new Set()
  let shots=null,places=[[0,'studio']],openAt=()=>0,openHold=0,floorAt=()=>0,volume=null

  // cross-fades the light between two places inside every material, so nothing jumps when the place changes
  const patch=m=>{if(!m.isMeshStandardMaterial||patched.has(m))return m;patched.add(m);const before=m.onBeforeCompile
    m.onBeforeCompile=(s,r)=>{before?.call(m,s,r);s.uniforms.envB=envB;s.uniforms.envMix=envMix
      s.fragmentShader=s.fragmentShader.replace('#include <envmap_physical_pars_fragment>','#ifdef ENVMAP_TYPE_CUBE_UV\nuniform sampler2D envB;uniform float envMix;vec4 bothEnv(vec3 d,float r){vec4 a=textureCubeUV(envMap,d,r);return envMix<=0.?a:mix(a,textureCubeUV(envB,d,r),envMix);}\n#endif\n'+T.ShaderChunk.envmap_physical_pars_fragment.replaceAll('textureCubeUV( envMap,','bothEnv('))
      .replace('#include <opaque_fragment>','outgoingLight=min(outgoingLight,vec3(6.));\n#include <opaque_fragment>')} // one tiny glint must not flash the whole picture
    return m}

  const k={T,hero,fx,camera,scene,cfg,accent,clamp,mix,ease,track,last,
    // ----- materials -----
    mat:(o={})=>{const {color=0x888888,metal=0,rough=.5,coat=0,glow,power=1,...more}=o
      return patch(new T.MeshPhysicalMaterial({color,metalness:metal,roughness:rough,clearcoat:coat,clearcoatRoughness:.06,...(glow!==undefined&&{emissive:glow,emissiveIntensity:power}),...more}))},
    glass:(o={})=>patch(new T.MeshPhysicalMaterial({color:0xffffff,metalness:0,roughness:.02,transparent:true,opacity:.10,depthWrite:false,specularIntensity:1,...o})),
    // ----- shapes, all centred -----
    turned:(rz,seg=128)=>toCreasedNormals(new T.LatheGeometry(rz.map(([r,z])=>new T.Vector2(r,z)),seg).rotateX(Math.PI/2),.5), // profile [radius, z] spun round the z axis
    plate:(shape,depth,bevel=.01,seg=24)=>new T.ExtrudeGeometry(shape,{depth:Math.max(.0001,depth-2*bevel),bevelSize:bevel,bevelThickness:bevel,bevelOffset:-bevel,bevelSegments:2,curveSegments:seg}).translate(0,0,bevel-depth/2),
    block:(w,h,d,r=.03)=>new RoundedBoxGeometry(w,h,d,4,Math.min(r,w/2,h/2,d/2)),
    tube:(pts,r,closed=false)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),closed),pts.length*12,r,12,closed),
    add:(geo,material,pos,to=hero)=>{const m=new T.Mesh(geo,material);if(pos)m.position.set(...pos);to.add(m);return m},
    group:(to=hero)=>{const g=new T.Group();to.add(g);return g},
    // a picture drawn with code: k.draw(w,h,g=>{...}) ; live screens redraw themselves
    draw:(w,h,paint,color=true)=>{const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);if(color)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t},
    screen:(w,h,paint,fps=20)=>{const t=k.draw(w,h,()=>{}),g=t.image.getContext('2d');let was=-9;frames.push(s=>{if(Math.abs(s.time-was)<1/fps&&!still)return;was=s.time;paint(g,s,w,h);t.needsUpdate=true})
      return new T.MeshBasicMaterial({map:t,toneMapped:false})},
    // ----- a ready-made .glb: centred, scaled so its longest side is `size` -----
    model:async(bytes,{size=2,turn=[0,0,0]}={})=>{
      const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder)
      const g=(await loader.parseAsync(bytes.slice().buffer,'')).scene,box=new T.Group();g.rotation.set(...turn);box.add(g);box.updateMatrixWorld(true)
      const b=new T.Box3().setFromObject(box),s=size/Math.max(...b.getSize(new T.Vector3()));g.position.sub(b.getCenter(new T.Vector3()));box.scale.setScalar(s)
      // bake every mesh into product space so parts can be cut and moved in the same units
      box.updateMatrixWorld(true);const out=new T.Group();box.traverse(o=>{if(!o.isMesh)return;let q=o.geometry.clone()
        if(o.isSkinnedMesh){o.skeleton.update();const p=q.attributes.position,v=new T.Vector3(),a=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){o.getVertexPosition(i,v);v.toArray(a,i*3)}q.setAttribute('position',new T.BufferAttribute(a,3));q.deleteAttribute('skinIndex');q.deleteAttribute('skinWeight');q.computeVertexNormals()}
        q.morphAttributes={}
        q.applyMatrix4(o.matrixWorld);if(o.matrixWorld.determinant()<0&&q.index){const a=q.index.array;for(let i=0;i<a.length;i+=3){const t=a[i];a[i]=a[i+1];a[i+1]=t}}
        const m=new T.Mesh(q,o.material);m.name=o.name||o.parent?.name;[].concat(o.material).forEach(patch);out.add(m)})
      hero.add(out);return out},
    pick:(model,test)=>{const g=k.group();for(const m of[...model.children])if(typeof test==='function'?test(m):m.name.match(test))g.add(m);if(!g.children.length)console.warn('pick found nothing for',String(test));return g},
    // clean straight cuts through a one-piece model: k.cut(m,'z',[-.6,.7]) returns 3 groups, from low to high
    cut:(model,axis,at)=>{const ax='xyz'.indexOf(axis),out=[...at,0].map(()=>k.group())
      for(const m of[...model.children]){const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry,names=Object.keys(g.attributes),read=names.map(a=>{const s=g.attributes[a];return i=>Array.from({length:s.itemSize},(_,c)=>s.getComponent(i,c))}),pi=names.indexOf('position'),bins=out.map(()=>names.map(()=>[]))
        const put=(b,t)=>t.forEach(v=>v.forEach((q,j)=>bins[b][j].push(...q))),go=(t,b)=>{if(b===at.length)return put(b,t);const h=t.map(v=>v[pi][ax]-at[b]),lo=h.filter(q=>q<=0).length
          if(lo===3)return put(b,t);if(!lo)return go(t,b+1)
          const i=h.findIndex(q=>lo===1?q<=0:q>0),A=t[i],B=t[(i+1)%3],C=t[(i+2)%3],hit=(P,Q,p,q)=>P.map((v,j)=>v.map((x,c)=>mix(x,Q[j][c],p/(p-q)))),D=hit(A,B,h[i],h[(i+1)%3]),E=hit(A,C,h[i],h[(i+2)%3])
          const one=[[A,D,E]],two=[[D,B,C],[D,C,E]];for(const q of lo===1?one:two)put(b,q);for(const q of lo===1?two:one)go(q,b+1)}
        for(let i=0;i<g.attributes.position.count;i+=3)go([0,1,2].map(v=>read.map(f=>f(i+v))),0)
        const mat=[].concat(m.material)[0];mat.side=T.DoubleSide;bins.forEach((b,i)=>{if(!b[pi].length)return;const q=new T.BufferGeometry();names.forEach((a,j)=>q.setAttribute(a,new T.Float32BufferAttribute(b[j],g.attributes[a].itemSize)));const w=new T.Mesh(q,mat);w.name=m.name;out[i].add(w)});m.removeFromParent()}
      return out},
    // or decide per triangle, for shapes a straight cut can't follow: name=(x,y,z)=>'lid' decides per triangle, by its middle. Returns {lid:Group, ...}
    slice:(model,name)=>{const out={};for(const m of[...model.children]){
      const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry,p=g.attributes.position,bins={}
      for(let i=0;i<p.count;i+=3){const id=name((p.getX(i)+p.getX(i+1)+p.getX(i+2))/3,(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3,(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3,m);(bins[id]??=[]).push(i)}
      for(const id in bins){const q=new T.BufferGeometry();for(const a in g.attributes){const src=g.attributes[a],n=src.itemSize,arr=new src.array.constructor(bins[id].length*3*n);bins[id].forEach((i,j)=>{for(let v=0;v<3;v++)for(let c=0;c<n;c++)arr[(j*3+v)*n+c]=src.isInterleavedBufferAttribute?src.data.array[(i+v)*src.data.stride+src.offset+c]:src.array[(i+v)*n+c]});q.setAttribute(a,new T.BufferAttribute(arr,n,src.normalized))}
        const w=new T.Mesh(q,m.material);w.name=m.name;(out[id]??=k.group()).add(w)}
      m.removeFromParent()}return out},
    // ----- story -----
    part:(obj,{move=[0,0,0],turn=[0,0,0],wait=0}={})=>{parts.push({obj,p:obj.position.clone(),r:obj.rotation.clone(),move,turn,wait});return obj},
    open:(rows,{hold=0}={})=>{openAt=track(rows);openHold=hold}, // hold:1 = the parts close while the button is held
    shots:rows=>{let r={az:0,el:8,dist:6,look:[0,0,0],shift:[0,0],fov:32,roll:0,fit:1};const full=rows.map(q=>r={...r,phone:undefined,...q})
      const line=(q,ph)=>{const v=ph&&q.phone?{...q,shift:[0,0],...q.phone}:ph?{...q,shift:[0,q.at<.5?0:-.12]}:q;return[q.at,v.az,v.el,v.dist,...v.look,...v.shift,v.fov,v.roll,v.fit]};shots=[track(full.map(q=>line(q,false))),track(full.map(q=>line(q,true)))]},
    places:rows=>places=rows,floor:rows=>floorAt=typeof rows==='number'?()=>rows:track(rows),
    place:(name,o)=>Object.assign(PLACES[name],o),
    photo:async bytes=>{const {HDRLoader}=await import('three/examples/jsm/loaders/HDRLoader.js');const d=new HDRLoader().parse(bytes.slice().buffer),t=new T.DataTexture(d.data,d.width,d.height,T.RGBAFormat,d.type);t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=T.RepeatWrapping;t.flipY=true;t.needsUpdate=true;sky.photo.value=t},
    frame:f=>frames.push(f),
    // ----- effects: real volume, never a flat picture -----
    mist:({color=0xffffff,size=2,at=[0,0,0],shape='puff',slices=48}={})=>{volume??=noiseVolume()
      const u={a:{value:0},grow:{value:0},time:{value:0},vol:{value:volume},col:{value:new T.Color(color)},size:{value:size},at:{value:new T.Vector3(...at)},sun:{value:key.position}}
      const m=new T.InstancedMesh(new T.PlaneGeometry(2.6,2.6),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,
        vertexShader:`varying vec3 l;uniform float size;uniform vec3 at;void main(){mat3 m=mat3(modelViewMatrix);vec3 r=normalize(vec3(m[0].x,m[1].x,m[2].x)),q=normalize(vec3(m[0].y,m[1].y,m[2].y)),f=cross(r,q);l=r*position.x+q*position.y+f*((float(gl_InstanceID)+.5)/${slices}.-.5)*2.6;gl_Position=projectionMatrix*modelViewMatrix*vec4(at+l*size,1.);}`,
        fragmentShader:`precision highp sampler3D;varying vec3 l;uniform float a,grow,time;uniform sampler3D vol;uniform vec3 col,sun;void main(){
          float n=texture(vol,l*.42+vec3(0.,-time*.05,time*.03)).r*.65+texture(vol,l*1.15+vec3(time*.08,0.,0.)).r*.35;float r=length(l);
          float R=mix(.60,1.0,grow)+(n-.5)*.7;float d=${shape==='ring'?'smoothstep(.34,.0,abs(length(l.xy)-R*.9))*smoothstep(.42,.0,abs(l.z)+(n-.5)*.35)':'smoothstep(R,R-.6,r)'}*smoothstep(.34+.2*grow,.80,n+.10)*smoothstep(1.3,.95,r);
          float k=1.-exp(-d*a*.34);if(k<.003)discard;float lit=.5+.5*dot(normalize(l+.001),normalize(sun));gl_FragColor=vec4(col*(.35+.85*lit*lit+.25*n),k);}`}),slices)
      m.frustumCulled=false;m.renderOrder=6;m.visible=false;fx.add(m)
      return{set:(amount,grow=0,time=0)=>{u.a.value=amount;u.grow.value=grow;u.time.value=time;m.visible=amount>.003},mesh:m}},
    // light that runs along lines: air, signal, heat, sound. curves = [[[x,y,z],...], ...]
    flow:(curves,{color=cfg.accent,width=.006}={})=>{const u={a:{value:0},t:{value:0},col:{value:new T.Color(color)}},g=new T.Group();fx.add(g);g.visible=false
      curves.forEach((c,i)=>{const m=new T.Mesh(k.tube(c,width),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{...u,seed:{value:i*.618%1}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float a,t,seed;uniform vec3 col;void main(){float z=fract(v.x*1.5-t*.5+seed),e=smoothstep(0.,.15,v.x)*smoothstep(1.,.8,v.x);gl_FragColor=vec4(col*(.6+2.4*pow(z,10.)),a*e*(.05+.9*pow(z,8.)));}'}));m.frustumCulled=false;g.add(m)})
      return{set:(amount,time)=>{u.a.value=amount;u.t.value=time;g.visible=amount>.003}}},
  }
  const key=new T.DirectionalLight(0xffffff,1);scene.add(key,key.target);key.castShadow=true;key.shadow.mapSize.setScalar(2048);key.shadow.radius=3
  Object.assign(key.shadow.camera,{left:-3.4,right:3.4,top:3.4,bottom:-3.4,near:.5,far:20});key.shadow.bias=-.0003;key.shadow.normalBias=.008

  await document.fonts.ready;await build(k,assets)
  if(!shots)k.shots([{at:0}])
  hero.traverse(o=>{if(o.isMesh){[].concat(o.material).forEach(patch);const m=[].concat(o.material)[0];o.castShadow=!m.transparent&&!m.isMeshBasicMaterial;o.receiveShadow=o.castShadow}})

  // ----- light baked once for each place that is used -----
  const pm=new T.PMREMGenerator(gl),baked={},bs=new T.Scene()
  bs.add(new T.Mesh(new T.SphereGeometry(5,48,24),new T.ShaderMaterial({side:T.BackSide,uniforms:sky,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 d;'+SKY+'void main(){vec3 q=normalize(d);vec3 c=around(q,1.);if(where.x>.5&&q.y<0.)c*=.45;gl_FragColor=vec4(min(c,vec3(40.)),1.);}'})))
  for(const[,name]of places){if(!PLACES[name])throw Error('Unknown place "'+name+'". Use '+Object.keys(PLACES).join(', '));sky.where.value.set(PLACES[name].id,PLACES[name].id,0,0);baked[name]??=pm.fromScene(bs,0,.1,20).texture}

  // ----- backdrop, big word, floor -----
  const dome=new T.Mesh(new T.SphereGeometry(200,48,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:sky,vertexShader:worldV,fragmentShader:'varying vec3 p;'+SKY+'void main(){gl_FragColor=vec4(backdrop(normalize(p-cameraPosition)),1.);}'}));dome.renderOrder=-30;dome.frustumCulled=false;scene.add(dome)
  const word=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,depthTest:false,depthWrite:false,uniforms:{map:{value:k.draw(2048,768,(g,w,h)=>{let s=700;const f=()=>g.font=`${cfg.fonts?.bigStyle??'normal'} ${cfg.fonts?.bigWeight??700} ${s}px Big, sans-serif`;f();const m=g.measureText(cfg.word);s*=Math.min(1,(w-60)/m.width);f();g.textAlign='center';g.fillStyle='#fff';const q=g.measureText(cfg.word);g.fillText(cfg.word,w/2,h/2+(q.actualBoundingBoxAscent-q.actualBoundingBoxDescent)/2)},false)},box:{value:new T.Vector4()},o:{value:1}},
    vertexShader:'varying vec2 u;uniform vec4 box;void main(){u=uv;gl_Position=vec4(position.xy*box.zw+box.xy,0.,1.);}',fragmentShader:'varying vec2 u;uniform sampler2D map;uniform float o;void main(){float a=texture2D(map,u).a;gl_FragColor=vec4(mix(vec3(.20),vec3(.95),smoothstep(.15,.8,u.y)),a*o);}'}));word.renderOrder=-5;word.frustumCulled=false;scene.add(word)
  const mirror=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),blob=new T.WebGLRenderTarget(256,256,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
  const under=new T.OrthographicCamera(-4,4,4,-4,.01,12),fy={value:0},blobMat=new T.MeshBasicMaterial({color:0,side:T.DoubleSide});under.up.set(0,0,1)
  blobMat.onBeforeCompile=s=>{s.uniforms.fy=fy;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float hy;').replace('#include <project_vertex>','#include <project_vertex>\n#ifdef USE_INSTANCING\nhy=(modelMatrix*instanceMatrix*vec4(transformed,1.)).y;\n#else\nhy=(modelMatrix*vec4(transformed,1.)).y;\n#endif');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float hy;uniform float fy;').replace('#include <opaque_fragment>','gl_FragColor=vec4(vec3(1.-exp(-max(hy-fy,0.)*1.9)),1.);')}
  const FU={...sky,mirror:{value:mirror.texture},blob:{value:blob.texture},base:{value:new T.Vector3()},wet:{value:0},time:{value:0},go:{value:0},dry:{value:1}}
  const floor=new T.Mesh(new T.PlaneGeometry(300,300).rotateX(-Math.PI/2),new T.ShaderMaterial({uniforms:FU,vertexShader:worldV,fragmentShader:'varying vec3 p;uniform sampler2D mirror,blob;uniform vec3 base;uniform float wet,time,go;'+SKY+`
    float wave(vec2 q){return fbm(q*.9+vec2(time*.10,time*.06))*.65+fbm(q*2.7-vec2(time*.16,-time*.09))*.25+n2(q*9.+time*.7)*.05;}
    void main(){
      vec3 v=normalize(cameraPosition-p);float far=length(cameraPosition-p);vec2 q=p.xz+vec2(0.,go);
      float e=.04+far*.004,w0=wave(q);vec2 slope=vec2(wave(q+vec2(e,0.))-w0,wave(q+vec2(0.,e))-w0)/e*.34/(1.+far*.05);
      float grit=fbm(q*7.)*.5+fbm(q*31.)*.5;
      vec3 n=normalize(vec3(-slope.x*wet,1.,-slope.y*wet));
      vec3 r=reflect(-v,n);r.y=abs(r.y);
      float f=mix(.05,.02,wet)+.95*pow(1.-max(dot(n,v),0.),5.);
      vec3 env=around(r,.10*(1.-wet));
      vec2 s=gl_FragCoord.xy/res+n.xz*vec2(.35,.55)/(1.+far*.12)*wet+(grit-.5)*.006*(1.-wet);
      env=min(env,vec3(8.));vec4 m=textureLod(mirror,s,mix(2.1+grit*1.3,1.,wet));
      vec2 b=vec2(.5-(p.x)/8.,.5+(p.z)/8.);float sh=1.;if(all(lessThan(abs(b-.5),vec2(.49))))sh=textureLod(blob,b,2.).r*.45+textureLod(blob,b,4.).r*.55;sh=mix(sh,1.,wet*.75);
      vec3 col=base*(.55+.9*grit*(1.-wet))*(1.+3.4*exp(-dot(p.xz,p.xz)*.10)*(1.-wet))*sh*sh;
      col+=mix(env*mix(.6,1.,sh),m.rgb/max(m.a,.02),clamp(m.a,0.,1.))*mix(f*1.2+.04,f,wet);
      vec3 back=backdrop(-v);col=mix(col,back,smoothstep(mix(5.,40.,wet),mix(20.,140.,wet),far));
      gl_FragColor=vec4(col,1.);}`}));floor.renderOrder=-10;floor.frustumCulled=false;scene.add(floor)

  // ----- film look -----
  const post=new EffectComposer(gl,new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4})),bloom=new UnrealBloomPass(new T.Vector2(4,4),.22,.6,1.3)
  const lens=new ShaderPass({uniforms:{tDiffuse:{value:null},t:{value:0},grain:{value:cfg.grain??.028}},vertexShader:passV,fragmentShader:'varying vec2 u;uniform sampler2D tDiffuse;uniform float t,grain;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}void main(){vec2 c=u-.5;float r=dot(c,c);vec3 k=vec3(texture2D(tDiffuse,u+c*r*.005).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u-c*r*.005).b);k*=1.-r*.55;float n=h(floor(gl_FragCoord.xy)+floor(mod(t*24.,83.))*7.1)-.5;gl_FragColor=vec4(k+n*grain*(1.2-dot(k,vec3(.33))),1.);}'})
  post.addPass(new RenderPass(scene,camera));post.addPass(bloom);post.addPass(new OutputPass());post.addPass(lens)

  // ----- page -----
  let W,H,small,quality=1,x=0,hold=0,held=false,moving=0,ride=null,time=0,before=0,active=-1,step=0,posing=false,mx=0,my=0,sx=0,sy=0,go=0,rowA=0,slow=0
  const nav=$$('nav button'),say=$$('section'),button=$('#hold'),menu=$('dialog'),shade=$('#shade')
  function size(){W=innerWidth;H=innerHeight;small=W/H<1.05;gl.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt((small?1.5e6:2.6e6)/W/H))*quality);gl.setSize(W,H,false);post.setPixelRatio(gl.getPixelRatio());post.setSize(W,H);const c=gl.domElement;sky.res.value.set(c.width,c.height);mirror.setSize(Math.ceil(c.width/2),Math.ceil(c.height/2))}
  size();addEventListener('resize',size)
  const A=new T.Color(),V=new T.Vector3()
  function draw(){
    const ph=small?1:0,[az,el,dist,lx,ly,lz,ox,oy,fov,roll,fit]=shots[ph](x)
    const loose=calm?0:fit,a=(az+sx*5*loose)*Math.PI/180,e=(el-sy*2.5*loose)*Math.PI/180,n=W/H,d=dist*mix(1,ph?Math.max(1,1.05/n):Math.max(1,1.55/n),fit)
    camera.fov=fov*(ph?mix(1.35,1,fit):1);camera.aspect=n;camera.updateProjectionMatrix();camera.projectionMatrix.elements[8]=-2*ox;camera.projectionMatrix.elements[9]=-2*oy;camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    camera.position.set(lx+Math.sin(a)*Math.cos(e)*d,ly+Math.sin(e)*d,lz+Math.cos(a)*Math.cos(e)*d);camera.lookAt(lx,ly,lz);camera.rotateZ(roll*Math.PI/180);camera.updateMatrixWorld()
    const open=openAt(x)*(1-openHold*ease(hold,0,.6))
    const w=i=>1-ease(Math.abs(x-i),.16,.44)
    for(const q of parts){const o=ease(open,q.wait*.5,.5+q.wait*.5);q.obj.position.set(q.p.x+q.move[0]*o,q.p.y+q.move[1]*o,q.p.z+q.move[2]*o);q.obj.rotation.set(q.r.x+q.turn[0]*o,q.r.y+q.turn[1]*o,q.r.z+q.turn[2]*o)}
    const s={x,time,dt:step,still:posing,hold,open,moving,small,near:w,go};for(const f of frames)f(s)
    // place: light, backdrop and floor fade together
    let i=0;while(i<places.length-1&&x>places[i+1][0])i++;const nx=places[i+1]??places[i],fade=nx[2]??.35,P=PLACES[places[i][1]],Q=PLACES[nx[1]],t=nx===places[i]?0:ease(x,nx[0]-fade,nx[0])
    sky.where.value.set(P.id,Q.id,t,0);sky.cloudTime.value=time;scene.environment=baked[places[i][1]];envB.value=baked[nx[1]];envMix.value=t;scene.environmentIntensity=mix(P.env,Q.env,t)
    key.position.set(...P.sun).lerp(V.set(...Q.sun),t).normalize().multiplyScalar(9);key.color.set(P.light).lerp(A.set(Q.light),t);key.intensity=mix(P.power,Q.power,t)
    fy.value=floorAt(x);floor.position.y=fy.value;floor.visible=camera.position.y>fy.value;FU.base.value.set(...P.floor).lerp(V.set(...Q.floor),t);FU.wet.value=mix(P.wet,Q.wet,t);FU.time.value=time;FU.go.value=go
    fx.position.copy(hero.position);fx.quaternion.copy(hero.quaternion);fx.scale.copy(hero.scale)
    const near=w(0);word.visible=near>.004;word.material.uniforms.o.value=near;const ww=small?.94:Math.min(.86,1.25/n),up=cfg.wordY??.30;word.material.uniforms.box.value.set(-sx*.012,(small?up+.12:up)+(1-near)*.08,ww*(1+.12*(1-near)),ww*n*768/2048*(1+.12*(1-near)))
    // words
    let most=0,side=0;say.forEach((q,j)=>{const c=+q.dataset.i,v=ease(w(c),.25,.8);q.style.opacity=v;q.style.visibility=v>0?'visible':'hidden';q.style.transform=`translateY(${(1-v)*(x<c?26:-26)}px)`;if(v>most){most=v;side=q.dataset.side==='right'?1:-1}})
    shade.style.opacity=most;if(most>0)shade.dataset.side=side>0?'right':'left'
    const now=Math.round(clamp(x,0,last));if(now!==active){active=now;nav.forEach(q=>q.setAttribute('aria-current',String(+q.dataset.go===now)));$('#now').textContent=now+1}
    $('#bar').style.transform=`scaleX(${last?clamp(x/last):1})`;$('#ring').style.strokeDashoffset=1-hold;$('#hint').style.opacity=1-ease(x,last-.6,last-.1)
    // pictures the floor needs: a mirror image and a soft contact shadow
    const seen=[dome.visible,word.visible,fx.visible,floor.visible];dome.visible=word.visible=fx.visible=floor.visible=false
    if(seen[3]){
      gl.shadowMap.autoUpdate=true;stage.scale.y=-1;stage.position.y=2*fy.value;gl.setClearColor(0,0);gl.setRenderTarget(mirror);gl.clear();gl.render(scene,camera);stage.scale.y=1;stage.position.y=0
      under.position.set(0,fy.value-.02,0);under.lookAt(0,9,0);under.updateMatrixWorld();gl.shadowMap.autoUpdate=false;scene.overrideMaterial=blobMat;gl.setClearColor(0xffffff,1);gl.setRenderTarget(blob);gl.clear();gl.render(scene,under);scene.overrideMaterial=null;gl.setRenderTarget(null);gl.shadowMap.autoUpdate=true
    }
    ;[dome.visible,word.visible,fx.visible,floor.visible]=seen
    lens.uniforms.t.value=time;post.render()
  }

  // ----- controls -----
  const span=()=>document.documentElement.scrollHeight-innerHeight,target=()=>span()>0?scrollY/span()*last:0
  const to=i=>{i=clamp(i,0,last);if(menu.open)menu.close();if(calm){scrollTo(0,i/last*span());x=i;return}ride={a:x,b:i,t:0,d:Math.max(.9,Math.abs(i-x)*2)}}
  document.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b)to(+b.dataset.go)})
  $('#menu').onclick=()=>menu.showModal();menu.addEventListener('click',e=>{if(e.target===menu||e.target.closest('.close'))menu.close()})
  for(const e of['wheel','touchstart'])addEventListener(e,()=>ride=null,{passive:true})
  addEventListener('keydown',e=>{if(menu.open||e.target===button)return;if(e.key==='ArrowRight'||e.key==='ArrowLeft')to(Math.round(x)+(e.key==='ArrowRight'?1:-1));else if(['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(e.key))ride=null})
  addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){mx=e.clientX/W*2-1;my=e.clientY/H*2-1}})
  const press=v=>{held=v;button.classList.toggle('on',v)}
  button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);press(true);wake()};button.onpointerup=button.onpointercancel=button.onlostpointercapture=button.onblur=()=>press(false);button.oncontextmenu=e=>e.preventDefault()
  button.onkeydown=e=>{if((e.key===' '||e.key==='Enter')){e.preventDefault();if(!e.repeat){press(true);wake()}}};button.onkeyup=()=>press(false);addEventListener('blur',()=>press(false));document.addEventListener('visibilitychange',()=>{if(document.hidden)press(false)})
  // sound starts only after a click
  let ctx,play,on=false;const speaker=$('#sound');const wake=()=>{if(!assets.sounds.length||ctx)return ctx?.resume();ctx=new AudioContext();graph(ctx,assets.sounds).then(p=>play=p).catch(e=>console.error('sound',e))}
  if(assets.sounds.length)speaker.hidden=false;speaker.onclick=()=>{wake();on=!on;speaker.setAttribute('aria-pressed',String(on));speaker.textContent=on?'Sound on':'Sound off'}

  function tick(ms){
    const dt=Math.min(.05,(ms-before)/1000||.016),was=x;before=ms;time+=dt;step=dt;posing=false
    if(ride){ride.t+=dt;const q=clamp(ride.t/ride.d);x=mix(ride.a,ride.b,ease(q));scrollTo(0,x/last*span());if(q>=1)ride=null}
    else{const d=target()-x;x+=calm?d:clamp(d*(1-Math.exp(-dt*7)),-dt*1.3,dt*1.3)}
    hold+=((held?1:0)-hold)*(1-Math.exp(-dt*(held?3.5:5)));moving+=(clamp(Math.abs(x-was)/dt)-moving)*(1-Math.exp(-dt*6));sx+=(mx-sx)*(1-Math.exp(-dt*4));sy+=(my-sy)*(1-Math.exp(-dt*4));if(!calm)go+=dt*(.25+hold*2)
    play?.(ctx.currentTime,on||held?.9:0,hold,moving)
    draw()
    // slow computer: fewer pixels, same picture
    slow=dt>.026?slow+1:Math.max(0,slow-.5);if(slow>45&&quality>.55){quality*=.82;slow=0;size()}
    requestAnimationFrame(tick)
  }
  window.pose=(at,o={})=>{x=at;time=o.time??3;hold=o.hold??0;go=time*.25;moving=0;step=0;posing=true;draw()}
  // average colours on a small grid: the check command uses it to find things that pop
  const tiny=document.createElement('canvas');tiny.width=480;tiny.height=270;const tg=tiny.getContext('2d',{willReadFrequently:true})
  window.sample=(at,how)=>{pose(at,how);tg.drawImage(gl.domElement,0,0,480,270);const d=tg.getImageData(0,0,480,270).data,o=new Float32Array(48*27*3);for(let i=0;i<d.length;i+=4){const p=i>>2,c=((p/4800|0)*48+(p%480/10|0))*3;o[c]+=d[i]/100;o[c+1]+=d[i+1]/100;o[c+2]+=d[i+2]/100}return[...o]}
  window.soundtrack=async(rows,len)=>{const c=new OfflineAudioContext(2,len*48000,48000),set=await graph(c,assets.sounds);rows.forEach(([h,m],i)=>set(i/60,i/60>len-.6?0:.9,h,m));const b=await c.startRendering(),l=b.getChannelData(0),r=b.getChannelData(1),o=new Int16Array(l.length*2);for(let i=0;i<l.length;i++){o[i*2]=clamp(l[i],-1,1)*32767;o[i*2+1]=clamp(r[i],-1,1)*32767}const u=new Uint8Array(o.buffer);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)}
  // draw every chapter once behind the cover, so nothing stutters on the first scroll
  for(let i=0;i<=last;i+=.5)pose(i,{hold:1});hold=0;x=target();if(still)pose(0)
  window.ready=true;document.body.classList.add('ready');if(!still)requestAnimationFrame(tick)
}
