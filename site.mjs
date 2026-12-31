// Scroll Site.   node site.mjs build | look | check | video | parts model.glb
import {createRequire} from 'module'
import {readFileSync as read,writeFileSync as write,existsSync as has,mkdirSync} from 'fs'
import {spawn} from 'child_process'
import {fileURLToPath,pathToFileURL} from 'url'
import path from 'path'
const here=path.dirname(fileURLToPath(import.meta.url)),f=n=>path.join(here,n),need=createRequire(f('x.js')),[cmd='build',...args]=process.argv.slice(2),flag=n=>args.includes('--'+n),plain=args.filter(a=>!a.startsWith('--'))
const stop=m=>{console.error('STOP: '+m);process.exit(1)}
const load=n=>{try{return need(n)}catch{stop(`"${n}" is missing. Run: npm install three@0.181.2 esbuild playwright-core`)}}
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
const cfg=JSON.parse(read(f('site.json'),'utf8')),last=cfg.chapters.length-1

function build(){
  if(cfg.chapters.length<2)stop('site.json needs at least two chapters');if(!/^#[0-9a-f]{6}$/i.test(cfg.accent))stop('accent must look like #e2a15a')
  cfg.chapters.forEach((c,i)=>{if(!c.nav)stop(`chapter ${i} has no "nav" name`);if(i&&!(c.title&&c.text))stop(`chapter ${i} needs a title and a text`)})
  const notes=[]
  // a font is ["name-on-fontsource", weight, "normal" or "italic"], or a path to your own .woff2
  const font=(family,v,weight,style)=>{const [id,w=weight,st=style]=[].concat(v??[]);if(!id)return{css:'',w,st}
    const p=[f(id),f(`node_modules/@fontsource/${id}/files/${id}-latin-${w}-${st}.woff2`)].find(p=>p.endsWith('.woff2')&&has(p));if(!p){console.warn(`Font "${id}" not found, using a system font. Run: npm install @fontsource/${id}`);return{css:'',w,st}}
    const l=f(`node_modules/@fontsource/${id}/LICENSE`);if(has(l))notes.push(read(l,'utf8'));return{w,st,css:`@font-face{font-family:${family};src:url(data:font/woff2;base64,${read(p).toString('base64')}) format("woff2");font-weight:${w};font-style:${st};font-display:block}`}}
  const big=font('Big',cfg.fonts?.big,700,'normal'),text=font('Text',cfg.fonts?.text,500,'normal');cfg.fonts={...cfg.fonts,bigWeight:big.w,bigStyle:big.st}
  const three=path.dirname(need.resolve('three',{paths:[here]}));for(const p of['../LICENSE'])if(has(path.join(three,p)))notes.push(read(path.join(three,p),'utf8'))
  const sounds=cfg.sounds??[];sounds.forEach(s=>{if(!has(f(s.file)))stop('sound not found: '+s.file)})
  const entry=`import {start} from './engine.js'\nimport build from './scene.js'\n${sounds.map((s,i)=>`import s${i} from './${s.file}'`).join('\n')}\nawait start(${JSON.stringify(cfg)},build,{sounds:[${sounds.map((s,i)=>`{...${JSON.stringify(s)},data:s${i}}`)}]})`
  let js;try{js=load('esbuild').buildSync({logLevel:'silent',stdin:{contents:entry,resolveDir:here,loader:'js'},bundle:true,format:'esm',target:'es2022',minify:true,write:false,legalComments:'none',loader:{'.glb':'binary','.hdr':'binary','.mp3':'binary','.wav':'binary','.m4a':'binary','.webp':'dataurl','.png':'dataurl','.jpg':'dataurl'}}).outputFiles[0].text.replace(/<\/script/g,'<\\/script')}catch(e){stop((e.errors??[]).map(q=>`${q.location?.file??''} line ${q.location?.line??'?'}: ${q.text}`).join('\n')||e.message)}
  const link=b=>typeof b[1]==='number'?`<button class="act" data-go="${b[1]}">${esc(b[0])}</button>`:`<a class="act" href="${esc(b[1])}">${esc(b[0])}</a>`
  const v={lang:cfg.lang??'en',title:esc(cfg.title),description:esc(cfg.description),brand:esc(cfg.brand),word:esc(cfg.word),accent:cfg.accent,hold:esc(cfg.hold??'Hold'),count:last+1,height:100+last*(cfg.length??170),
    fonts:big.css+text.css+`:root{--big:${big.st} ${big.w} 1rem/1 Big,system-ui,sans-serif}`,
    sections:cfg.chapters.map((c,i)=>c.title?`<section data-i="${i}" data-side="${c.side??'left'}">${c.fact?`<p class="fact">${esc(c.fact)}</p>`:''}<h2>${esc(c.title)}</h2><p>${esc(c.text)}</p>${c.button?link(c.button):''}</section>`:'').join(''),
    nav:cfg.chapters.map((c,i)=>`<button data-go="${i}">${esc(c.nav)}</button>`).join(''),list:cfg.chapters.map((c,i)=>`<li><button data-go="${i}">${esc(c.nav)}</button></li>`).join(''),
    // credits may use [words](https://link)
    credits:[].concat(cfg.credits??[]).map(p=>`<p>${esc(p).replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>')}</p>`).join(''),licences:notes.join('\n').replace(/--/g,'- -'),js}
  const html=read(f('page.html'),'utf8').replace(/\{\{(\w+)\}\}/g,(_,q)=>q in v?v[q]:stop('unknown {{'+q+'}} in page.html'));write(f('index.html'),html)
  console.log(`index.html ${(html.length/1e6).toFixed(1)} MB`);if(html.length>25e6)console.warn('That is heavy for a phone. Shrink the model or its pictures.')
}

async function open(o={}){
  const {chromium}=load('playwright-core'),opt={headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required',...(process.platform==='win32'?['--use-angle=d3d11']:[])]};let b
  for(const c of[process.env.BROWSER_PATH&&{executablePath:process.env.BROWSER_PATH},{channel:'chrome'},{channel:'msedge'},{}].filter(Boolean))try{b=await chromium.launch({...opt,...c});break}catch{}
  if(!b)stop('No browser found. Install Chrome, or set BROWSER_PATH.')
  const p=await b.newPage({viewport:o.size??{width:1280,height:720},deviceScaleFactor:o.scale??1,reducedMotion:o.calm?'reduce':'no-preference'}),bad=[],net=[]
  p.on('pageerror',e=>bad.push(e.message));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&!/X4\d\d\d|GPU stall|GL Driver/.test(m.text()))bad.push(m.text().slice(0,400))});p.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())})
  await p.goto(pathToFileURL(f('index.html')).href+(o.live?'':'?still'));await p.waitForFunction('window.ready',null,{timeout:90000}).catch(()=>stop('the page did not start: '+bad.join(' | ')));await p.waitForTimeout(700)
  return{b,p,bad,net}
}
const PHONE={width:390,height:844}
const pose=(p,x,o)=>p.evaluate(([x,o])=>new Promise(r=>requestAnimationFrame(()=>{pose(x,o);r()})),[x,o])

