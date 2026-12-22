// A Third Form, part 3 of 3. The parts share one scope: load them in order after glyphs.js.
/* ================= turntable motion: MP4 + PNG sequence ================= */
const TT={floatLen:6, hover:2, sway:6, move:'turn', pathLens:11, lean:22, loop:false, from:'left', to:'right', dur:3, hold:.5, fps:30, res:'2160x2160', ortho:true, subject:'pairs', letters:'ABCDEFGHIJKLMNOPQRSTUVWXYZ'};
const TVIEW={top:{yaw:0,pitch:89.5}, left:{yaw:0,pitch:0}, right:{yaw:90,pitch:0}};
let TT_BUSY=false, TT_CANCEL=false, TT_PREVIEW=0;
const easeIO=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
function ttCam(u){
  const a=TVIEW[TT.from], b=TVIEW[TT.to];
  const dy=((b.yaw-a.yaw+540)%360)-180;
  return {yaw:a.yaw+dy*u, pitch:a.pitch+(b.pitch-a.pitch)*u};
}
// camera path: wide tilt / worm's eye, leaning toward the left word (yaw < 45) or the right word (yaw > 45)
function pathKeys(){
  const L=45-TT.lean, Rr=45+TT.lean, wt=PRESETS.wild, wm=PRESETS.worm;
  const K=[{yaw:L,pitch:wt.pitch,roll:wt.roll},{yaw:Rr,pitch:wm.pitch,roll:0},{yaw:Rr,pitch:wt.pitch,roll:-wt.roll},{yaw:L,pitch:wm.pitch,roll:0}];
  return TT.loop ? [...K, K[0]] : K;
}
// with loop on, the last frame lands back on the first view, so the clip repeats without a jump (the end point itself is not rendered)
let FBASE=null;
function ttLen(){
  if (TT.move==='float') return TT.floatLen;
  if (TT.move!=='path') return TT.loop ? 2*TT.hold+2*TT.dur : 2*TT.hold+TT.dur;
  const n=pathKeys().length-1; return n*TT.dur+(TT.loop?n:n+1)*TT.hold;
}
function ttPose(sec){
  if (TT.move==='float'){
    const b=FBASE||{yaw:S.yaw,pitch:S.pitch,roll:S.roll,lens:S.lens}, a=2*Math.PI*sec/TT.floatLen;
    // the form stays rigid; the viewpoint drifts on a slow ellipse and the whole thing rises and falls a little
    return {yaw:b.yaw+TT.sway*Math.sin(a), pitch:b.pitch+TT.sway*.55*Math.sin(a+Math.PI/2), roll:b.roll+TT.sway*.15*Math.sin(a+.8), lens:b.lens};
  }
  if (TT.move!=='path'){ const c=ttCam(ttU(sec)); return {yaw:c.yaw, pitch:c.pitch, roll:0, lens: TT.ortho?1200:S.lens}; }
  const K=pathKeys(); let t=Math.max(0,sec);
  for (let i=0;i<K.length-1;i++){
    if (t<TT.hold) return {...K[i], lens:TT.pathLens};
    t-=TT.hold;
    if (t<TT.dur){ const u=easeIO(t/TT.dur), a=K[i], b=K[i+1]; return {yaw:a.yaw+(b.yaw-a.yaw)*u, pitch:a.pitch+(b.pitch-a.pitch)*u, roll:a.roll+(b.roll-a.roll)*u, lens:TT.pathLens}; }
    t-=TT.dur;
  }
  return {...K[K.length-1], lens:TT.pathLens};
}
function ttOrtho(){ return TT.ortho && TT.move==='turn'; }
function ttU(sec){
  const h=TT.hold, d=TT.dur;
  if (sec<h) return 0;
  if (sec<h+d) return easeIO((sec-h)/d);
  if (!TT.loop || sec<2*h+d) return 1;
  if (sec<2*h+2*d) return 1-easeIO((sec-2*h-d)/d);
  return 0;
}
function ttFrames(){ return Math.max(2, Math.round(ttLen()*TT.fps)); }
function ttItems(){
  if (TT.subject==='scene') return [null];
  const L=chars(TT.letters).filter(c=>c.trim());
  return L.length?L:['A'];
}
function ttStyle(){
  const carved = TT.subject==='pairs' || S.mode==='carved';
  if (!carved) return 'flat';
  return (S.draw==='line' || !window.THREE) ? 'line' : 'shaded';
}
function snapState(){ return {S:{yaw:S.yaw,pitch:S.pitch,lens:S.lens,roll:S.roll,mode:S.mode,layout:S.layout,space:S.space,spaceAt:S.spaceAt,spaceL:S.spaceL,spaceR:S.spaceR,rot:S.rot,zoom:S.zoom,size:S.size,stretch:S.stretch}, C:JSON.parse(JSON.stringify(C))}; }
function restoreState(st){ Object.assign(S, st.S); for (const k of Object.keys(C)) C[k]=st.C[k]; LOCK=null; FLOAT=null; FBASE=null; }
function applyItem(item){
  if (item===null) return;
  S.layout='corner'; S.space=0; S.spaceAt={}; S.spaceL={}; S.spaceR={}; C.corner={z:item,y:'',x:item}; C.left={z:'',y:''}; C.right={y:'',x:''}; C.vert={z:'',x:''};
  S.rot={}; S.mode='carved'; S.size=TYPE.carved.size; S.stretch=TYPE.carved.stretch;
}
function ttCubes(){ return (S.mode==='carved') ? carvedCubes() : buildCubes().cubes; }
// one framing for the whole move, tight enough for the widest moment
function computeLock(W,H,ins){
  LOCK=null; let best=Infinity;
  if (TT.move==='float'){
    // fixed frame that holds every bob and sway of the cycle
    const u=[1e9,1e9,-1e9,-1e9], AH=H-(ins?ins.t+ins.b:0);
    for (let i=0;i<=48;i++){ const t=TT.floatLen*i/48, c=ttPose(t); S.yaw=c.yaw; S.pitch=c.pitch; S.roll=c.roll; S.lens=c.lens; FLOAT={t};
      const bb=cameraFor(ttCubes(),W,H,ins).bb; u[0]=Math.min(u[0],bb[0]); u[1]=Math.min(u[1],bb[1]); u[2]=Math.max(u[2],bb[2]); u[3]=Math.max(u[3],bb[3]); }
    FLOAT=null;
    LOCK={sc:Math.min(W*.8/Math.max(1e-9,u[2]-u[0]), AH*(.84-2*TT.hover/100)/Math.max(1e-9,u[3]-u[1])), mid:[(u[0]+u[2])/2,(u[1]+u[3])/2]};
    return;
  }
  const n=TT.move==='path'?96:24;
  const path=TT.move==='path';
  for (let i=0;i<=n;i++){ const c=ttPose(ttLen()*i/n); S.yaw=c.yaw; S.pitch=c.pitch; S.roll=c.roll; S.lens=c.lens;
    const cf=cameraFor(ttCubes(),W,H,ins); best=Math.min(best, path ? cf.sc/Math.max(1e-6,S.zoom) : cf.scT); }
  if (path){ LOCK={sc:best, center:true}; return; }
  // letter pairs: the carved letter only fills part of its block, so frame the letter, not the empty cube
  if (TT.subject==='pairs') best /= Math.max(.3, (S.stretch ? S.size : .94) * (1-S.gap)) / .97;
  LOCK={sc:best};
}
function ttSetCam(sec){ FLOAT = TT.move==='float' ? {t:sec, dy:TT.hover/100*Math.sin(2*Math.PI*sec/TT.floatLen+.6)} : null; const c=ttPose(sec); S.yaw=c.yaw; S.pitch=c.pitch; S.roll=c.roll; S.lens=c.lens; }
function renderTTFrame(canvas, Wl, Hl, k, opaque, style){
  const g=canvas.getContext('2d'); g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,canvas.width,canvas.height);
  const transparent = S.transparent && !opaque;
  if (style==='shaded'){
    if (FLOAT) buildCarved();
    const t=ensureThree(); t.renderer.setPixelRatio(1); t.renderer.setSize(canvas.width, canvas.height, false);
    paintCarved(t, Wl, Hl, transparent);
    g.drawImage(t.renderer.domElement, 0, 0);
  } else {
    const sc = style==='line' ? computeCarvedLines(Wl,Hl,null,false) : computeScene(Wl,Hl,null);
    g.setTransform(k,0,0,k,0,0);
    paint(g, sc, Wl, Hl, transparent);
  }
}
class ZipBuilder{
  constructor(){ this.parts=[]; this.central=[]; this.off=0; this.count=0; }
  add(name, u8){
    const nm=new TextEncoder().encode(name), crc=crc32(u8), sz=u8.length;
    const lh=new DataView(new ArrayBuffer(30));
    lh.setUint32(0,0x04034b50,true); lh.setUint16(4,20,true); lh.setUint32(14,crc,true); lh.setUint32(18,sz,true); lh.setUint32(22,sz,true); lh.setUint16(26,nm.length,true);
    this.parts.push(lh.buffer, nm, u8);
    const cd=new DataView(new ArrayBuffer(46));
    cd.setUint32(0,0x02014b50,true); cd.setUint16(4,20,true); cd.setUint16(6,20,true); cd.setUint32(16,crc,true); cd.setUint32(20,sz,true); cd.setUint32(24,sz,true); cd.setUint16(28,nm.length,true); cd.setUint32(42,this.off,true);
    this.central.push(cd.buffer, nm);
    this.off += 30+nm.length+sz; this.count++;
  }
  blob(){
    let cdLen=0; for (const c of this.central) cdLen+=c.byteLength;
    const end=new DataView(new ArrayBuffer(22));
    end.setUint32(0,0x06054b50,true); end.setUint16(8,this.count,true); end.setUint16(10,this.count,true); end.setUint32(12,cdLen,true); end.setUint32(16,this.off,true);
    return new Blob([...this.parts, ...this.central, end.buffer], {type:'application/zip'});
  }
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function loadMuxer(){
  if (window.Mp4Muxer) return window.Mp4Muxer;
  const urls=[]; for (const v of ['5.1.3','5.0.1','4.3.3']) urls.push(`https://cdn.jsdelivr.net/npm/mp4-muxer@${v}/build/mp4-muxer.min.js`, `https://cdn.jsdelivr.net/npm/mp4-muxer@${v}/build/mp4-muxer.js`);
  urls.push('https://unpkg.com/mp4-muxer@5.1.3/build/mp4-muxer.js');
  for (const u of urls){
    try{ await new Promise((res,rej)=>{ const s=document.createElement('script'); s.src=u; s.onload=res; s.onerror=rej; document.head.appendChild(s); }); if (window.Mp4Muxer) return window.Mp4Muxer; }catch(e){}
  }
  throw new Error('The MP4 writer didn’t load. Check your connection, or use the PNG sequence.');
}
async function pickCodec(w,h,fps){
  if (!window.VideoEncoder) return null;
  const bitrate=Math.round(w*h*fps*0.12);
  for (const codec of ['avc1.640034','avc1.640033','avc1.4d0034','avc1.640028']){
    const cfg={codec, width:w, height:h, bitrate, framerate:fps, avc:{format:'avc'}};
    try{ const s=await VideoEncoder.isConfigSupported(cfg); if (s.supported) return cfg; }catch(e){}
  }
  return null;
}
function ttProgress(done,total,label,t0){
  $('tBar').style.width=(100*done/total).toFixed(1)+'%';
  const el=(performance.now()-t0)/1000, eta=done? el/done*(total-done) : 0;
  $('tStatus').textContent=`${label} · ${done}/${total}${done?` · about ${Math.ceil(eta)} s left`:''}`;
}
function ttUI(busy){
  TT_BUSY=busy; $('tProg').hidden=!busy;
  ['tMp4','tPng','tPreview'].forEach(id=>$(id).disabled=busy);
}
async function runTurntable(kind){
  if (TT_BUSY) return;
  if (!downloads) return toast('Downloads aren’t available in this view.');
  stopPreview();
  const [rw,rh]=TT.res.split('x').map(Number), k=Math.min(rw,rh)/1000, Wl=rw/k, Hl=rh/k;
  const items=ttItems(), nF=ttFrames(), total=items.length*nF, style=ttStyle();
  const name = (TT.subject==='pairs' ? 'pairs-'+items.join('').replace(/[^\w]/g,'').slice(0,26) : baseName()) + (TT.move==='path'?'_path':TT.move==='float'?'_float':'') + (TT.loop?'_loop':'');
  const st=snapState(); ttUI(true); TT_CANCEL=false;
  FBASE={yaw:st.S.yaw, pitch:st.S.pitch, roll:st.S.roll, lens:st.S.lens};
  const cvs=document.createElement('canvas'); cvs.width=rw; cvs.height=rh;
  const t0=performance.now(); let done=0;
  try{
    if (kind==='mp4'){
      const cfg=await pickCodec(rw,rh,TT.fps);
      if (!cfg) throw new Error('This browser can’t encode H.264 at '+rw+'×'+rh+'. Try 1080 × 1080, or use the PNG sequence.');
      const M=await loadMuxer();
      const muxer=new M.Muxer({target:new M.ArrayBufferTarget(), video:{codec:'avc', width:rw, height:rh}, fastStart:'in-memory'});
      let encErr=null;
      const enc=new VideoEncoder({output:(c,m)=>muxer.addVideoChunk(c,m), error:e=>{encErr=e;}});
      enc.configure(cfg);
      let fi=0;
      for (const item of items){
        applyItem(item); if (style==='shaded') buildCarved();
        S.zoom=st.S.zoom; if (ttOrtho()) S.lens=1200; computeLock(Wl,Hl,null);
        for (let i=0;i<nF;i++){
          if (TT_CANCEL) throw new Error('cancel');
          if (encErr) throw encErr;
          ttSetCam(i/TT.fps); renderTTFrame(cvs,Wl,Hl,k,true,style);
          const vf=new VideoFrame(cvs,{timestamp:Math.round(fi*1e6/TT.fps), duration:Math.round(1e6/TT.fps)});
          enc.encode(vf,{keyFrame: fi%(TT.fps*2)===0}); vf.close(); fi++;
          while (enc.encodeQueueSize>3) await sleep(4);
          done++; if (done%3===0) { ttProgress(done,total,'Rendering '+(item||'scene'),t0); await sleep(0); }
        }
      }
      await enc.flush(); muxer.finalize();
      ttProgress(total,total,'Saving',t0);
      await save(`a-third-form_${name}_${rw}x${rh}_${TT.fps}fps.mp4`, new Uint8Array(muxer.target.buffer));
    } else {
      let zip=new ZipBuilder(), part=1; const parts=[];
      const flush=async()=>{ if (!zip.count) return; const fn=`a-third-form_${name}_${rw}x${rh}_png${part>1||parts.length?'_part'+part:''}.zip`; await save(fn, zip.blob()); parts.push(fn); part++; zip=new ZipBuilder(); };
      for (const item of items){
        applyItem(item); if (style==='shaded') buildCarved();
        S.zoom=st.S.zoom; if (ttOrtho()) S.lens=1200; computeLock(Wl,Hl,null);
        const folder = item===null ? 'scene' : (/^[A-Za-z0-9]$/.test(item) ? item : 'char'+item.codePointAt(0));
        for (let i=0;i<nF;i++){
          if (TT_CANCEL) throw new Error('cancel');
          ttSetCam(i/TT.fps); renderTTFrame(cvs,Wl,Hl,k,false,style);
          const blob=await new Promise(r=>cvs.toBlob(r,'image/png'));
          zip.add(`${folder}/${folder}_${String(i+1).padStart(4,'0')}.png`, new Uint8Array(await blob.arrayBuffer()));
          done++; if (done%2===0) ttProgress(done,total,'Rendering '+(item||'scene'),t0);
          if (zip.off > 180*1024*1024) await flush();
        }
      }
      ttProgress(total,total,'Saving',t0);
      await flush();
    }
  }catch(e){
    if (e && e.message==='cancel') toast('Render cancelled.');
    else toast((e && e.message) || 'Render failed.');
  }finally{
    restoreState(st);
    if (T3){ const W=stage.clientWidth, H=stage.clientHeight; T3.renderer.setPixelRatio(Math.min(2,devicePixelRatio||1)); T3.renderer.setSize(W,H,false); }
    if (S.mode==='carved' && S.draw!=='line' && window.THREE) buildCarved();
    ttUI(false); refreshBlockList(); syncCam(); draw();
  }
}
function stopPreview(){
  if (!TT_PREVIEW) return;
  cancelAnimationFrame(TT_PREVIEW.raf); restoreState(TT_PREVIEW.st);
  if (S.mode==='carved' && S.draw!=='line' && window.THREE) buildCarved();
  TT_PREVIEW=0; $('tPreview').textContent='Preview'; syncCam(); draw();
}
function startPreview(){
  if (TT_PREVIEW){ stopPreview(); return; }
  const st=snapState(), items=ttItems(), style=ttStyle();
  FBASE={yaw:st.S.yaw, pitch:st.S.pitch, roll:st.S.roll, lens:st.S.lens};
  let idx=0, t0=performance.now(), seg=ttLen();
  const setItem=()=>{ applyItem(items[idx%items.length]); if (style==='shaded') buildCarved(); if (ttOrtho()) S.lens=1200; computeLock(stage.clientWidth, stage.clientHeight, stageInsets()); };
  setItem();
  TT_PREVIEW={st, raf:0};
  $('tPreview').textContent='Stop preview';
  const loop=now=>{
    let sec=(now-t0)/1000;
    if (sec>seg){ idx++; t0=now; sec=0; setItem(); }
    ttSetCam(sec); if (FLOAT && style==='shaded') buildCarved(); render();
    TT_PREVIEW.raf=requestAnimationFrame(loop);
  };
  TT_PREVIEW.raf=requestAnimationFrame(loop);
}
function segPick(id, key, after){
  document.querySelectorAll('#'+id+' button').forEach(b=>b.addEventListener('click',()=>{
    TT[key]=b.dataset.v; document.querySelectorAll('#'+id+' button').forEach(x=>x.classList.toggle('on',x===b)); if (after) after();
  }));
}
segPick('tFrom','from'); segPick('tTo','to');
segPick('tMove','move',()=>{ const p=TT.move==='path', fl=TT.move==='float'; $('tPathBox').hidden=!p; $('tTurnBox').hidden=p||fl; $('tOrthoRow').hidden=p||fl;
  $('tFloatBox').hidden=!fl; $('tTimeBox').hidden=fl; $('tLoopRow').hidden=fl;
  if (fl && TT.subject==='pairs') document.querySelector('#tSubject button[data-v="scene"]').click();
  $('tDurLbl').textContent=p?'Each move':'Turn';
  if (p && TT.subject==='pairs') document.querySelector('#tSubject button[data-v="scene"]').click(); });
$('tLens').addEventListener('input',e=>{ TT.pathLens=+e.target.value; $('tLensVal').textContent=TT.pathLens+' mm'; });
$('tLean').addEventListener('input',e=>{ TT.lean=+e.target.value; $('tLeanVal').textContent=TT.lean+'°'; });
$('tLoop').addEventListener('change',e=>{ TT.loop=e.target.checked; });
$('tFlLen').addEventListener('input',e=>{ TT.floatLen=e.target.value/10; $('tFlLenVal').textContent=TT.floatLen.toFixed(1)+' s'; });
$('tHov').addEventListener('input',e=>{ TT.hover=+e.target.value; $('tHovVal').textContent=TT.hover+'%'; });
$('tSway').addEventListener('input',e=>{ TT.sway=+e.target.value; $('tSwayVal').textContent=TT.sway+'°'; });
segPick('tSubject','subject',()=>{ const p=TT.subject==='pairs'; $('tLetters').hidden=!p; $('tSubjHint').textContent = p
  ? 'Each letter is carved into one block from both side faces, with the top left plain, and rendered one after another.'
  : 'Renders the scene on the canvas as it is now, including turned blocks.'; });
$('tDur').addEventListener('input',e=>{ TT.dur=e.target.value/10; $('tDurVal').textContent=TT.dur.toFixed(1)+' s'; });
$('tHold').addEventListener('input',e=>{ TT.hold=e.target.value/10; $('tHoldVal').textContent=TT.hold.toFixed(1)+' s'; });
$('tFps').addEventListener('change',e=>{ TT.fps=+e.target.value; });
$('tRes').addEventListener('change',e=>{ TT.res=e.target.value; });
$('tOrtho').addEventListener('change',e=>{ TT.ortho=e.target.checked; });
$('tLetters').addEventListener('input',e=>{ TT.letters=e.target.value; });
$('tPreview').addEventListener('click',startPreview);
$('tMp4').addEventListener('click',()=>runTurntable('mp4'));
$('tPng').addEventListener('click',()=>runTurntable('png'));
$('tCancel').addEventListener('click',()=>{ TT_CANCEL=true; });

/* ================= boot ================= */
syncCam(); syncLight(); syncBg(); syncColors(); readout(); window.__cornerReady=true; refreshBlockList(); fillFontSelect(); setFontState(); render();
restoreFonts(); initDownloads();
// line drawing only: the solid finish is switched off
{ const lb=document.querySelector('#drawMode button[data-v="line"]'); if (lb) lb.click(); }
setMode('carved');
syncLayout(); syncRot(); refreshBlockList();
window.__corner = {S, C, getMerged:()=>merged, buildCarved:()=>buildCarved(), lightDir:(...a)=>lightDir(...a), bgColor:()=>bgColor(), carvedCubes:()=>carvedCubes(), computeCarvedLines, dbg:{carvedLineGeometry, cameraFor:(...a)=>cameraFor(...a), segInside, andIv, lerp3, blockLines, blockPrisms, carvedCubes, stageInsets},  setMode, render, buildSvg, setMode, buildStl:()=>buildStl(), buildBlenderZip:()=>buildBlenderZip(), syncLayout:()=>syncLayout(), autoSpaceRow:()=>autoSpaceRow(), TT, ttSetCam:(t)=>ttSetCam(t), ttLen:()=>ttLen(), computeLock:(...a)=>computeLock(...a), clearLock:()=>{LOCK=null;}, carveTest:()=>{ S.mode='carved'; buildCarved(); const b=buildStl(); S.mode='flat'; return Array.from(b); }};
