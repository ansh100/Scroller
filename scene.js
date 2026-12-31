// F-35A Lightning II — procedural Three.js 3D dissection for Scroll Site 1.0.
// Unofficial concept, not made by Lockheed Martin. Built procedurally in Three.js.
// Coordinate system: x = starboard/right, y = up, z = nose (+1.50) to exhaust (-1.38). Length ~2.88 units, Span ~2.12 units.
export default async function build(k){
  const {T,hero}=k,PI=Math.PI,S=Math.sin,C=Math.cos,mix=k.mix,clamp=k.clamp

  // ----- deterministic PRNG & procedural Have Glass V RAM / titanium / radar textures -----
  const rnd=(()=>{let s=1337;return()=>(s=s*16807%2147483647)/2147483647})()

  const makeRamMaps=()=>{
    const W=1024,H=1024
    const col=k.draw(W,H,(g)=>{
      g.fillStyle='#464c56';g.fillRect(0,0,W,H)
      // subtle panel tonal shifts (stealth composite patches)
      for(let i=0;i<32;i++){
        const x=rnd()*W,y=rnd()*H,w=80+rnd()*220,h=60+rnd()*190
        g.fillStyle=rnd()>.5?'rgba(92,100,112,0.16)':'rgba(34,38,45,0.18)'
        g.fillRect(x,y,w,h)
      }
      // fine matte RAM micro-grain
      for(let i=0;i<18000;i++){
        const v=56+rnd()*36|0
        g.fillStyle=`rgba(${v},${v+3},${v+7},0.22)`
        g.fillRect(rnd()*W,rnd()*H,1+rnd()*2.2,1+rnd()*2.2)
      }
      // lighter neutral-grey sawtooth stealth panel tape seams
      const sawtooth=(y0,amp,step,thick)=>{
        g.strokeStyle='#6e7684';g.lineWidth=thick;g.beginPath()
        for(let x=-step;x<=W+step;x+=step){g.lineTo(x,y0);g.lineTo(x+step*.5,y0+amp)}
        g.stroke()
        g.strokeStyle='#262a30';g.lineWidth=1.4;g.beginPath()
        for(let x=-step;x<=W+step;x+=step){g.lineTo(x,y0);g.lineTo(x+step*.5,y0+amp)}
        g.stroke()
      }
      for(const y of [130,310,512,720,890]) sawtooth(y,20,48,9)
      g.save();g.translate(W/2,H/2);g.rotate(PI/2);g.translate(-W/2,-H/2)
      for(const y of [160,420,680,910]) sawtooth(y,18,56,8)
      g.restore()
      // flush diamond/trapezoidal maintenance hatches
      const hatch=(cx,cy,rw,rh)=>{
        g.save();g.translate(cx,cy)
        g.fillStyle='#505763';g.strokeStyle='#788190';g.lineWidth=6
        g.beginPath()
        g.moveTo(-rw,0);g.lineTo(-rw*.45,-rh);g.lineTo(rw*.45,-rh);g.lineTo(rw,0);g.lineTo(rw*.45,rh);g.lineTo(-rw*.45,rh);g.closePath()
        g.fill();g.stroke()
        g.strokeStyle='#23272e';g.lineWidth=1.3;g.stroke()
        g.restore()
      }
      hatch(256,220,56,32);hatch(760,220,56,32);hatch(512,415,68,36);hatch(270,615,50,30);hatch(750,615,50,30);hatch(512,810,60,32)
      // subtle low-vis stencil markings
      g.fillStyle='rgba(154,164,178,0.32)'
      for(let i=0;i<60;i++) g.fillRect(40+rnd()*(W-80),40+rnd()*(H-80),8+rnd()*14,2)
    },true)

    const bump=k.draw(W,H,(g)=>{
      g.fillStyle='#808080';g.fillRect(0,0,W,H)
      for(let i=0;i<18000;i++){
        const v=112+rnd()*32|0;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(rnd()*W,rnd()*H,2,2)
      }
      const seam=(y0,amp,step)=>{
        g.strokeStyle='#a6a6a6';g.lineWidth=9;g.beginPath()
        for(let x=-step;x<=W+step;x+=step){g.lineTo(x,y0);g.lineTo(x+step*.5,y0+amp)}
        g.stroke()
        g.strokeStyle='#282828';g.lineWidth=2.4;g.beginPath()
        for(let x=-step;x<=W+step;x+=step){g.lineTo(x,y0);g.lineTo(x+step*.5,y0+amp)}
        g.stroke()
      }
      for(const y of [130,310,512,720,890]) seam(y,20,48)
      g.save();g.translate(W/2,H/2);g.rotate(PI/2);g.translate(-W/2,-H/2)
      for(const y of [160,420,680,910]) seam(y,18,56)
      g.restore()
      g.fillStyle='#525252'
      for(let y=64;y<H;y+=128) for(let x=32;x<W;x+=42){g.beginPath();g.arc(x,y,2.2,0,7);g.fill()}
    },false)

    const rough=k.draw(W,H,(g)=>{
      g.fillStyle='#a8a8a8';g.fillRect(0,0,W,H)
      for(let i=0;i<44;i++){
        const v=142+rnd()*50|0;g.fillStyle=`rgba(${v},${v},${v},0.28)`
        g.fillRect(rnd()*W,rnd()*H,80+rnd()*180,80+rnd()*180)
      }
      g.strokeStyle='#7a7a7a';g.lineWidth=9
      for(const y of [130,310,512,720,890]){
        g.beginPath();for(let x=-48;x<=W+48;x+=48){g.lineTo(x,y);g.lineTo(x+24,y+20)};g.stroke()
      }
    },false)

    for(const t of [col,bump,rough]){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1.8,2.2)}
    return {col,bump,rough}
  }
  const ramMaps=makeRamMaps()

  const tiBump=k.draw(512,512,(g)=>{
    g.fillStyle='#808080';g.fillRect(0,0,512,512)
    for(let y=0;y<512;y+=2){
      const v=104+rnd()*48|0;g.fillStyle=`rgba(${v},${v},${v},0.45)`;g.fillRect(0,y,512,1.6)
    }
    g.strokeStyle='#383838';g.lineWidth=3
    for(const y of [128,256,384]){g.beginPath();g.moveTo(0,y);g.lineTo(512,y);g.stroke()}
    g.fillStyle='#b8b8b8'
    for(const y of [118,138,246,266,374,394]) for(let x=16;x<512;x+=28){g.beginPath();g.arc(x,y,2.4,0,7);g.fill()}
  },false)
  tiBump.wrapS=tiBump.wrapT=T.RepeatWrapping;tiBump.repeat.set(2,2)

  // AN/APG-81 AESA phased-array TRM radar plate texture
  const radarTex=k.draw(512,512,(g,W,H)=>{
    g.fillStyle='#1b1916';g.fillRect(0,0,W,H)
    const cx=W/2,cy=H/2
    const bg=g.createRadialGradient(cx,cy,16,cx,cy,W*.48)
    bg.addColorStop(0,'#4f3f26');bg.addColorStop(.72,'#2c2419');bg.addColorStop(1,'#141518')
    g.fillStyle=bg;g.beginPath();g.arc(cx,cy,W*.47,0,7);g.fill()
    const step=12.5
    for(let y=28;y<H-28;y+=step*.866){
      const row=Math.round(y/(step*.866))
      for(let x=28;x<W-28;x+=step){
        const px=x+(row%2?step/2:0),py=y
        if(Math.hypot(px-cx,py-cy)>W*.41) continue
        const q=((px*13+py*7)%5)/5
        g.fillStyle=q>.72?'#dba84e':q>.35?'#ab7d34':'#725326'
        g.fillRect(px-3.8,py-3.2,7.6,6.4)
        g.fillStyle='#241c12';g.fillRect(px-1.4,py-1.4,2.8,2.8)
      }
    }
    g.strokeStyle='#9ea6b0';g.lineWidth=14;g.beginPath();g.arc(cx,cy,W*.44,0,7);g.stroke()
    g.strokeStyle='#ff7c3a';g.lineWidth=2.5;g.beginPath();g.arc(cx,cy,W*.415,0,7);g.stroke()
    g.fillStyle='#d8dee6'
    for(let i=0;i<16;i++){const a=i/16*2*PI;g.beginPath();g.arc(cx+C(a)*W*.44,cy+S(a)*W*.44,4.5,0,7);g.fill()}
  },true)

  // Live animated Panoramic Cockpit Display (k.screen) — switches to afterburner combat telemetry on hold
  const pcdMat=k.screen(512,256,(g,s,W,H)=>{
    const ab=s.hold
    g.fillStyle=ab>.25?'#180a04':'#041118';g.fillRect(0,0,W,H)
    g.strokeStyle=ab>.25?'rgba(255,107,43,0.34)':'rgba(46,220,175,0.24)';g.lineWidth=1.5
    g.strokeRect(8,8,W-16,H-16)
    g.beginPath();g.moveTo(W*.34,8);g.lineTo(W*.34,H-8);g.moveTo(W*.67,8);g.lineTo(W*.67,H-8);g.stroke()

    const primary=ab>.25?'#ff7838':'#39f2c2',accentCol=ab>.25?'#ffd28c':'#7be4ff'
    // Left pane: AN/APG-81 AESA Radar scope
    g.save();g.translate(W*.17,H*.56)
    for(const r of [24,48,72]){g.strokeStyle=ab>.25?'rgba(255,115,48,0.38)':'rgba(57,242,194,0.28)';g.beginPath();g.arc(0,0,r,-PI*.85,-PI*.15);g.stroke()}
    const sweep=-PI*.5+S(s.time*(2.2+ab*4.5))*.95
    g.strokeStyle=primary;g.lineWidth=2.5;g.beginPath();g.moveTo(0,0);g.lineTo(C(sweep)*76,S(sweep)*76);g.stroke()
    for(const[bx,by]of[[-24,-42],[18,-56],[36,-28]]){
      g.fillStyle=ab>.25?'#ff4422':'#5cffc4';g.fillRect(bx-3,by-3,6,6)
      if(ab>.25){g.strokeStyle='#ffd08a';g.lineWidth=1.5;g.strokeRect(bx-7,by-7,14,14)}
    }
    g.restore()
    g.fillStyle=primary;g.font='700 14px monospace';g.fillText(ab>.25?'AESA LOCK':'AESA SCAN',18,28)

    // Center pane: Artificial horizon + Mach
    g.save();g.translate(W*.5,H*.52);g.rotate(S(s.time*.9)*.08)
    g.strokeStyle=accentCol;g.lineWidth=2
    for(let y=-44;y<=44;y+=22){const len=y===0?52:26;g.beginPath();g.moveTo(-len,y);g.lineTo(-8,y);g.moveTo(8,y);g.lineTo(len,y);g.stroke()}
    g.strokeStyle=primary;g.lineWidth=2.5
    g.beginPath();g.moveTo(-16,0);g.lineTo(-6,0);g.lineTo(0,6);g.lineTo(6,0);g.lineTo(16,0);g.stroke()
    g.restore()
    const mach=(0.92+ab*0.68).toFixed(2)
    g.fillStyle='#eef5f8';g.font='700 22px monospace';g.fillText('M '+mach,W*.37,42)
    g.fillStyle=primary;g.font='700 13px monospace';g.fillText(ab>.25?'MAX AFTERBURNER':'MIL CRUISE',W*.37,H-20)

    // Right pane: F135 Engine & Weapons Bay status
    const rpm=Math.round(78+ab*26),egt=Math.round(640+ab*380),kn=Math.round(118+ab*73)
    g.fillStyle=primary;g.font='700 14px monospace';g.fillText('F135-PW-100',W*.70,28)
    g.fillStyle='#e8eff5';g.font='700 18px monospace'
    g.fillText(`RPM  ${rpm}%`,W*.70,64)
    g.fillText(`EGT  ${egt}C`,W*.70,92)
    g.fillText(`THR  ${kn} kN`,W*.70,120)
    g.fillStyle='rgba(255,255,255,0.14)';g.fillRect(W*.70,136,126,18)
    g.fillStyle=ab>.25?'#ff6b2b':'#39f2c2';g.fillRect(W*.70,136,126*clamp(0.55+ab*0.45),18)
    g.fillStyle=accentCol;g.font='700 12px monospace'
    g.fillText('BAY L: AIM-120 · GBU-31',W*.70,186)
    g.fillText('BAY R: AIM-120 · GBU-31',W*.70,206)
    g.fillStyle=ab>.25?'#ffd08a':'#5cffc4'
    g.fillText(ab>.25?'GAU-22 ARMED · AB ON':'DAS 360 · EOTS RDY',W*.70,232)
  },20)

  // ----- materials (matte charcoal RAM with subtle metallic sheen, never smooth plastic) -----
  const ramSkin=k.mat({color:0x525864,metal:.26,rough:.64,map:ramMaps.col,bumpMap:ramMaps.bump,bumpScale:.012,roughnessMap:ramMaps.rough,coat:.06,clearcoatRoughness:.55,side:T.DoubleSide})
  const ramDark=k.mat({color:0x323740,metal:.30,rough:.62,bumpMap:ramMaps.bump,bumpScale:.008,coat:.06,side:T.DoubleSide})
  const ramTrim=k.mat({color:0x68707d,metal:.36,rough:.52,bumpMap:tiBump,bumpScale:.005,coat:.08,side:T.DoubleSide})
  const dsiBumpMat=k.mat({color:0x5b6270,metal:.32,rough:.56,bumpMap:ramMaps.bump,bumpScale:.008,coat:.08,side:T.DoubleSide})
  const tiBright=k.mat({color:0xa8b0ba,metal:.92,rough:.30,bumpMap:tiBump,bumpScale:.008,side:T.DoubleSide})
  const tiDark=k.mat({color:0x464b54,metal:.88,rough:.34,bumpMap:tiBump,bumpScale:.007,side:T.DoubleSide})
  const tiHeat=k.mat({color:0x8a6d58,metal:.92,rough:.25,bumpMap:tiBump,bumpScale:.006,side:T.DoubleSide})
  const tiNozzle=k.mat({color:0x343840,metal:.90,rough:.28,bumpMap:tiBump,bumpScale:.008,side:T.DoubleSide})
  const copperMat=k.mat({color:0xc98349,metal:.92,rough:.26})
  const bayWhite=k.mat({color:0xdce1e8,metal:.14,rough:.44,bumpMap:tiBump,bumpScale:.004,side:T.DoubleSide})
  const cockpitMat=k.mat({color:0x1a1d23,metal:.24,rough:.74})
  const canopyGlass=k.glass({color:0xd6a446,metalness:.52,roughness:.05,opacity:.48,clearcoat:1,clearcoatRoughness:.03,side:T.DoubleSide})
  const sapphireMat=k.mat({color:0x1c4c86,metal:.88,rough:.05,coat:1,glow:0x2b82ff,power:.50})
  const radarMat=k.mat({color:0xffffff,metal:.68,rough:.32,map:radarTex,bumpMap:tiBump,bumpScale:.004})
  const amraamMat=k.mat({color:0xdce0e6,metal:.26,rough:.34})
  const jdamMat=k.mat({color:0x4d5642,metal:.26,rough:.52})
  const bandYellow=k.mat({color:0xe5b82e,metal:.15,rough:.42})
  const navRed=k.mat({color:0xff2820,rough:.2,glow:0xff2418,power:1.6})
  const navGreen=k.mat({color:0x18e068,rough:.2,glow:0x18ff72,power:1.6})
  const navWhite=k.mat({color:0xffffff,rough:.2,glow:0xe8f4ff,power:1.4})
  const combustorGlow=k.mat({color:0xff6a24,rough:.3,glow:0xff5a18,power:.8})
  const flameRingMat=k.mat({color:0xff9044,metal:.6,rough:.3,glow:0xff6a20,power:.9})
  const abCoreMat=new T.MeshBasicMaterial({color:0xff8f3d,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false})
  const abInnerMat=new T.MeshBasicMaterial({color:0xfff2d8,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false})
  const abDiamondMat=new T.MeshBasicMaterial({color:0xffc284,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})

  // ----- geometry helpers: lofted stealth skins & airfoils -----
  const loft=(sections,closeRing=true,capStart=false,capEnd=false)=>{
    const N=sections.length,M=sections[0].pts.length
    const pos=[],uv=[],idx=[]
    for(let i=0;i<N;i++){
      const s=sections[i],v=i/(N-1)
      for(let j=0;j<M;j++){
        const [x,y]=s.pts[j]
        pos.push(x,y,s.z);uv.push(j/(M-1),v)
      }
    }
    const ringCount=closeRing?M:M-1
    for(let i=0;i<N-1;i++){
      for(let j=0;j<ringCount;j++){
        const j2=(j+1)%M
        const a=i*M+j,b=i*M+j2,c=(i+1)*M+j,d=(i+1)*M+j2
        idx.push(a,c,b,b,c,d)
      }
    }
    if(capStart){
      const ci=pos.length/3
      let cx=0,cy=0;for(const[x,y]of sections[0].pts){cx+=x;cy+=y};cx/=M;cy/=M
      pos.push(cx,cy,sections[0].z);uv.push(.5,0)
      for(let j=0;j<ringCount;j++) idx.push(ci,j,(j+1)%M)
    }
    if(capEnd){
      const ci=pos.length/3,base=(N-1)*M
      let cx=0,cy=0;for(const[x,y]of sections[N-1].pts){cx+=x;cy+=y};cx/=M;cy/=M
      pos.push(cx,cy,sections[N-1].z);uv.push(.5,1)
      for(let j=0;j<ringCount;j++) idx.push(ci,base+(j+1)%M,base+j)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(idx);g.computeVertexNormals()
    return g
  }

  const upperArc=(w,yChine,yTop,shoulder=0,steps=16)=>{
    const pts=[]
    for(let i=0;i<=steps;i++){
      const u=(i/steps)*2-1,ax=Math.abs(u),x=u*w
      const dome=Math.pow(Math.max(0,1-ax*ax),0.64)
      const hump=shoulder*Math.exp(-Math.pow((ax-0.46)/0.22,2))
      pts.push([x,yChine+(yTop-yChine)*dome+hump])
    }
    return pts
  }

  const lowerArc=(w,yChine,yBelly,steps=16)=>{
    const pts=[]
    for(let i=0;i<=steps;i++){
      const u=(i/steps)*2-1,ax=Math.abs(u),x=u*w
      const drop=ax<0.60?1:Math.max(0,1-((ax-0.60)/0.40)**1.6)
      pts.push([x,yChine+(yBelly-yChine)*drop])
    }
    return pts
  }

  const airfoilWing=(rootZ0,rootZ1,tipZ0,tipZ1,x0,x1,thickRoot,thickTip,yRoot=0,yTip=0)=>{
    const secs=[],chordPts=14
    for(let s=0;s<=6;s++){
      const f=s/6
      const x=mix(x0,x1,f),z0=mix(rootZ0,tipZ0,f),z1=mix(rootZ1,tipZ1,f),th=mix(thickRoot,thickTip,f),y0=mix(yRoot,yTip,f)
      const pts=[]
      for(let i=0;i<=chordPts;i++){
        const c=i/chordPts,z=mix(z0,z1,c),h=Math.sin(Math.pow(c,0.72)*PI)*th*.56
        pts.push([z,y0+h])
      }
      for(let i=chordPts-1;i>=1;i--){
        const c=i/chordPts,z=mix(z0,z1,c),h=Math.sin(Math.pow(c,0.72)*PI)*th*.44
        pts.push([z,y0-h])
      }
      secs.push({x,pts})
    }
    const N=secs.length,M=secs[0].pts.length,pos=[],uv=[],idx=[]
    for(let i=0;i<N;i++){
      const sec=secs[i],v=i/(N-1)
      for(let j=0;j<M;j++){const[z,y]=sec.pts[j];pos.push(sec.x,y,z);uv.push(j/M,v)}
    }
    for(let i=0;i<N-1;i++)for(let j=0;j<M;j++){
      const j2=(j+1)%M,a=i*M+j,b=i*M+j2,c=(i+1)*M+j,d=(i+1)*M+j2
      if(x1>x0) idx.push(a,b,c,b,d,c); else idx.push(a,c,b,b,c,d)
    }
    const ci=pos.length/3,base=(N-1)*M
    let cz=0,cy=0;for(const[z,y]of secs[N-1].pts){cz+=z;cy+=y};cz/=M;cy/=M
    pos.push(secs[N-1].x,cy,cz);uv.push(.5,1)
    for(let j=0;j<M;j++){
      const j2=(j+1)%M
      if(x1>x0) idx.push(ci,base+j,base+j2); else idx.push(ci,base+j2,base+j)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(idx);g.computeVertexNormals()
    return g
  }

  // =========================================================================
  // 1. INTERNAL CORE (Anchored in hero: keel, ribs, radar, EOTS, DAS, cockpit, cannon, weapons bays, F135)
  // =========================================================================
  const core=k.group()

  // Lower chined stealth fuselage keel / tub
  {
    const bellySecs=[
      {z:.92, pts:lowerArc(.190,-.008,-.102)},
      {z:.72, pts:lowerArc(.255,-.010,-.125)},
      {z:.44, pts:lowerArc(.335,-.015,-.136)},
      {z:.22, pts:lowerArc(.425,-.018,-.138)},
      {z:-.12,pts:lowerArc(.445,-.018,-.138)},
      {z:-.55,pts:lowerArc(.420,-.018,-.134)},
      {z:-.86,pts:lowerArc(.345,-.014,-.120)},
      {z:-1.12,pts:lowerArc(.248,-.004,-.098)},
    ]
    k.add(loft(bellySecs,false,true,true),ramSkin,0,core)
    // fine chine edge highlight trim
    for(const sx of [-1,1]){
      const pts=[[sx*.190,-.008,.92],[sx*.255,-.010,.72],[sx*.335,-.015,.44],[sx*.425,-.018,.22],[sx*.445,-.018,-.12],[sx*.420,-.018,-.55],[sx*.345,-.014,-.86],[sx*.248,-.004,-1.12]]
      k.add(k.tube(pts,.0042),ramTrim,0,core)
    }
    // central keel spine between the twin internal weapons bays
    k.add(k.block(.064,.125,.82,.008),tiBright,[0,-.074,-.16],core)
    // twin stealth rear horizontal tailbooms flanking the F135 exhaust nozzle
    for(const sx of [-1,1]){
      const boom=k.add(k.block(.125,.088,.36,.018),ramSkin,[sx*.23,.005,-1.05],core)
      boom.rotation.y=-sx*.14
    }
  }

  // Brushed-titanium internal fuselage frame ribs, longerons & wing carry-through spars
  {
    const ribSpecs=[
      {z:.89,w:.175,h:.11},{z:.68,w:.240,h:.135},{z:.22,w:.395,h:.17},
      {z:-.02,w:.415,h:.18},{z:-.26,w:.415,h:.18},{z:-.50,w:.390,h:.17},
      {z:-.74,w:.335,h:.16},{z:-.96,w:.270,h:.145}
    ]
    for(const r of ribSpecs){
      const sh=new T.Shape()
      sh.moveTo(-r.w,-.05);sh.lineTo(-r.w*.86,r.h*.56);sh.quadraticCurveTo(0,r.h*1.12,r.w*.86,r.h*.56);sh.lineTo(r.w,-.05);sh.lineTo(r.w*.78,-.09);sh.lineTo(-r.w*.78,-.09);sh.closePath()
      if(r.z<.15){
        const hole=new T.Path().absarc(0,.018,Math.min(r.w*.42,.138),0,2*PI,true)
        sh.holes.push(hole)
      }
      k.add(k.plate(sh,.018,.003,18),tiBright,[0,0,r.z],core)
    }
    for(const sx of [-1,1]){
      k.add(k.block(.022,.026,1.65,.004),tiBright,[sx*.23,.076,-.12],core)
      k.add(k.block(.024,.024,1.55,.004),tiDark,[sx*.32,-.01,-.16],core)
    }
    for(const zs of [-.06,-.38]) k.add(k.block(.84,.042,.048,.006),tiBright,[0,.04,zs],core)
  }

  // AN/APG-81 AESA Phased-Array Radar (upward-tilted inside nose bulkhead)
  const radarGroup=k.group(core)
  radarGroup.position.set(0,.008,.93)
  {
    k.add(new T.CylinderGeometry(.148,.162,.032,36).rotateX(PI/2),tiBright,[0,0,-.03],radarGroup)
    const dish=k.group(radarGroup);dish.rotation.x=-.34;dish.position.set(0,.008,.032)
    k.add(new T.CylinderGeometry(.120,.126,.022,36).rotateX(PI/2),tiDark,0,dish)
    k.add(new T.CircleGeometry(.116,36),radarMat,[0,0,.012],dish)
    const radarRim=k.add(new T.TorusGeometry(.118,.005,12,48),k.mat({color:0xff8442,glow:0xff6b2b,power:.35}),[0,0,.013],dish)
    radarGroup.userData.rim=radarRim.material
    for(const sx of [-1,1]){
      k.add(k.tube([[sx*.06,.05,-.03],[sx*.09,.01,.005],[sx*.05,-.04,.01]],.007),copperMat,0,radarGroup)
    }
  }

  // Under-chin faceted sapphire EOTS (Electro-Optical Targeting System) prism
  const eotsGroup=k.group(core)
  eotsGroup.position.set(0,-.116,.84)
  {
    const base=new T.Shape();base.moveTo(-.056,0);base.lineTo(.056,0);base.lineTo(.044,-.062);base.lineTo(-.044,-.062);base.closePath()
    k.add(k.plate(base,.095,.006),ramDark,[0,.018,-.02],eotsGroup)
    const prism=new T.OctahedronGeometry(.054,0)
    prism.scale(.94,.70,1.38)
    k.add(prism,sapphireMat,[0,-.022,.028],eotsGroup)
    k.add(new T.SphereGeometry(.026,16,12),copperMat,[0,-.016,.024],eotsGroup)
  }

  // Six flush DAS (AN/AAQ-37 Distributed Aperture System) sapphire sensor windows
  const dasMats=[]
  {
    const dasPos=[
      [-.168,.040,.74,  0,-1.1,.25],
      [ .168,.040,.74,  0, 1.1,-.25],
      [-.305,.075,.04, -.3,-1.25,0],
      [ .305,.075,.04, -.3, 1.25,0],
      [0,-.140,.42,    PI/2,0,0],
      [0,.124,-.86,   -PI/2,0,0],
    ]
    for(const[x,y,z,rx,ry,rz]of dasPos){
      const g=k.group(core);g.position.set(x,y,z);g.rotation.set(rx,ry,rz)
      const m=sapphireMat.clone();dasMats.push(m)
      const bez=new T.Shape();bez.moveTo(0,.028);bez.lineTo(.022,0);bez.lineTo(0,-.028);bez.lineTo(-.022,0);bez.closePath()
      k.add(k.plate(bez,.008,.002),tiBright,0,g)
      const win=new T.Shape();win.moveTo(0,.019);win.lineTo(.014,0);win.lineTo(0,-.019);win.lineTo(-.014,0);win.closePath()
      k.add(k.plate(win,.011,.001),m,[0,0,.002],g)
    }
  }

  // Detailed Cockpit + Martin-Baker US16E Ejection Seat + Live Panoramic Cockpit Display (k.screen)
  const cockpit=k.group(core)
  cockpit.position.set(0,.045,.48)
  {
    k.add(k.block(.22,.09,.44,.012),cockpitMat,[0,-.03,0],cockpit)
    for(const sx of [-1,1]){
      k.add(k.block(.042,.068,.38,.006),tiDark,[sx*.095,.006,.01],cockpit)
      k.add(k.block(.022,.005,.24,.001),k.mat({color:0x1b3a34,glow:0x2ee8b0,power:.65}),[sx*.095,.042,.02],cockpit)
    }
    k.add(k.block(.19,.042,.11,.01),cockpitMat,[0,.068,.165],cockpit)
    const pcd=k.add(new T.PlaneGeometry(.175,.088),pcdMat,[0,.036,.138],cockpit)
    pcd.rotation.x=-.26;pcd.rotation.y=PI
    const pcdFront=k.add(new T.PlaneGeometry(.175,.088),pcdMat,[0,.038,.140],cockpit)
    pcdFront.rotation.x=-.35
    const seat=k.group(cockpit);seat.position.set(0,.02,-.06);seat.rotation.x=-.34
    k.add(k.block(.098,.16,.042,.008),cockpitMat,[0,.04,-.02],seat)
    k.add(k.block(.104,.032,.11,.008),cockpitMat,[0,-.035,.035],seat)
    k.add(k.block(.088,.062,.058,.01),tiDark,[0,.135,-.018],seat)
    k.add(k.block(.032,.014,.014,.004),bandYellow,[0,-.022,.088],seat)
    for(const sx of [-1,1]) k.add(k.block(.012,.14,.012,.003),tiBright,[sx*.044,.05,-.038],seat)
    k.add(new T.CylinderGeometry(.006,.008,.055,10),cockpitMat,[.082,.055,.04],cockpit)
    k.add(k.block(.022,.022,.038,.006),cockpitMat,[-.082,.052,.04],cockpit)
  }

  // Left-Shoulder GAU-22/A 25mm Four-Barrel Rotary Cannon + Helical Ammo Drum
  const cannonGroup=k.group(core)
  cannonGroup.position.set(-.225,.074,.03)
  const cannonBarrels=k.group(cannonGroup)
  {
    for(let i=0;i<4;i++){
      const a=i*PI/2+PI/4
      k.add(new T.CylinderGeometry(.008,.008,.38,10).rotateX(PI/2),tiDark,[C(a)*.016,S(a)*.016,.15],cannonBarrels)
    }
    for(const zb of [.04,.18,.32]) k.add(new T.CylinderGeometry(.028,.028,.014,20).rotateX(PI/2),tiBright,[0,0,zb],cannonBarrels)
    k.add(new T.CylinderGeometry(.038,.040,.12,20).rotateX(PI/2),tiDark,[0,0,-.06],cannonGroup)
    k.add(k.block(.046,.046,.09,.008),copperMat,[.024,.018,-.06],cannonGroup)
    const drum=k.add(new T.CylinderGeometry(.068,.068,.175,24).rotateX(PI/2),tiBright,[-.012,-.018,-.21],cannonGroup)
    drum.rotation.z=.2
    for(const zd of [-.27,-.23,-.19,-.15]) k.add(new T.TorusGeometry(.070,.005,8,24),copperMat,[-.012,-.018,zd],cannonGroup)
    k.add(k.block(.05,.038,.09,.005),tiHeat,[.02,-.005,-.12],cannonGroup)
  }

  // Twin Internal Weapons Bays (white structural cavities anchored in core + trapeze ordnance rack that drops cleanly into view on dissection!)
  {
    for(const sx of [-1,1]){
      const bay=k.group(core);bay.position.set(sx*.162,-.064,-.16)
      k.add(k.block(.22,.014,.70,.004),bayWhite,[0,.052,0],bay)
      k.add(k.block(.012,.11,.70,.003),bayWhite,[sx*.108,0,0],bay)
      k.add(k.block(.22,.11,.014,.003),bayWhite,[0,0,.345],bay)
      k.add(k.block(.22,.11,.014,.003),bayWhite,[0,0,-.345],bay)
      for(const zb of [-.22,0,.22]) k.add(k.block(.21,.018,.014,.003),tiBright,[0,.042,zb],bay)
      k.add(k.tube([[sx*.075,.04,.30],[sx*.075,.04,-.30]],.004),copperMat,0,bay)
    }
  }
  const weaponsRack=k.group()
  {
    const buildAMRAAM=(to,x,y,z)=>{
      const m=k.group(to);m.position.set(x,y,z)
      k.add(new T.CylinderGeometry(.017,.017,.48,16).rotateX(PI/2),amraamMat,0,m)
      k.add(new T.ConeGeometry(.017,.082,16).rotateX(PI/2),ramTrim,[0,0,.28],m)
      k.add(new T.CylinderGeometry(.0178,.0178,.020,16).rotateX(PI/2),bandYellow,[0,0,.13],m)
      k.add(new T.CylinderGeometry(.0178,.0178,.018,16).rotateX(PI/2),copperMat,[0,0,-.04],m)
      for(let i=0;i<4;i++){
        const f1=k.add(new T.BoxGeometry(.003,.052,.06),tiDark,[0,0,.02],m);f1.rotation.z=i*PI/2+PI/4
        const f2=k.add(new T.BoxGeometry(.003,.058,.052),tiDark,[0,0,-.20],m);f2.rotation.z=i*PI/2+PI/4
      }
      return m
    }
    const buildJDAM=(to,x,y,z)=>{
      const b=k.group(to);b.position.set(x,y,z)
      const prof=[[0,.27],[.018,.25],[.035,.18],[.043,.08],[.043,-.09],[.033,-.19],[.024,-.26],[0,-.26]]
      k.add(k.turned(prof,20),jdamMat,0,b)
      k.add(new T.CylinderGeometry(.036,.036,.018,16).rotateX(PI/2),bandYellow,[0,0,.15],b)
      k.add(new T.CylinderGeometry(.029,.034,.11,16).rotateX(PI/2),ramTrim,[0,0,-.20],b)
      for(let i=0;i<4;i++){
        const s=k.add(new T.BoxGeometry(.003,.070,.15),ramTrim,[0,0,-.02],b);s.rotation.z=i*PI/2+PI/4
        const t=k.add(new T.BoxGeometry(.004,.098,.065),tiDark,[0,0,-.23],b);t.rotation.z=i*PI/2+PI/4
      }
      return b
    }
    for(const sx of [-1,1]){
      // pneumatic trapeze launcher pylons + AIM-120 AMRAAM & GBU-31 JDAM
      k.add(k.block(.022,.055,.32,.004),bayWhite,[sx*.162,-.042,-.16],weaponsRack)
      buildJDAM(weaponsRack,sx*.125,-.078,-.17)
      buildAMRAAM(weaponsRack,sx*.210,-.084,-.12)
    }
  }

  // Pratt & Whitney F135-PW-100 Turbofan Engine Core (multi-stage compressor/turbine + combustor + flameholders + sleek serrated variable nozzle)
  const engine=k.group(core)
  engine.position.set(0,.012,-.62)
  const rotors=[]
  const nozzleOuterPetals=[],nozzleInnerPetals=[]
  {
    const makeBladeStage=(z,rInner,rOuter,nBlades,mat,twist=.42,speed=1)=>{
      const g=k.group(engine);g.position.z=z
      k.add(new T.CylinderGeometry(rInner,rInner,.026,20).rotateX(PI/2),tiBright,0,g)
      const bladeGeo=new T.BoxGeometry(.004,rOuter-rInner,.028)
      const im=new T.InstancedMesh(bladeGeo,mat,nBlades),o=new T.Object3D()
      for(let i=0;i<nBlades;i++){
        const a=i/nBlades*2*PI
        o.position.set(C(a)*(rInner+rOuter)/2,S(a)*(rInner+rOuter)/2,0)
        o.rotation.set(0,twist,a-PI/2)
        o.updateMatrix();im.setMatrixAt(i,o.matrix)
      }
      g.add(im)
      rotors.push({g,speed})
      return g
    }

    k.add(new T.ConeGeometry(.046,.10,24).rotateX(PI/2),tiBright,[0,0,.38],engine)
    makeBladeStage(.30,.042,.142,22,tiBright,.48, 1.0)
    makeBladeStage(.23,.046,.136,26,tiBright,-.42,-1.15)
    makeBladeStage(.16,.050,.130,28,tiDark,.45, 1.35)

    for(const zc of [.33,.20,.08,-.06,-.24,-.44]) k.add(new T.TorusGeometry(.148,.009,10,36),tiDark,[0,0,zc],engine)
    const cradle=new T.CylinderGeometry(.152,.146,.74,28,1,true,PI*.65,PI*.7)
    cradle.rotateX(PI/2);k.add(cradle,tiDark,[0,0,-.06],engine)
    for(const sx of [-1,1]){
      k.add(k.tube([[sx*.155,.04,.28],[sx*.165,.02,0],[sx*.158,-.03,-.38]],.008),copperMat,0,engine)
      k.add(k.tube([[sx*.148,-.06,.24],[sx*.162,-.07,-.10],[sx*.152,-.06,-.42]],.006),tiBright,0,engine)
    }

    // Combustor chamber
    k.add(new T.CylinderGeometry(.114,.120,.18,28,1,true).rotateX(PI/2),combustorGlow,[0,0,.02],engine)
    for(let i=0;i<12;i++){
      const a=i/12*2*PI
      k.add(k.block(.01,.01,.19,.002),tiHeat,[C(a)*.128,S(a)*.128,.02],engine)
    }

    // 2-stage turbine rotors + tailcone
    makeBladeStage(-.11,.048,.132,28,tiHeat,.52, 1.65)
    makeBladeStage(-.19,.044,.138,26,tiHeat,-.48,-1.55)
    k.add(new T.ConeGeometry(.044,.14,20).rotateX(-PI/2),tiHeat,[0,0,-.29],engine)

    // Afterburner augmentor duct & concentric flameholder spray rings
    const abDuct=new T.CylinderGeometry(.146,.142,.28,32,1,true,PI*.55,PI*.9)
    abDuct.rotateX(PI/2);k.add(abDuct,tiHeat,[0,0,-.38],engine)
    for(const [zf,rf] of [[-.28,.100],[-.35,.114],[-.42,.084]]) k.add(new T.TorusGeometry(rf,.008,10,32),flameRingMat,[0,0,zf],engine)
    for(let i=0;i<8;i++){
      const a=i/8*2*PI
      const sp=k.add(k.block(.007,.108,.014,.002),flameRingMat,[C(a)*.062,S(a)*.062,-.35],engine)
      sp.rotation.z=a-PI/2
    }

    // Sleek Serrated Variable Exhaust Nozzle (petals point cleanly AFT along -Z and pivot radially INWARD on hold!)
    // Build sawtooth outer petal geometry directly with thickness along X, width along Y, length along -Z (0 to -0.25)
    const buildPetalGeo=(w0,w1,len,toothLen,thick)=>{
      const sh=new T.Shape()
      // Shape in XY: x = tangential width, y = length (0 to -(len+toothLen))
      sh.moveTo(-w0,0);sh.lineTo(w0,0);sh.lineTo(w1,-len);sh.lineTo(0,-(len+toothLen));sh.lineTo(-w1,-len);sh.closePath()
      const g=k.plate(sh,thick,.002,4)
      // Rotate so shape's X -> +Y (tangential), shape's Y -> +Z (so -len becomes -Z aft!), thickness Z -> +X (radial)!
      // Matrix: (x, y, z) -> (z, x, y) is a proper +1 determinant rotation!
      const p=g.attributes.position,n=g.attributes.normal
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
        p.setXYZ(i,z,x,y)
        if(n){const nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i);n.setXYZ(i,nz,nx,ny)}
      }
      g.computeBoundingBox();g.computeBoundingSphere()
      return g
    }
    const outerPetalGeo=buildPetalGeo(.034,.026,.185,.058,.012)
    const innerPetalGeo=buildPetalGeo(.026,.020,.195,.030,.008)

    // Fixed nozzle transition shroud ring
    k.add(new T.CylinderGeometry(.150,.146,.10,36,1,true).rotateX(PI/2),tiNozzle,[0,0,-.46],engine)
    const nPetals=15
    for(let i=0;i<nPetals;i++){
      const a=i/nPetals*2*PI
      const op=k.group(engine);op.position.set(C(a)*.145,S(a)*.145,-.49);op.rotation.z=a
      k.add(outerPetalGeo,tiNozzle,0,op)
      nozzleOuterPetals.push(op)

      const ai=a+PI/nPetals
      const ip=k.group(engine);ip.position.set(C(ai)*.131,S(ai)*.131,-.50);ip.rotation.z=ai
      k.add(innerPetalGeo,tiHeat,0,ip)
      nozzleInnerPetals.push(ip)
    }

    // Afterburner Plasma Core & Mach Shock Diamonds
    const abPlume=k.group(engine);abPlume.position.set(0,0,-.56)
    const outerCone=k.add(new T.ConeGeometry(.126,1.38,28,1,true).rotateX(-PI/2),abCoreMat,[0,0,-.68],abPlume)
    const innerCone=k.add(new T.ConeGeometry(.078,1.02,24,1,true).rotateX(-PI/2),abInnerMat,[0,0,-.50],abPlume)
    const diamonds=[]
    for(let i=0;i<6;i++){
      const d=k.add(new T.OctahedronGeometry(.060*(1-i*.11),1),abDiamondMat,[0,0,-.16-i*.20],abPlume)
      d.scale.set(1,1,1.75);diamonds.push(d)
    }
    engine.userData={abPlume,outerCone,innerCone,diamonds}
  }

  // =========================================================================
  // 2. MOVABLE OUTER STEALTH ASSEMBLIES (Seamless when closed, staggered peel-back with k.part)
  // =========================================================================

  // 2A. Nose Radome (sharp chined stealth cone matching fuselage seam cleanly — no thick collar!)
  const radome=k.group()
  {
    const noseSecs=[
      {z:.915,pts:[...upperArc(.190,-.008,.112,0,16),...lowerArc(.190,-.008,-.102,16).reverse().slice(1,-1)]},
      {z:1.09,pts:[...upperArc(.142,-.006,.082,0,16),...lowerArc(.142,-.006,-.074,16).reverse().slice(1,-1)]},
      {z:1.27,pts:[...upperArc(.082,-.004,.046,0,16),...lowerArc(.082,-.004,-.042,16).reverse().slice(1,-1)]},
      {z:1.41,pts:[...upperArc(.028,-.002,.015,0,16),...lowerArc(.028,-.002,-.014,16).reverse().slice(1,-1)]},
      {z:1.50,pts:Array.from({length:32},()=>[0,0])},
    ]
    k.add(loft(noseSecs,true,true,false),ramSkin,0,radome)
    // subtle radar-transparent darker nose tip cone & fine lightning diverter strips
    const tipSecs=[
      {z:1.38,pts:[...upperArc(.039,-.002,.022,0,14),...lowerArc(.039,-.002,-.020,14).reverse().slice(1,-1)]},
      {z:1.505,pts:Array.from({length:28},()=>[0,0])},
    ]
    k.add(loft(tipSecs,true,false,false),ramDark,0,radome)
    for(const sx of [-1,1]){
      k.add(k.tube([[sx*.190,-.008,.918],[sx*.082,-.004,1.27],[0,0,1.495]],.0035),ramTrim,0,radome)
    }
  }

  // 2B. Forward-Hinged Gold-Tinted Reflective Bubble Canopy (sleek fighter profile)
  const canopy=k.group()
  {
    const canSecs=[
      {z:.86, pts:upperArc(.112,.086,.098,0,14)},
      {z:.74, pts:upperArc(.146,.090,.186,0,14)},
      {z:.54, pts:upperArc(.156,.096,.234,0,14)},
      {z:.32, pts:upperArc(.144,.100,.212,0,14)},
      {z:.12, pts:upperArc(.116,.116,.168,0,14)},
    ]
    k.add(loft(canSecs,false,true,true),canopyGlass,0,canopy)
    // sleek flush dark-charcoal canopy sill frame & iconic internal F-35 canopy bow
    for(const sx of [-1,1]){
      k.add(k.tube([[sx*.112,.086,.86],[sx*.146,.090,.74],[sx*.156,.096,.54],[sx*.144,.100,.32],[sx*.116,.116,.12]],.0085),ramDark,0,canopy)
    }
    const bowPts=[];for(let i=0;i<=12;i++){const a=PI*(i/12);bowPts.push([C(a)*.150,.098+S(a)*.132,.52])}
    k.add(k.tube(bowPts,.010),ramDark,0,canopy)
  }

  // 2C. Upper Dorsal Stealth Fuselage Panels (muscular F-35 twin shoulders, gun blister & dorsal refueling receptacle)
  const dorsalSkin=k.group()
  {
    const dorSecs=[
      {z:.915,pts:upperArc(.190,-.008,.112,0,16)},
      {z:.74, pts:upperArc(.252,-.010,.112,.012,16)},
      {z:.44, pts:upperArc(.335,-.015,.118,.034,16)},
      {z:.18, pts:upperArc(.425,-.018,.164,.054,16)},
      {z:-.12,pts:upperArc(.445,-.018,.174,.058,16)},
      {z:-.38,pts:upperArc(.430,-.018,.168,.048,16)},
    ]
    k.add(loft(dorSecs,false,true,true),ramSkin,0,dorsalSkin)
    // aerodynamic left-shoulder GAU-22/A 25mm cannon blister & flush muzzle door
    const gunBlister=k.add(new T.SphereGeometry(.066,16,12),ramSkin,[-.225,.138,.05],dorsalSkin)
    gunBlister.scale.set(.82,.54,3.8)
    k.add(k.block(.020,.014,.04,.003),ramDark,[-.225,.130,.26],dorsalSkin)
    // dorsal aerial boom refueling receptacle
    const refuel=k.group(dorsalSkin);refuel.position.set(0,.170,-.04)
    k.add(k.block(.080,.014,.135,.005),ramTrim,0,refuel)
    k.add(k.block(.052,.016,.092,.004),ramDark,[0,.003,0],refuel)
    k.add(new T.CylinderGeometry(.016,.016,.02,16),tiBright,[0,.006,.01],refuel)
  }

  // 2D. Rear Upper Engine Bay Stealth Cowling (lifts cleanly away in Ch 2-4 to reveal F135 core!)
  const aftShroud=k.group()
  {
    const aftSecs=[
      {z:-.36,pts:upperArc(.430,-.018,.168,.048,16)},
      {z:-.62,pts:upperArc(.395,-.018,.164,.036,16)},
      {z:-.88,pts:upperArc(.330,-.012,.152,.018,16)},
      {z:-1.12,pts:upperArc(.242,-.004,.144,0,16)},
    ]
    k.add(loft(aftSecs,false,true,true),ramSkin,0,aftShroud)
    for(const sx of [-1,1]) k.add(k.block(.044,.012,.088,.003),ramDark,[sx*.17,.146,-.66],aftShroud)
  }

  // 2E. Blended Forward-Swept Diverterless Supersonic Inlets (DSI) with Sculpted Compression Bumps
  const buildIntake=(sx)=>{
    const g=k.group()
    // Authentic forward-swept rhomboid stealth intake fairing hugging the side fuselage into the wing root
    const cowlSecs=[
      {z:.48, pts:[[sx*.265,.060],[sx*.345,.046],[sx*.360,-.046],[sx*.282,-.082]]},
      {z:.32, pts:[[sx*.295,.076],[sx*.430,.048],[sx*.428,-.058],[sx*.318,-.094]]},
      {z:.04, pts:[[sx*.315,.082],[sx*.455,.042],[sx*.450,-.062],[sx*.332,-.096]]},
      {z:-.22,pts:[[sx*.305,.068],[sx*.425,.026],[sx*.420,-.054],[sx*.320,-.086]]},
    ]
    k.add(loft(cowlSecs,true,false,true),ramSkin,0,g)
    // sharp muted RAM cowl lip
    const lip=[[sx*.265,.060,.48],[sx*.345,.046,.48],[sx*.360,-.046,.48],[sx*.282,-.082,.48]]
    k.add(k.tube(lip,.0048),ramTrim,0,g)
    // sleek dark S-duct inlet opening recessed just behind the lip
    const throat=new T.Shape()
    throat.moveTo(sx*.274,.052);throat.lineTo(sx*.340,.040);throat.lineTo(sx*.353,-.040);throat.lineTo(sx*.288,-.074);throat.closePath()
    k.add(k.plate(throat,.04,.002),cockpitMat,[0,0,.45],g)
    // authentic sculpted DSI compression bump molded smoothly on the inner wall right inside the inlet throat!
    const bump=k.add(new T.SphereGeometry(.056,22,16),dsiBumpMat,[sx*.268,-.008,.455],g)
    bump.scale.set(.68,1.02,1.95)
    // subtle lighter RAM diverterless edge contour on the bump
    k.add(k.tube([[sx*.285,.038,.52],[sx*.304,-.006,.46],[sx*.290,-.058,.44]],.003),ramTrim,0,g)
    return g
  }
  const leftIntake=buildIntake(-1),rightIntake=buildIntake(1)

  // 2F. Broad Trapezoidal Stealth Wings with Flaperons, Titanium Root Lugs & Wingtip Nav Lights
  const buildWing=(sx)=>{
    const g=k.group()
    // authentic broad F-35A cropped-delta trapezoidal planform (span ±1.06)
    k.add(airfoilWing(.24,-.58,-.20,-.48,sx*.39,sx*1.06,.058,.018,-.004,-.012),ramSkin,0,g)
    // fine leading-edge RAM tape strip
    k.add(k.tube([[sx*.40,-.002,.235],[sx*1.055,-.012,-.20]],.0042),ramTrim,0,g)
    // trailing-edge flaperons
    k.add(airfoilWing(-.59,-.69,-.49,-.56,sx*.44,sx*.96,.024,.014,-.008,-.012),ramDark,0,g)
    // titanium wing-root carry-through attachment lugs (visible when separated!)
    for(const zl of [-.06,-.38]) k.add(k.block(.15,.032,.044,.005),tiBright,[sx*.34,-.004,zl],g)
    // glowing wingtip navigation lights (port red, starboard green) + white aft strobe
    k.add(k.block(.016,.012,.038,.004),sx<0?navRed:navGreen,[sx*1.062,-.012,-.22],g)
    k.add(k.block(.012,.010,.024,.003),navWhite,[sx*1.060,-.012,-.47],g)
    return g
  }
  const leftWing=buildWing(-1),rightWing=buildWing(1)

  // 2G. Twin Outward-Canted Vertical Tails + All-Moving Horizontal Stabilators
  const buildTail=(sx)=>{
    const g=k.group()
    const vfin=k.group(g);vfin.position.set(sx*.235,.038,-.88);vfin.rotation.z=-sx*.42
    const finGeo=airfoilWing(.20,-.24,-.06,-.32,0,.44,.032,.011,0,0)
    finGeo.rotateZ(PI/2)
    k.add(finGeo,ramSkin,0,vfin)
    k.add(k.tube([[0,0,.195],[0,.435,-.06]],.0038),ramTrim,0,vfin)
    k.add(k.block(.008,.34,.005,.001),ramDark,[0,.20,-.15],vfin)
    // all-moving horizontal stabilator
    k.add(airfoilWing(-.78,-1.16,-1.06,-1.28,sx*.25,sx*.74,.034,.012,.002,-.008),ramSkin,0,g)
    k.add(k.tube([[sx*.26,.002,-.785],[sx*.735,-.008,-1.06]],.0038),ramTrim,0,g)
    // titanium stabilator spindle shaft
    k.add(new T.CylinderGeometry(.014,.014,.14,12).rotateZ(PI/2),tiBright,[sx*.23,.002,-.95],g)
    return g
  }
  const leftTail=buildTail(-1),rightTail=buildTail(1)

  // 2H. Four Serrated Belly Weapons Bay Doors
  const buildBayDoor=(xHinge,width,signOut)=>{
    const g=k.group();g.position.set(xHinge,-.136,-.16)
    const sh=new T.Shape()
    const x0=0,x1=signOut*width
    sh.moveTo(x0,-.34);sh.lineTo(mix(x0,x1,.5),-.37);sh.lineTo(x1,-.34)
    sh.lineTo(x1,.34);sh.lineTo(mix(x0,x1,.5),.37);sh.lineTo(x0,.34);sh.closePath()
    const outer=k.add(k.plate(sh,.010,.002),ramSkin,[0,-.004,0],g)
    outer.rotation.x=PI/2
    k.add(k.block(width*.88,.006,.62,.002),bayWhite,[signOut*width*.5,.005,0],g)
    k.add(k.block(.012,.034,.014,.003),tiBright,[signOut*width*.15,.02,.20],g)
    return g
  }
  const doorLeftOuter=buildBayDoor(-.272,.116,1)
  const doorLeftInner=buildBayDoor(-.036,.116,-1)
  const doorRightInner=buildBayDoor(.036,.116,1)
  const doorRightOuter=buildBayDoor(.272,.116,-1)

  // =========================================================================
  // 3. STAGGERED DISSECTION (k.part with wait delays; closes smoothly on hold: 1)
  // =========================================================================
  k.part(radome,         {move:[0,   .02, .66], wait:0.00})
  k.part(canopy,         {move:[0,   .54, .08], turn:[-.18,0,0], wait:0.08})
  k.part(leftIntake,     {move:[-.32,-.04,.16], wait:0.12})
  k.part(rightIntake,    {move:[ .32,-.04,.16], wait:0.12})
  k.part(dorsalSkin,     {move:[0,   .74,-.02], wait:0.18})
  k.part(aftShroud,      {move:[0,   .62,-.20], wait:0.22})
  k.part(leftWing,       {move:[-.54,.05,-.04], turn:[0,0, .06], wait:0.26})
  k.part(rightWing,      {move:[ .54,.05,-.04], turn:[0,0,-.06], wait:0.26})
  k.part(doorLeftOuter,  {move:[-.05,-.06,0],   turn:[0,0,-1.50], wait:0.30})
  k.part(doorLeftInner,  {move:[ .01,-.05,0],   turn:[0,0, 1.38], wait:0.32})
  k.part(doorRightInner, {move:[-.01,-.05,0],   turn:[0,0,-1.38], wait:0.32})
  k.part(doorRightOuter, {move:[ .05,-.06,0],   turn:[0,0, 1.50], wait:0.30})
  k.part(weaponsRack,    {move:[0,  -.22, 0],   wait:0.34})
  k.part(leftTail,       {move:[-.34,.20,-.24], turn:[0,0, .10], wait:0.38})
  k.part(rightTail,      {move:[ .34,.20,-.24], turn:[0,0,-.10], wait:0.38})

  // Closed in Ch 0-1, full staggered dissection in Ch 2, open in Ch 3, rear-open in Ch 4, sealed cleanly by 4.46 BEFORE sunset!
  k.open([[0,0],[1.32,0],[1.96,1],[3.25,1],[3.96,.76],[4.46,0],[5,0]],{hold:1})

  // =========================================================================
  // 4. 3D VOLUMETRIC EXHAUST MIST (k.mist) & STREAMLINES (k.flow)
  // =========================================================================
  const mistAfterburner=k.mist({color:0xff7426,size:.48,at:[0,.012,-1.82],shape:'puff',slices:32})
  const mistPlume=k.mist({color:0xffe4cc,size:.72,at:[0,.012,-2.48],shape:'puff',slices:32})
  const mistShockRing=k.mist({color:0xfff0dc,size:.38,at:[0,.012,-1.56],shape:'ring',slices:28})

  // DSI intake airflow streamlines
  const flowIntake=k.flow([
    [[-.36,.06,1.64],[-.30,.04,1.12],[-.34,.02,.66],[-.32,0,.40],[-.26,0,.02],[-.12,.01,-.36]],
    [[-.46,-.02,1.54],[-.40,-.02,1.04],[-.39,-.01,.60],[-.33,-.01,.38],[-.24,-.01,-.02],[-.11,.01,-.38]],
    [[ .36,.06,1.64],[ .30,.04,1.12],[ .34,.02,.66],[ .32,0,.40],[ .26,0,.02],[ .12,.01,-.36]],
    [[ .46,-.02,1.54],[ .40,-.02,1.04],[ .39,-.01,.60],[ .33,-.01,.38],[ .24,-.01,-.02],[ .11,.01,-.38]],
    [[0,.18,1.60],[0,.21,1.02],[0,.26,.54],[0,.21,.02],[0,.19,-.55],[0,.16,-1.15]],
  ],{color:'#66d6ff',width:.0065})

  // AN/APG-81 AESA radar & under-chin EOTS scan sweeps
  const flowRadar=k.flow([
    [[0,.02,.96],[-.22,.14,1.46],[-.48,.26,1.98]],
    [[0,.02,.96],[ .22,.14,1.46],[ .48,.26,1.98]],
    [[0,.02,.96],[0,.22,1.54],[0,.38,2.08]],
    [[0,.02,.96],[-.26,-.04,1.44],[-.52,-.08,1.90]],
    [[0,.02,.96],[ .26,-.04,1.44],[ .52,-.08,1.90]],
    [[0,-.14,.86],[-.14,-.22,1.36],[-.28,-.30,1.84]],
    [[0,-.14,.86],[ .14,-.22,1.36],[ .28,-.30,1.84]],
  ],{color:'#ff6b2b',width:.007})

  // Wingtip vortex trails
  const flowWings=k.flow([
    [[-1.06,-.01,-.22],[-1.07,-.01,-.65],[-1.09,.01,-1.18],[-1.13,.03,-1.78],[-1.18,.05,-2.48]],
    [[ 1.06,-.01,-.22],[ 1.07,-.01,-.65],[ 1.09,.01,-1.18],[ 1.13,.03,-1.78],[ 1.18,.05,-2.48]],
    [[-.73,-.01,-1.06],[-.75,.01,-1.50],[-.79,.03,-2.15]],
    [[ .73,-.01,-1.06],[ .75,.01,-1.50],[ .79,.03,-2.15]],
  ],{color:'#ffc494',width:.008})

  // F135 core & exhaust thrust streamlines
  const flowExhaust=k.flow([
    [[ .09,.06,-.46],[ .06,.08,-1.06],[ .02,.05,-1.78],[0,.02,-2.58]],
    [[-.09,.06,-.46],[-.06,.08,-1.06],[-.02,.05,-1.78],[0,.02,-2.58]],
    [[ .09,-.05,-.46],[ .06,-.07,-1.06],[ .02,-.04,-1.78],[0,-.01,-2.58]],
    [[-.09,-.05,-.46],[-.06,-.07,-1.06],[-.02,-.04,-1.78],[0,-.01,-2.58]],
  ],{color:'#ff9a4c',width:.009})

  const abLight=new T.PointLight(0xff6b2b,0,4.8,1.5)
  abLight.position.set(0,.02,-1.54);hero.add(abLight)
  const noseLight=new T.PointLight(0xff8442,0,2.4,1.8)
  noseLight.position.set(0,.12,1.10);hero.add(noseLight)

  // =========================================================================
  // 5. CAMERA CHOREOGRAPHY, PLACES & FLOOR
  // =========================================================================
  k.shots([
    // Ch 0: Intro — bold three-quarter hero shot under huge "F-35" wordmark
    {at:0.0, az:38,   el:13,  dist:4.55,look:[0,-.06,.04],   shift:[0,-.10],   fov:30, phone:{az:36,el:14,dist:6.4,shift:[0,-.06]}},
    {at:0.5, az:46,   el:10,  dist:3.45,look:[.06,-.02,.52], shift:[.10,0],    fov:31},
    // Ch 1: Stealth Skin (side: left) — close-up on chine, DSI intake bump, gold canopy, under-chin sapphire EOTS prism
    {at:1.0, az:48,   el:4.5, dist:2.48,look:[.04,.00,.56],  shift:[.19,-.02], fov:30, phone:{az:48,el:6,dist:3.65,look:[.02,.02,.60],shift:[0,-.15]}},
    {at:1.5, az:-26,  el:16,  dist:4.0, look:[0,.08,.10],    shift:[-.06,0],   fov:32},
    // Ch 2: Dissection (side: right) — staggered exploded view showing radome, canopy, dorsal skin, wings, belly doors, weapons & engine
    {at:2.0, az:-42,  el:15,  dist:5.45,look:[0,.02,.02],    shift:[-.19,-.02],fov:32, phone:{az:-42,el:18,dist:7.2,look:[0,.02,.02],shift:[0,-.15]}},
    {at:2.5, az:-44,  el:22,  dist:3.25,look:[-.04,.01,.26], shift:[.05,0],    fov:31},
    // Ch 3: Sensors & Bays (side: left) — upper skin lifted out of view; close glide over AESA radar, cockpit screen, cannon & weapons bay
    {at:3.0, az:-46,  el:24,  dist:2.38,look:[-.05,-.01,.28],shift:[.20,-.02], fov:31, fit:.72, phone:{az:-44,el:27,dist:3.25,look:[-.04,0,.30],shift:[0,-.16]}},
    {at:3.5, az:-104, el:19,  dist:2.95,look:[0,.02,-.42],   shift:[-.06,0],   fov:31, fit:.85},
    // Ch 4: F135 Core (side: right) — tight rear core view showing spinning compressor/turbine stages, combustor & serrated nozzle
    {at:4.0, az:-142, el:13,  dist:2.18,look:[0,.01,-.88],   shift:[-.24,-.02],fov:31, fit:.75, phone:{az:-140,el:16,dist:3.05,look:[0,.02,-.84],shift:[0,-.16]}},
    {at:4.5, az:-92,  el:9,   dist:4.25,look:[0,0,-.06],     shift:[.04,0],    fov:31, fit:1},
    // Ch 5: Sunset Flight (side: left) — clean three-quarter side view flying low over reflective sunset sea
    {at:5.0, az:-64,  el:6.5, dist:5.05,look:[0,-.02,-.02],  shift:[.16,-.04], fov:30, phone:{az:-60,el:7.5,dist:6.5,look:[0,-.01,0],shift:[0,-.15]}},
  ])

  k.places([[0,'studio'],[4.88,'sunset',.42]])
  k.floor([[0,-.58],[4.25,-.58],[4.80,-.46],[5,-.46]])

  // =========================================================================
  // 6. PER-FRAME ANIMATION, CLEAN LIFT-AWAY & HOLD-TO-IGNITE PHYSICS
  // =========================================================================
  let spin=0
  k.frame(s=>{
    const ab=s.hold
    const abOn=k.ease(ab,.05,1)

    // Smoothly lift canopy & dorsal/aft skins well above camera view in Ch 3 & Ch 4 (never toggle visible!)
    const closeHold=k.ease(ab,0,.6)
    const ch3Lift=k.ease(s.x,2.25,2.78)*(1-k.ease(s.x,3.35,3.88))*(1-closeHold)
    const ch4Lift=k.ease(s.x,3.25,3.78)*(1-k.ease(s.x,4.08,4.46))*(1-closeHold)
    canopy.position.y+=ch3Lift*2.05
    dorsalSkin.position.y+=(ch3Lift*2.25+ch4Lift*1.60)
    aftShroud.position.y+=(ch3Lift*1.40+ch4Lift*2.15)
    leftTail.position.x-=ch4Lift*.22
    leftTail.position.y+=ch4Lift*.28

    // Subtle airborne flight banking in Ch 5 (Sunset Flight)
    const flight=k.ease(s.x,4.40,4.95)
    hero.position.y=flight*(.04+S(s.time*1.35)*.020)
    hero.rotation.z=flight*(-.072+S(s.time*.95)*.016)
    hero.rotation.x=flight*(-.032-abOn*.024)

    // F135 Compressor & Turbine multi-stage spin (much faster on hold)
    spin=s.still?s.time*3.2+ab*12:spin+s.dt*(4.5+ab*24)
    for(const r of rotors) r.g.rotation.z=spin*r.speed

    // GAU-22/A rotary cannon spin when held
    cannonBarrels.rotation.z=s.still?ab*4.2:spin*.35*ab

    // Variable exhaust nozzle petals contract smoothly radially inward when igniting afterburner!
    const petalTilt=.06+abOn*.22
    for(const op of nozzleOuterPetals) op.rotation.y=petalTilt
    for(const ip of nozzleInnerPetals) ip.rotation.y=petalTilt*1.12

    // Combustor & flameholder thermal glow
    combustorGlow.emissiveIntensity=.45+abOn*3.8
    flameRingMat.emissiveIntensity=.55+abOn*4.6

    // Afterburner plasma core & Mach shock diamonds
    const {abPlume,outerCone,innerCone,diamonds}=engine.userData
    const flicker=s.still?1:(.92+.08*S(s.time*47))
    abPlume.visible=abOn>.01
    abCoreMat.opacity=abOn*.78*flicker
    abInnerMat.opacity=abOn*.92*flicker
    abDiamondMat.opacity=abOn*.95*flicker
    const lenScale=.38+abOn*1.08
    outerCone.scale.set(1-abOn*.16,1-abOn*.16,lenScale)
    innerCone.scale.set(1-abOn*.12,1-abOn*.12,lenScale*1.05)
    diamonds.forEach((d,i)=>{
      const pulse=1+.14*S(s.time*32-i*1.4)
      d.scale.set(pulse*(1-abOn*.1),pulse*(1-abOn*.1),1.6*lenScale)
    })

    // 3D volumetric exhaust & shock-diamond mist (k.mist)
    const mistAmt=abOn*(1.40+flight*.35)
    mistAfterburner.set(mistAmt*1.1,abOn*.55,s.time*(1.6+ab*4))
    mistPlume.set(mistAmt*.95,abOn*.85,s.time*(2.2+ab*5))
    mistShockRing.set(abOn*1.25,abOn*.4,s.time*3.2)

    // Animated streamlines (k.flow) across every chapter on hold
    const fTime=s.time*(1.6+ab*2.8)
    const nearFront=clamp(s.near(0)+s.near(1)+s.near(2)+s.near(3))
    const nearRear=clamp(s.near(0)+s.near(2)+s.near(4)+s.near(5))
    flowIntake.set(abOn*(.90+.45*s.near(1)+.3*s.near(5)),fTime)
    flowRadar.set(abOn*(1.20*nearFront+.25),fTime*1.15)
    flowWings.set(abOn*(.95+.45*s.near(5)+.25*s.near(0)),fTime*1.1)
    flowExhaust.set(abOn*(1.25*nearRear+.3),fTime*1.5)

    // Active sensor pulse on hold
    radarGroup.userData.rim.emissiveIntensity=.35+abOn*3.6
    sapphireMat.emissiveIntensity=.45+abOn*2.5
    for(const m of dasMats) m.emissiveIntensity=.45+abOn*2.7

    // Dynamic afterburner & sensor bounce lights
    abLight.intensity=abOn*7.8*flicker
    noseLight.intensity=abOn*(1.4+1.6*s.near(1)+1.8*s.near(3))
  })
}