async function look(){ // node site.mjs look 0 1 1.5 2:hold --phone
  const phone=flag('phone'),list=plain.length?plain:cfg.chapters.flatMap((_,i)=>i<last?[`${i}`,`${i+.5}`]:[`${i}`]),{b,p,bad}=await open({size:phone?PHONE:undefined}),shots=[]
  for(const s of list){const [x,h]=s.split(':');await pose(p,+x,{hold:h?(+h||1):0});await p.waitForTimeout(320);shots.push([s,(await p.screenshot({type:'jpeg',quality:90})).toString('base64')])}
  const cols=phone?Math.min(6,list.length):list.length<3?list.length:3,w=phone?330:list.length<3?960:640,q=await b.newPage({viewport:{width:cols*w,height:200}});await q.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},${w}px);background:#000;color:#fff;font:14px sans-serif">${shots.map(([s,d])=>`<div style="position:relative"><img style="width:100%;display:block" src="data:image/jpeg;base64,${d}"><b style="position:absolute;right:6px;top:4px;background:#000;padding:0 5px">${s}</b></div>`).join('')}`)
  const out=phone?'look-phone.jpg':'look.jpg';await q.screenshot({path:f(out),fullPage:true,type:'jpeg',quality:88});await b.close();console.log(out,list.join(' '),bad.length?'\nERRORS '+[...new Set(bad)].join('\n'):'')
}

async function check(){
  let wrong=0;const say=(ok,t)=>{if(!ok)wrong++;console.log(ok?'ok   ':'FIX  ',t)}
  { // still pictures: things that pop, black frames, what the button does
    const {b,p,bad,net}=await open({size:{width:960,height:540}}),step=.02
    const r=await p.evaluate(async([last,step])=>{const d=(a,b)=>a.reduce((m,v,i)=>Math.max(m,Math.abs(v-b[i])),0),rest=()=>new Promise(r=>setTimeout(r)),all=[],pops=[]
      for(let x=0;x<=last+1e-6;x+=step){all.push(sample(x));if(all.length%20===0)await rest()}
      // halve every busy stretch again and again: movement shrinks to nothing, a real pop stays the same size
      for(let i=1;i<all.length;i++){let lo=(i-1)*step,hi=i*step,A=all[i-1],B=all[i];if(d(A,B)<9)continue
        for(let n=0;n<8;n++){const m=(lo+hi)/2,M=sample(m);if(d(A,M)>d(M,B)){hi=m;B=M}else{lo=m;A=M}}if(d(A,B)>14)pops.push(lo.toFixed(2)+' ('+Math.round(d(A,B))+')');if(i%10===0)await rest()}
      const hold=[];for(let i=0;i<=last;i++)hold.push(d(sample(i),sample(i,{hold:1})))
      return{pops,light:all.map(a=>Math.max(...a)),hold}},[last,step]),pops=r.pops
    say(!pops.length,pops.length?`something pops or vanishes at ${pops.join(', ')}: look at both sides of it`:'nothing pops while scrolling');const black=r.light.findIndex(v=>v<20);say(black<0,black<0?'no black pictures':`black picture at ${(black*step).toFixed(2)}`)
    r.hold.forEach((v,i)=>say(v>5,`holding the button ${v>5?'shows':'shows NOTHING'} in "${cfg.chapters[i].nav}"`));say(!net.length,net.length?'needs the internet: '+net[0]:'works without internet');say(!bad.length,bad.length?'errors: '+[...new Set(bad)].join(' | '):'no errors');await b.close()}
  { // the real page: clicks, wheel, button, speed
    const {b,p,bad}=await open({live:true}),X=()=>p.evaluate(()=>scrollY/(document.documentElement.scrollHeight-innerHeight)),fps=()=>p.evaluate(()=>new Promise(r=>{let n=0,t0,w=0,l;const s=t=>{t0??=t;if(l)w=Math.max(w,t-l);l=t;if(t-t0>1200)r([Math.round(n*1000/(t-t0)),Math.round(w)]);else{n++;requestAnimationFrame(s)}};requestAnimationFrame(s)})),speeds=[]
    for(let i=1;i<=last;i++){await p.click(`nav [data-go="${i}"]`);const a=await fps();await p.waitForTimeout(1300);speeds.push(a[0]);if(Math.abs(await X()-i/last)>.01)say(false,`menu "${cfg.chapters[i].nav}" stops in the wrong place`)}
    say(Math.min(...speeds)>=45,`speed while moving: ${speeds.join(', ')} pictures a second`)
    const q=await p.locator('#hold svg').boundingBox();await p.mouse.move(q.x+29,q.y+29);await p.mouse.down();await p.waitForTimeout(900);const full=await p.evaluate(()=>+document.querySelector('#ring').style.strokeDashoffset);await p.mouse.up();await p.waitForTimeout(1200);const empty=await p.evaluate(()=>+document.querySelector('#ring').style.strokeDashoffset);say(full<.1&&empty>.9,'the button fills while held and empties after')
    await p.mouse.move(600,300);await p.mouse.wheel(0,-900);await p.waitForTimeout(900);say(await X()<1,'the wheel scrolls back');await p.click('#menu');say(await p.locator('dialog').evaluate(d=>d.open),'the menu opens');await p.keyboard.press('Escape');say(!bad.length,bad.length?'errors: '+[...new Set(bad)].join(' | '):'no errors on the live page');await b.close()}
  { // phone: words stay on the screen and off the button
    const {b,p}=await open({size:PHONE});const out=[];for(let i=0;i<=last;i++){await pose(p,i);const m=await p.evaluate(i=>{const s=document.querySelector(`section[data-i="${i}"]`);if(!s)return 0;const r=s.getBoundingClientRect();return r.right>innerWidth+1||r.left<0||r.bottom>innerHeight*.52||s.scrollWidth>s.clientWidth+1},i);if(m)out.push(cfg.chapters[i].nav)}
    say(!out.length,out.length?`on a phone the words are too long in: ${out.join(', ')}`:'words fit on a phone');await b.close()}
  console.log(wrong?`${wrong} thing(s) to fix`:'All good. Now look at the pictures yourself: node site.mjs look');process.exitCode=wrong?1:0
}

async function video(){ // node site.mjs video [--draft]: a smooth tour of the site, drawn picture by picture
  const draft=flag('draft'),FPS=draft?2:60,rest=1.5,move=2.1,burst=1.5,V=cfg.video??{},holds=[],keys=[[0,0]];let t=.4
  const pause=i=>{if((V.hold??[0]).includes(i)){holds.push([t,t+burst]);t+=burst+.5}else t+=rest;keys.push([t,i])}
  pause(0);for(let i=1;i<=last;i++){t+=move;keys.push([t,i]);pause(i)}t+=.8;keys.push([t,last])
  const {track}=await import('data:text/javascript;base64,'+Buffer.from('const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));'+read(f('engine.js'),'utf8').match(/export function track[\s\S]*?\n}\n/)[0]).toString('base64')),X=track(keys),on=s=>holds.some(([a,b])=>s>=a&&s<b),heat=[0];for(let i=1;i<=t*60+1;i++)heat.push(heat[i-1]+((on(i/60)?1:0)-heat[i-1])*(1-Math.exp(-(on(i/60)?3.5:5)/60)))
  const {b,p,bad}=await open({scale:1.5}),n=Math.floor(t*FPS),sound=(cfg.sounds??[]).length>0;mkdirSync(f('video'),{recursive:true})
  if(sound){await p.evaluate(()=>{const s=document.querySelector('#sound');s.setAttribute('aria-pressed','true');s.textContent='Sound on'})
    const pcm=Buffer.from(await p.evaluate(([r,l])=>soundtrack(r,l),[heat.map((h,i)=>[h,Math.min(1,Math.abs(X(i/60)-X((i-1)/60))*60)]),Math.ceil(t)]),'base64');write(f('video/sound.pcm'),pcm)}
  const out=f(draft?'video/draft.jpg':'video/site.mp4'),scale='scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int+full_chroma_inp+bicubic,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709'
  const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',String(FPS),'-c:v','mjpeg','-i','-',...(draft?['-vf',`scale=420:-2,tile=6x${Math.ceil(n/6)}`,'-frames:v','1']:[...(sound?['-f','s16le','-ar','48000','-ac','2','-i',f('video/sound.pcm'),'-af','loudnorm=I=-15:TP=-1.5','-ar','48000','-c:a','aac','-b:a','256k']:[]),'-c:v','libx264','-threads','4','-crf','18','-maxrate','24M','-bufsize','48M','-pix_fmt','yuv420p','-vf',scale,'-movflags','+faststart','-t',String(n/FPS)]),out],{stdio:['pipe','inherit','inherit']})
  let dead=null;ff.setMaxListeners(0);ff.on('error',()=>stop('ffmpeg is missing. Get it from ffmpeg.org'));ff.on('close',c=>dead=c);ff.stdin.on('error',()=>{})
  const cdp=await p.context().newCDPSession(p),t0=Date.now()
  for(let i=0;i<n&&dead===null;i++){const s=i/FPS;await p.evaluate(([x,o,h,ms])=>new Promise(r=>requestAnimationFrame(()=>{document.querySelector('#hold').classList.toggle('on',h);pose(x,o)
      for(const a of document.getAnimations()){a.pause();a.clock=(a.clock??0)+ms;if(a.clock>=a.effect.getComputedTiming().endTime)a.finish();else a.currentTime=a.clock}r()})),[X(s),{time:s+2,hold:heat[Math.round(s*60)]},on(s),1000/FPS])
    const {data}=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:97,clip:{x:0,y:0,width:1280,height:720,scale:draft?1:1.5}});if(!ff.stdin.write(Buffer.from(data,'base64')))await new Promise(r=>{ff.stdin.once('drain',r);ff.once('close',r)});if(i%300===299)console.log(`${i+1} of ${n}, ${((Date.now()-t0)/1000).toFixed(0)} s`)}
  ff.stdin.end();if(dead===null)await new Promise(r=>ff.once('close',r));await b.close();if(dead)stop('ffmpeg failed');console.log(path.relative(here,out),`${(n/FPS).toFixed(1)} s`,bad.length?'ERRORS '+bad.join(' | '):'')
}

function parts(){ // what is inside a .glb: names to use with k.pick
  const d=read(plain[0]??stop('which file? node site.mjs parts model.glb'));if(d.toString('latin1',0,4)!=='glTF')stop('not a .glb file');const j=JSON.parse(d.toString('utf8',20,20+d.readUInt32LE(12))),use=j.extensionsUsed??[]
  console.log(`${(d.length/1e6).toFixed(1)} MB, ${j.meshes?.length??0} meshes, ${j.images?.length??0} pictures`);if(j.asset?.copyright||j.asset?.extras)console.log('credit:',JSON.stringify(j.asset.extras??j.asset.copyright))
  for(const e of use)if(/draco|basisu/i.test(e))console.log(`PROBLEM: uses ${e}. Open it in Blender and export again without compression.`)
  let sum=0;const seen=new Map();(j.nodes??[]).forEach(n=>{if(n.mesh===undefined)return;const m=j.meshes[n.mesh],tri=m.primitives.reduce((s,q)=>s+(j.accessors[q.indices??q.attributes.POSITION].count/3),0);sum+=tri;const key=n.name??m.name;seen.set(key,(seen.get(key)??0)+tri)})
  ;[...seen].sort((a,b)=>b[1]-a[1]).slice(0,80).forEach(([n,t])=>console.log(String(Math.round(t)).padStart(9),n));console.log(`${Math.round(sum)} triangles${sum>6e5?'. Too many for a phone: use Decimate in Blender':''}`)
}
const run={build,look:async()=>{build();await look()},check:async()=>{build();await check()},video:async()=>{build();await video()},parts}[cmd];if(!run)stop('commands: build, look, check, video, parts');await run()
