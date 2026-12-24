// A Third Form, part 1 of 3. The parts share one scope: load them in order after glyphs.js.

/* ================= data ================= */
const SUB = window.CORNER_SUB;
const $ = id=>document.getElementById(id);
const S = {
  corner:'A', left:'BCDE', right:'BCDE', vert:'BCDE', vdir:-1,
  lens:18, yaw:45, pitch:34, roll:0, zoom:1,
  size:.62, stretch:false, letter:'fill', style:'paper', edges:true, edgeW:1.5, transparent:false,
  lightAz:-74, lightEl:55, contrast:.5, bg:null,
  draw:'solid', ink:null, edgeColor:null, letterW:1.2, rot:{}, sel:null,
};
const STYLES = {
  paper: {name:'Paper',  bg:'#ECEBE6', hi:'#FBFAF7', lo:'#D6D4CC', ink:'#151515', edge:'#151515', fg:'#5B5B57', edges:true},
  shaded:{name:'Plaster',bg:'#F2F2F0', hi:'#FFFFFF', lo:'#8C9096', ink:'#111214', edge:'#111214', fg:'#55575C', edges:false},
  ink:   {name:'Ink',    bg:'#E6E5E0', hi:'#34353A', lo:'#09090A', ink:'#F7F6F2', edge:'#09090A', fg:'#55575C', edges:false},
  blue:  {name:'Signal', bg:'#F1F1EE', hi:'#4A63FF', lo:'#101C86', ink:'#FFFFFF', edge:'#0B1466', fg:'#55575C', edges:false},
};
const PRESETS = {
  sketch:{lens:18,  yaw:45, pitch:34,    roll:0,  zoom:1},
  iso:   {lens:1200,yaw:45, pitch:35.26, roll:0,  zoom:1},
  bird:  {lens:15,  yaw:32, pitch:64,    roll:0,  zoom:1},
  worm:  {lens:16,  yaw:45, pitch:-26,   roll:0,  zoom:1},
  wild:  {lens:13,  yaw:30, pitch:42,    roll:-8, zoom:1},
  faceL: {lens:1200,yaw:0,  pitch:0,     roll:0,  zoom:1},
  faceR: {lens:1200,yaw:90, pitch:0,     roll:0,  zoom:1},
  faceT: {lens:1200,yaw:0,  pitch:89,    roll:0,  zoom:1},
};
S.layout='row'; S.rowDir='h'; S.relief=false; S.reliefPlate=true; S.space=0; S.spaceAt={}; S.spaceL={}; S.spaceR={};
S.faceTint=false; S.faceFlat=true; S.faceCol={z:'#2340F0',x:'#FF2A1F',y:'#F2F2F0'};
S.mode='flat'; S.through=false; S.gap=.08; S.soften=1; S.detail=44; S.sil=false; S.blockMm=20;
const C = {corner:{z:'A',y:'A',x:'A'}, left:{z:'BCDE',y:'WXYZ'}, right:{y:'WXYZ',x:'BCDE'}, vert:{z:'BCDE',x:'BCDE'}, row:{a:'FACT', b:'FAKE'}};
const TYPE = {flat:{size:.62,stretch:false}, carved:{size:.9,stretch:true}};

/* ================= vector math ================= */
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
/* per-block rotation: Euler degrees [x,y,z] applied as Rz·Ry·Rx about the block centre */
function rotMat(deg){ const [x,y,z]=deg.map(d=>d*Math.PI/180), cx=Math.cos(x),sx=Math.sin(x),cy=Math.cos(y),sy=Math.sin(y),cz=Math.cos(z),sz=Math.sin(z);
  return [[cz*cy, cz*sy*sx-sz*cx, cz*sy*cx+sz*sx],[sz*cy, sz*sy*sx+cz*cx, sz*sy*cx-cz*sx],[-sy, cy*sx, cy*cx]]; }
const mv=(M,v)=>[M[0][0]*v[0]+M[0][1]*v[1]+M[0][2]*v[2], M[1][0]*v[0]+M[1][1]*v[1]+M[1][2]*v[2], M[2][0]*v[0]+M[2][1]*v[1]+M[2][2]*v[2]];
const mtv=(M,v)=>[M[0][0]*v[0]+M[1][0]*v[1]+M[2][0]*v[2], M[0][1]*v[0]+M[1][1]*v[1]+M[2][1]*v[2], M[0][2]*v[0]+M[1][2]*v[1]+M[2][2]*v[2]];
// FLOAT is set only while a "Float" motion plays: every block bobs and sways on its own phase
let FLOAT=null;
function floatPhase(key){ if (key==='corner') return 0; const [arm,i]=key.split(':'); return ({left:.6,right:2.2,vert:3.8,row:0}[arm]||0) + (+i)*0.95; }
function floatRot(key){ return [0,0,0]; const a=2*Math.PI*FLOAT.t/TT.floatLen+floatPhase(key), w=TT.tilt; return [w*Math.sin(a+1.1), w*.6*Math.sin(a+.4), w*.8*Math.sin(a+2.3)]; }
function offOf(key){ return null; const a=2*Math.PI*FLOAT.t/TT.floatLen+floatPhase(key); return [0, TT.bob/100*Math.sin(a), 0]; }
function rotOf(key){
  let r=S.rot[key]||[0,0,0];
  if (FLOAT){ const w=floatRot(key); r=[r[0]+w[0], r[1]+w[1], r[2]+w[2]]; }
  return (r[0]||r[1]||r[2]) ? rotMat(r) : null;
}
const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k], dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{const l=Math.hypot(...a)||1;return [a[0]/l,a[1]/l,a[2]/l]};
const rad=d=>d*Math.PI/180;
const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const mix=(a,b,t)=>{const A=hex(a),B=hex(b);return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('')};

/* ================= fonts ================= */
const fonts = [{id:'sub', name:'Inter Display Medium (substitute)', kind:'json', data:SUB}];
let font = fonts[0];
const glyphCache = new Map();
function getGlyph(f, ch){
  const key = f.id+'|'+ch;
  if (glyphCache.has(key)) return glyphCache.get(key);
  let g = null;
  if (f.kind==='json'){
    g = f.data.glyphs[ch] || f.data.glyphs[ch.toUpperCase()] || null;
    if (g) g = {b:g.b, c:g.c};
  } else {
    const og = f.ot.charToGlyph(ch);
    if (og && og.index!==0 && og.path){
      const c = og.path.commands.map(k=>k.type==='M'||k.type==='L'?[k.type,k.x,k.y]:k.type==='C'?['C',k.x1,k.y1,k.x2,k.y2,k.x,k.y]:k.type==='Q'?['Q',k.x1,k.y1,k.x,k.y]:['Z']);
      const bb = og.getBoundingBox();
      g = c.length ? {b:[bb.x1,bb.y1,bb.x2,bb.y2], c} : null;
    }
  }
  glyphCache.set(key, g);
  return g;
}
// glyph outline -> rings in face space (s,t in 0..1, t up)
const ringCache = new Map();
function glyphRings(ch){
  const key = [font.id,ch,S.size,S.stretch].join('|');
  if (ringCache.has(key)) return ringCache.get(key);
  const g = getGlyph(font, ch), rings = [];
  if (g && g.b && g.c.length){
    const [x0,y0,x1,y1] = g.b, cap = font.cap;
    let map;
    if (S.stretch){
      const w=Math.max(1,x1-x0), h=Math.max(1,y1-y0), cx=(x0+x1)/2, cy=(y0+y1)/2;
      // narrow glyphs (I, l, 1, !) keep their real width instead of being stretched into a full square
      const kx = (w/h < .35) ? S.size/h : S.size/w;
      map=(x,y)=>[.5+(x-cx)*kx, .5+(y-cy)/h*S.size];
    } else {
      let k = S.size/cap;
      const lim=.9; if ((x1-x0)*k>lim) k=lim/(x1-x0); if ((y1-y0)*k>lim+.04) k=(lim+.04)/(y1-y0);
      const cx=(x0+x1)/2, cy = Math.max(y0, Math.min(y1, cap/2)) ;
      const ty = (y1<=cap*1.02 && y0>=-cap*.02) ? cap/2 : (y0+y1)/2; // cap-centred unless it hangs below/above
      map=(x,y)=>[.5+(x-cx)*k, .5+(y-ty)*k];
    }
    let ring=null, px=0, py=0;
    const pt=(x,y)=>{ring.push(map(x,y)); px=x; py=y;};
    for (const c of g.c){
      if (c[0]==='M'){ if (ring&&ring.length>2) rings.push(ring); ring=[]; pt(c[1],c[2]); }
      else if (c[0]==='L'){ pt(c[1],c[2]); }
      else if (c[0]==='Q'){ const [,ax,ay,x,y]=c, sx=px, sy=py; for(let i=1;i<=8;i++){const t=i/8,u=1-t; pt(u*u*sx+2*u*t*ax+t*t*x, u*u*sy+2*u*t*ay+t*t*y);} }
      else if (c[0]==='C'){ const [,ax,ay,bx,by,x,y]=c, sx=px, sy=py; for(let i=1;i<=10;i++){const t=i/10,u=1-t; pt(u*u*u*sx+3*u*u*t*ax+3*u*t*t*bx+t*t*t*x, u*u*u*sy+3*u*u*t*ay+3*u*t*t*by+t*t*t*y);} }
      else if (c[0]==='Z'){ if (ring&&ring.length>2) rings.push(ring); ring=null; }
    }
    if (ring&&ring.length>2) rings.push(ring);
  }
  ringCache.set(key, rings);
  return rings;
}
function capOf(f){
  if (f.kind==='json') return f.data.cap;
  const c = f.ot.tables.os2 && f.ot.tables.os2.sCapHeight;
  if (c) return c;
  const H = f.ot.charToGlyph('H'); const b = H && H.getBoundingBox(); return b && b.y2 ? b.y2 : f.ot.unitsPerEm*.7;
}
SUB.kindCap = SUB.cap; fonts[0].cap = SUB.cap;

/* ================= structure ================= */
const chars = s=>Array.from(s);
function buildCubes(){
  const cubes=[], occ=new Map(), put=(p,ch,arm,key)=>{cubes.push({p,ch,arm,key,c:add(p,[.5,.5,.5])}); occ.set(p.join(','),key);};
  put([0,0,0], chars(S.corner)[0]||' ', 'corner', 'corner');
  chars(S.left).forEach((c,i)=>put([-(i+1),0,0],c,'left','left:'+i));
  chars(S.right).forEach((c,i)=>put([0,0,-(i+1)],c,'right','right:'+i));
  chars(S.vert).forEach((c,i)=>put([0,S.vdir*(i+1),0],c,'vert','vert:'+i));
  return {cubes, occ};
}
const NORMALS=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];

/* ================= camera + scene ================= */
let LOCK=null;
function cameraFor(cubes, W, H, ins){
  ins = ins || {t:0,b:0};
  const lo=[1e9,1e9,1e9], hi=[-1e9,-1e9,-1e9];
  const corners=q=>{ const R=rotOf(q.key), t=offOf(q.key), c=add(add(q.p,[.5,.5,.5]), t||[0,0,0]); const out=[]; for (let i=0;i<8;i++){ const o=[(i&1)-.5,((i>>1)&1)-.5,((i>>2)&1)-.5]; out.push(add(c, R?mv(R,o):o)); } return out; };
  for (const q of cubes) for (const v of corners(q)) for (let i=0;i<3;i++){ lo[i]=Math.min(lo[i],v[i]); hi[i]=Math.max(hi[i],v[i]); }
  const T = mul(add(lo,hi),.5), R = Math.hypot(...sub(hi,lo))/2;
  const fov = 2*Math.atan(12/S.lens);
  const dist = R/Math.sin(fov/2)*1.04;
  const y=rad(S.yaw), p=rad(S.pitch), rl=rad(S.roll);
  const dir=[Math.cos(p)*Math.sin(y), Math.sin(p), Math.cos(p)*Math.cos(y)];
  const E = add(T, mul(dir,dist)), f = mul(dir,-1);
  let r = norm(cross(f,[0,1,0])), u = cross(r,f);
  [r,u] = [add(mul(r,Math.cos(rl)),mul(u,Math.sin(rl))), sub(mul(u,Math.cos(rl)),mul(r,Math.sin(rl)))];
  const proj = P=>{const d=sub(P,E), z=dot(d,f); return [dot(d,r)/z, -dot(d,u)/z];};
  // auto-fit projected bounds
  let bx0=1e9,by0=1e9,bx1=-1e9,by1=-1e9;
  for (const q of cubes) for (const P of corners(q)){ const v=proj(P); bx0=Math.min(bx0,v[0]);bx1=Math.max(bx1,v[0]);by0=Math.min(by0,v[1]);by1=Math.max(by1,v[1]); }
  const AH = H-ins.t-ins.b;
  let mx=1e-9, my=1e-9; for (const q of cubes) for (const P of corners(q)){ const v=proj(P); mx=Math.max(mx,Math.abs(v[0])); my=Math.max(my,Math.abs(v[1])); }
  const scT = Math.min(W*.43/mx, AH*.43/my);   // fit centred on the subject (used to lock framing for motion)
  let sc = Math.min(W*.8/Math.max(1e-9,bx1-bx0), AH*.84/Math.max(1e-9,by1-by0))*S.zoom;
  let ox = W/2-(bx0+bx1)/2*sc, oy = ins.t+AH/2-(by0+by1)/2*sc;
  if (LOCK){ sc=LOCK.sc*S.zoom; if (LOCK.mid){ ox=W/2-LOCK.mid[0]*sc; oy=ins.t+AH/2-LOCK.mid[1]*sc-(FLOAT&&FLOAT.dy?FLOAT.dy*AH:0); } else if (LOCK.center){ ox=W/2-(bx0+bx1)/2*sc; oy=ins.t+AH/2-(by0+by1)/2*sc; } else { ox=W/2; oy=ins.t+AH/2; } }
  const P2 = P=>{const v=proj(P); return [ox+v[0]*sc, oy+v[1]*sc];};
  return {T,R,fov,dist,y,E,f,r,u,sc,ox,oy,P2,proj,scT,bb:[bx0,by0,bx1,by1]};
}
function computeScene(W, H, ins){
  const {cubes, occ} = buildCubes();
  const st = STYLES[S.style];
  const {fov,y,E,P2} = cameraFor(cubes, W, H, ins);
  const L = lightDir(S.yaw);
  const fwdH = norm([-Math.sin(y),0,-Math.cos(y)]);
  const sgn = v=>v>0?1:-1;
  const order = cubes.slice().sort((a,b)=>Math.hypot(...sub(b.c,E))-Math.hypot(...sub(a.c,E)));
  const items = [];
  const edges = S.edges, ew = S.edgeW;
  const line = S.draw==='line';
  const inkC = inkColor(), edgeC = edgeColorNow();
  const faces = [];
  for (const q of order){
    const R=rotOf(q.key), W=v=>R?mv(R,v):v, fwdL=R?mtv(R,fwdH):fwdH;
    for (const n0 of NORMALS){
      const nk=add(q.p,n0).join(',');
      if (!R && occ.has(nk) && !rotOf(occ.get(nk))) continue;   // hidden face between two unturned blocks
      const n=n0, nW=W(n0), fc = add(q.c, W(mul(n,.5)));
      if (dot(nW, sub(E,fc)) <= 0) continue;
      // letter orientation on this face
      let up;
      if (n[1]===0) up=[0,1,0];
      else {
        let away = q.arm==='left' ? [0,0,sgn(fwdL[2])] : q.arm==='right' ? [sgn(fwdL[0]),0,0] : fwdL;
        up = n[1]>0 ? away : mul(away,-1);
        // keep the letter flat on its face (on a turned block the camera direction is no longer horizontal here)
        up = sub(up, mul(n, dot(up,n)));
        up = Math.hypot(...up) > 1e-3 ? norm(up) : (q.arm==='right' ? [-1,0,0] : [0,0,-1]);
      }
      const rt = W(cross(up, n)), upW = W(up);
      const at=(s,t)=>P2(add(fc, add(mul(rt,s-.5), mul(upW,t-.5))));
      const a1 = n[0]? [0,1,0] : [1,0,0], a2 = cross(n,a1), a1W=W(a1), a2W=W(a2);
      const quad = [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>P2(add(fc, add(mul(a1W,i/2), mul(a2W,j/2)))));
      const shade = (1-S.contrast) + S.contrast*Math.max(0, dot(nW,L));
      const fill = mix(st.lo, st.hi, shade);
      const rings = (q.ch && q.ch.trim()) ? glyphRings(q.ch).map(rg=>rg.map(([s,t])=>at(s,t))) : [];
      faces.push({quad, rings});
      if (line) continue;
      items.push({k:'face', pts:quad, fill});
      if (rings.length) items.push({k:'glyph', rings, ink:inkC});
      if (edges) items.push({k:'edge', pts:quad, color:edgeC, w:ew});
    }
  }
  if (line) lineDrawing(faces, items, inkC, edgeC, ew, edges);
  return {items, bg:bgColor(), fovDeg: fov*180/Math.PI, count:cubes.length, cam:cameraFor(cubes,W,H,ins), cubes, size:1};
}

/* ---- hidden-line removal for the line drawing ----
   Faces arrive back-to-front. Every stroke on face k is clipped against the nearer faces (k+1..),
   each shrunk by a hair so lines lying on a shared edge survive. */
function ccw(q){ let a=0; for(let i=0;i<q.length;i++){ const p=q[i], r=q[(i+1)%q.length]; a+=p[0]*r[1]-r[0]*p[1]; } return a<0 ? q : q.slice().reverse(); }
function clipInside(P, Q, C, bb){
  // parameter interval of segment P->Q that lies strictly inside convex polygon C (CCW in screen space, y down)
  if (Math.max(P[0],Q[0])<bb[0]||Math.min(P[0],Q[0])>bb[2]||Math.max(P[1],Q[1])<bb[1]||Math.min(P[1],Q[1])>bb[3]) return null;
  let tE=0, tL=1; const dx=Q[0]-P[0], dy=Q[1]-P[1];
  for (let i=0;i<C.length;i++){
    const a=C[i], b=C[(i+1)%C.length], ex=b[0]-a[0], ey=b[1]-a[1], el=Math.hypot(ex,ey)||1;
    const m = -0.6*el; // inside means cross < -margin (screen y is down, so CCW-in-math reads clockwise here)
    const f0 = ex*(P[1]-a[1]) - ey*(P[0]-a[0]);
    const fd = ex*dy - ey*dx;
    if (Math.abs(fd)<1e-12){ if (f0 >= m) return null; continue; }
    const t = (m - f0)/fd;
    if (fd > 0) tL = Math.min(tL, t); else tE = Math.max(tE, t);
    if (tE >= tL) return null;
  }
  return [tE, tL];
}
function visibleParts(P, Q, occ){
  let vis=[[0,1]];
  for (const o of occ){
    const h = clipInside(P,Q,o.q,o.bb); if (!h) continue;
    const next=[];
    for (const [a,b] of vis){
      if (h[1]<=a || h[0]>=b){ next.push([a,b]); continue; }
      if (h[0]>a) next.push([a,h[0]]);
      if (h[1]<b) next.push([h[1],b]);
    }
    vis=next; if (!vis.length) break;
  }
  return vis;
}
function strokeRing(pts, occ, out){
  const n=pts.length, lerp=(A,B,t)=>[A[0]+(B[0]-A[0])*t, A[1]+(B[1]-A[1])*t];
  const polys=[]; let cur=null, endedAtOne=false;
  for (let i=0;i<n;i++){
    const A=pts[i], B=pts[(i+1)%n];
    const parts = visibleParts(A,B,occ);
    if (!parts.length){ cur=null; endedAtOne=false; continue; }
    for (const [a,b] of parts){
      if (b-a < 1e-4) continue;
      const s=lerp(A,B,a), e=lerp(A,B,b);
      if (cur && endedAtOne && a<1e-6) cur.push(e);
      else { cur=[s,e]; polys.push(cur); }
      endedAtOne = b>1-1e-6;
    }
    if (!(parts[parts.length-1][1]>1-1e-6)) { cur=null; endedAtOne=false; }
  }
  // a fully visible start joins the last run around the loop
  if (polys.length>1 && cur && endedAtOne && polys[0][0][0]===pts[0][0] && polys[0][0][1]===pts[0][1] && cur!==polys[0]){
    cur.push(...polys[0].slice(1)); polys.shift();
  }
  out.push(...polys);
}
function lineDrawing(faces, items, inkC, edgeC, ew, edges){
  const occAll = faces.map(f=>{ const q=ccw(f.quad); const xs=q.map(p=>p[0]), ys=q.map(p=>p[1]);
    return {q, bb:[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]}; });
  for (let k=0;k<faces.length;k++){
    const occ = occAll.slice(k+1), letters=[], edgesOut=[];
    for (const r of faces[k].rings) strokeRing(r, occ, letters);
    if (edges) strokeRing(faces[k].quad, occ, edgesOut);
    if (edgesOut.length) items.push({k:'lines', paths:edgesOut, color:edgeC, w:ew});
    if (letters.length) items.push({k:'lines', paths:letters, color:inkC, w:S.letterW});
  }
}

/* ================= rendering ================= */
const cv = $('cv'), ctx = cv.getContext('2d'), stage = $('stage');
function poly(c, pts){ c.moveTo(pts[0][0],pts[0][1]); for(let i=1;i<pts.length;i++) c.lineTo(pts[i][0],pts[i][1]); c.closePath(); }
function paint(c, scene, W, H, transparent){
  c.clearRect(0,0,W,H);
  if (!transparent){ c.fillStyle=scene.bg; c.fillRect(0,0,W,H); }
  c.lineJoin='round'; c.lineCap='round';
  const outline = S.letter==='outline';
  for (const it of scene.items){
    if (it.k==='face'){ c.beginPath(); poly(c,it.pts); c.fillStyle=it.fill; c.fill(); c.strokeStyle=it.fill; c.lineWidth=.6; c.stroke(); }
    else if (it.k==='glyph'){ c.beginPath(); for (const r of it.rings) poly(c,r);
      if (outline){ c.strokeStyle=it.ink; c.lineWidth=S.letterW; c.stroke(); } else { c.fillStyle=it.ink; c.fill('nonzero'); } }
    else if (it.k==='lines'){ c.beginPath(); for (const pl of it.paths){ c.moveTo(pl[0][0],pl[0][1]); for(let i=1;i<pl.length;i++) c.lineTo(pl[i][0],pl[i][1]); } c.strokeStyle=it.color; c.lineWidth=it.w; c.stroke(); }
    else { c.beginPath(); poly(c,it.pts); c.strokeStyle=it.color; c.lineWidth=it.w; c.stroke(); }
  }
}
let lastScene=null;
function render(){
  if (S.mode==='carved'){
    if (S.draw==='line'){ if (T3) T3.renderer.domElement.hidden=true; cv.hidden=false; renderCarvedLines(); return; }
    cv.hidden=true; if (T3) T3.renderer.domElement.hidden=false;
    if (renderCarved()) return;
  }
  const W = stage.clientWidth, H = stage.clientHeight, dpr = Math.min(3, devicePixelRatio||1);
  if (cv.width!==Math.round(W*dpr) || cv.height!==Math.round(H*dpr)){ cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr); }
  const sc = computeScene(W,H,stageInsets()); lastScene=sc;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  paint(ctx, sc, W, H, S.transparent);
  lastPick={cam:sc.cam, cubes:sc.cubes, size:sc.size}; drawSelection(ctx);
  paintStageChrome();
  readCam(sc.fovDeg, sc.count);
}
function stageInsets(){ const h=$('hudwrap'); return {t:h.offsetTop+h.offsetHeight+8, b:stage.clientWidth<520?44:30}; }
function readCam(fovDeg, count){
  const sc={fovDeg, count};
  const mmTxt = S.lens>=1000 ? '≈ orthographic' : Math.round(S.lens)+' mm';
  $('lensVal').textContent = `${mmTxt} · ${sc.fovDeg<1.5?sc.fovDeg.toFixed(1):Math.round(sc.fovDeg)}°`;
  $('camRead').textContent = `${mmTxt} · ${sc.fovDeg<1.5?sc.fovDeg.toFixed(1):Math.round(sc.fovDeg)}° FOV · orbit ${Math.round(S.yaw)}° · elev ${Math.round(S.pitch)}°`;
  $('count').textContent = sc.count + (sc.count===1?' block':' blocks');
}
let raf=0; const draw=()=>{ if(!raf) raf=requestAnimationFrame(()=>{raf=0; render();}); };
new ResizeObserver(draw).observe(stage);

/* ================= controls ================= */
const LENS_MIN=10, LENS_MAX=1200;
const lensToV = mm=>Math.round(1000*Math.log(mm/LENS_MIN)/Math.log(LENS_MAX/LENS_MIN));
const vToLens = v=>LENS_MIN*Math.pow(LENS_MAX/LENS_MIN, v/1000);
function syncCam(){
  $('lens').value=lensToV(S.lens); $('yaw').value=Math.round(S.yaw); $('pitch').value=Math.round(S.pitch);
  $('roll').value=Math.round(S.roll); $('zoom').value=Math.round(S.zoom*100);
  $('yawVal').textContent=Math.round(S.yaw)+'°'; $('pitchVal').textContent=Math.round(S.pitch)+'°';
  $('rollVal').textContent=Math.round(S.roll)+'°'; $('zoomVal').textContent=Math.round(S.zoom*100)+'%';
}
const clearPreset=()=>document.querySelectorAll('#hudwrap [data-p]').forEach(b=>b.classList.remove('on'));
$('lens').addEventListener('input',e=>{S.lens=vToLens(+e.target.value); clearPreset(); draw();});
for (const k of ['yaw','pitch','roll']) $(k).addEventListener('input',e=>{S[k]=+e.target.value; clearPreset(); syncCam(); draw();});
$('zoom').addEventListener('input',e=>{S.zoom=e.target.value/100; syncCam(); draw();});
document.querySelectorAll('#hudwrap [data-p]').forEach(b=>b.addEventListener('click',()=>{
  const from={...S}, to=PRESETS[b.dataset.p]; clearPreset(); b.classList.add('on');
  const t0=performance.now(), dur=matchMedia('(prefers-reduced-motion: reduce)').matches?1:520;
  const lf=Math.log(from.lens), lt=Math.log(to.lens);
  let dy=((to.yaw-from.yaw+540)%360)-180;
  const step=now=>{ const k=Math.min(1,(now-t0)/dur), e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
    S.lens=Math.exp(lf+(lt-lf)*e); S.yaw=from.yaw+dy*e; S.pitch=from.pitch+(to.pitch-from.pitch)*e; S.roll=from.roll+(to.roll-from.roll)*e; S.zoom=from.zoom+(to.zoom-from.zoom)*e;
    if (k>=1){ S.yaw=((S.yaw+540)%360)-180; }
    syncCam(); render(); if(k<1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}));

function readout(){
  if (window.__cornerReady) refreshBlockList();
  const c=chars(S.corner)[0]||'', rd=s=>(c+s).replace(/ /g,'·');
  const parts=[];
  if (S.left) parts.push(`<b>←</b> ${rd(S.left)}`);
  if (S.right) parts.push(`<b>→</b> ${rd(S.right)}`);
  if (S.vert) parts.push(`<b>${S.vdir<0?'↓':'↑'}</b> ${rd(S.vert)}`);
  $('reads').innerHTML = parts.length ? 'Reads outward ' + parts.join(' &nbsp; ') : 'Add letters to an arm to start.';
}
const esc=s=>s.replace(/[&<>]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[m]));
$('corner').addEventListener('input',e=>{ const a=chars(e.target.value); const ch=a[a.length-1]||''; e.target.value=ch; S.corner=ch; readout(); draw(); });
$('corner').addEventListener('focus',e=>e.target.select());
for (const [id,k] of [['armLeft','left'],['armRight','right'],['armVert','vert']])
  $(id).addEventListener('input',e=>{ S[k]=chars(e.target.value).slice(0,14).join(''); readout(); draw(); });
// readout uses esc via text only (inputs are plain letters); guard anyway
const _readout=readout; readout=function(){ const keep={...S}; S.corner=esc(S.corner); S.left=esc(S.left); S.right=esc(S.right); S.vert=esc(S.vert); _readout(); Object.assign(S,{corner:keep.corner,left:keep.left,right:keep.right,vert:keep.vert}); };
document.querySelectorAll('#vdir button').forEach(b=>b.addEventListener('click',()=>{
  S.vdir=+b.dataset.v; document.querySelectorAll('#vdir button').forEach(x=>x.classList.toggle('on',x===b));
  $('vArrow').textContent=$('cvArrow').textContent=S.vdir<0?'↓':'↑'; readout(); if(S.mode==='carved'){ buildCarved(); } draw();
}));
$('size').addEventListener('input',e=>{S.size=e.target.value/100; $('sizeVal').textContent=e.target.value+'%'; TYPE[S.mode].size=S.size; changed();});
$('stretch').addEventListener('change',e=>{S.stretch=e.target.checked; TYPE[S.mode].stretch=S.stretch; changed();});
document.querySelectorAll('#letterMode button').forEach(b=>b.addEventListener('click',()=>{
  S.letter=b.dataset.v; document.querySelectorAll('#letterMode button').forEach(x=>x.classList.toggle('on',x===b)); draw();
}));
$('edges').addEventListener('change',e=>{S.edges=e.target.checked; draw();});
$('edgeW').addEventListener('input',e=>{S.edgeW=e.target.value/10; $('edgeVal').textContent=S.edgeW.toFixed(1)+' px'; draw();});
$('transparent').addEventListener('change',e=>{S.transparent=e.target.checked; draw();});

// finish swatches (each drawn as a tiny cube)
const swWrap=$('styles');
for (const [id,st] of Object.entries(STYLES)){
  const b=document.createElement('button'); b.className='sw'+(id===S.style?' on':''); b.dataset.s=id; b.setAttribute('aria-label',st.name+' finish');
  const c=document.createElement('canvas'); c.width=104; c.height=80; b.append(c); const sp=document.createElement('span'); sp.textContent=st.name; b.append(sp);
  const g=c.getContext('2d'); g.fillStyle=st.bg; g.fillRect(0,0,104,80);
  const cx=52, cy=42, s=22, h=s*.58;
  const faces=[[[cx,cy-h*2],[cx+s,cy-h],[cx,cy],[cx-s,cy-h]],[[cx-s,cy-h],[cx,cy],[cx,cy+s*1.15],[cx-s,cy+s*1.15-h]],[[cx,cy],[cx+s,cy-h],[cx+s,cy+s*1.15-h],[cx,cy+s*1.15]]];
  [.95,.78,.55].forEach((t,i)=>{g.beginPath(); poly(g,faces[i]); g.fillStyle=mix(st.lo,st.hi,t); g.fill(); if(st.edges){g.strokeStyle=st.edge; g.lineWidth=1; g.stroke();}});
  g.fillStyle=st.ink; g.font='600 13px "Corner Sub", Helvetica, Arial, sans-serif'; g.textAlign='center'; g.textBaseline='middle';
  g.save(); g.transform(1,.58,0,1,cx-s/2,cy-h/2+s*.58); g.fillText('A',0,0); g.restore();
  g.save(); g.transform(1,-.58,0,1,cx+s/2,cy-h/2+s*.58); g.fillText('A',0,0); g.restore();
  b.addEventListener('click',()=>{ S.style=id; S.bg=null; syncBg(); S.edges=st.edges||S.draw==='line'; $('edges').checked=S.edges; syncColors(); swWrap.querySelectorAll('.sw').forEach(x=>x.classList.toggle('on',x===b)); syncSil(); draw(); });
  swWrap.append(b);
}
document.fonts.load('600 13px "Corner Sub"').then(()=>{ /* redraw swatch letters once the face is ready */
  swWrap.querySelectorAll('.sw').forEach(b=>{ const st=STYLES[b.dataset.s], g=b.querySelector('canvas').getContext('2d'); const cx=52,cy=42,s=22,h=s*.58;
    g.fillStyle=st.ink; g.font='600 13px "Corner Sub", Helvetica, Arial, sans-serif'; g.textAlign='center'; g.textBaseline='middle';
    g.save(); g.transform(1,.58,0,1,cx-s/2,cy-h/2+s*.58); g.fillText('A',0,0); g.restore();
    g.save(); g.transform(1,-.58,0,1,cx+s/2,cy-h/2+s*.58); g.fillText('A',0,0); g.restore(); });
}).catch(()=>{});

/* ---- orbit by drag, zoom by wheel / pinch ---- */
const ptrs=new Map(); let pinch0=0, zoom0=1;
stage.addEventListener('pointerdown',e=>{ if (e.target.tagName!=='CANVAS') return; stage.setPointerCapture(e.pointerId); ptrs.set(e.pointerId,[e.clientX,e.clientY]);
  if (ptrs.size===2){ const [a,b]=[...ptrs.values()]; pinch0=Math.hypot(a[0]-b[0],a[1]-b[1]); zoom0=S.zoom; } });
stage.addEventListener('pointermove',e=>{ if(!ptrs.has(e.pointerId)) return; const prev=ptrs.get(e.pointerId); ptrs.set(e.pointerId,[e.clientX,e.clientY]);
  if (ptrs.size===2){ const [a,b]=[...ptrs.values()]; const d=Math.hypot(a[0]-b[0],a[1]-b[1]); S.zoom=Math.min(3,Math.max(.4,zoom0*d/(pinch0||d))); }
  else { S.yaw=((S.yaw-(e.clientX-prev[0])*.4+540)%360)-180; S.pitch=Math.max(-89,Math.min(89,S.pitch+(e.clientY-prev[1])*.3)); clearPreset(); }
  syncCam(); draw(); });
let downAt=null, dragged=false;
stage.addEventListener('pointerdown',e=>{ if (e.target.tagName==='CANVAS'){ downAt=[e.clientX,e.clientY]; dragged=false; } });
stage.addEventListener('pointermove',e=>{ if (downAt && Math.hypot(e.clientX-downAt[0], e.clientY-downAt[1])>4) dragged=true; });
const up=e=>{ ptrs.delete(e.pointerId);
  if (e.type==='pointerup' && downAt && !dragged && ptrs.size===0){ const b=stage.getBoundingClientRect(); pickBlock(e.clientX-b.left, e.clientY-b.top); }
  downAt=null; };
stage.addEventListener('pointerup',up); stage.addEventListener('pointercancel',up);
stage.addEventListener('wheel',e=>{ e.preventDefault(); S.zoom=Math.min(3,Math.max(.4,S.zoom*Math.exp(-e.deltaY*.0015))); syncCam(); draw(); },{passive:false});

/* ================= font loading ================= */
const fontSel=$('font');
function fillFontSelect(){
  fontSel.innerHTML=''; for (const f of fonts){ const o=document.createElement('option'); o.value=f.id; o.textContent=f.name; fontSel.append(o); }
  if (!fonts.some(f=>f.id===KO_ID)){ const o=document.createElement('option'); o.value=KO_ID; o.textContent='Pretendard Medium · 한글 (loads on use)'; fontSel.append(o); }
  fontSel.value=font.id;
}
function setFontState(){
  const st=$('fontState');
  if (font.id==='sub'){ st.className='fontstate'; st.textContent='Showing a substitute. Neue Haas Grotesk is a licensed typeface, so it can’t ship inside this page. Load your own OTF, TTF or WOFF file and it’s used for every block and kept in this browser for next time.'; }
  else { st.className='fontstate ok'; st.textContent=`Using ${font.name}.`; }
}
async function useFont(f){
  font=f; fontSel.value=f.id; setFontState(); ringCache.clear(); maskCache.clear(); geoCache.clear(); scheduleCarve();
  try{ localStorage.setItem('corner.font', f.id); }catch(e){}
  if (f.buf){ try{ const ff=new FontFace('Corner Upload', f.buf.slice(0)); await ff.load(); for (const x of [...document.fonts]) if (x.family.replace(/"/g,'')==='Corner Upload') document.fonts.delete(x); document.fonts.add(ff);}catch(e){} }
  else { for (const x of [...document.fonts]) if (x.family.replace(/"/g,'')==='Corner Upload') document.fonts.delete(x); }
  draw();
}
fontSel.addEventListener('change',async()=>{ if (fontSel.value===KO_ID){ const f=await loadKorean(); if (f) useFont(f); else fontSel.value=font.id; return; } const f=fonts.find(x=>x.id===fontSel.value); if(f) useFont(f); });
/* ---- Korean: Pretendard, fetched once when first needed (the built-in face has Latin only) ---- */
const KO_ID='ko:pretendard', KO_URL='https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/static/woff/Pretendard-Medium.woff';
let koLoading=null;
function loadKorean(){
  const have=fonts.find(f=>f.id===KO_ID); if (have) return Promise.resolve(have);
  if (koLoading) return koLoading;
  toast('Loading the Korean typeface (Pretendard)…');
  koLoading=(async()=>{
    try{
      // the page's own copy first (inside Claude a page may only fetch its own files), then the CDN
      let buf=null;
      for (const u of ['fonts/Pretendard-Medium.woff', KO_URL]){ try{ const r=await fetch(u); if (r.ok){ buf=await r.arrayBuffer(); break; } }catch(e){} }
      if (!buf) throw new Error('no font');
      const f=parseFont(buf, 'Pretendard Medium'); f.id=KO_ID; f.name='Pretendard Medium · 한글';
      fonts.push(f); fillFontSelect(); return f;
    }catch(e){ toast('The Korean typeface didn’t load. Check your connection, or load a Korean font file.'); return null; }
    finally{ koLoading=null; }
  })();
  return koLoading;
}
const HANGUL=/[\u1100-\u11FF\u3131-\u318E\uAC00-\uD7A3]/;
const fontHas=(f,ch)=>!!getGlyph(f,ch);
// typing Hangul with a face that has none switches to Pretendard by itself
async function ensureKorean(text){
  const ko=Array.from(text||'').filter(c=>HANGUL.test(c));
  if (!ko.length || ko.every(c=>fontHas(font,c))) return;
  const f=await loadKorean(); if (f && font!==f){ await useFont(f); toast('Switched to Pretendard for 한글'); }
}
document.addEventListener('input',e=>{ const t=e.target; if (t && t.tagName==='INPUT' && (t.type==='text'||!t.getAttribute('type'))) ensureKorean(t.value); });
document.addEventListener('compositionend',e=>{ const t=e.target; if (t && t.tagName==='INPUT') ensureKorean(t.value); });
// the button lives in the page; create it if an older cached page doesn't have it yet
if (!$('loadKo')){ const b=document.createElement('button'); b.className='b'; b.id='loadKo'; b.textContent='한글 · Pretendard'; $('loadFont').after(b); }
$('loadKo').addEventListener('click',async()=>{ const f=await loadKorean(); if (f){ await useFont(f); toast('Using Pretendard — type 한글 into the words'); } });
function parseFont(buf, fileName){
  const sig = new TextDecoder().decode(new Uint8Array(buf.slice(0,4)));
  if (sig==='wOF2') throw new Error('WOFF2 files can’t be read here. Use the OTF, TTF or WOFF version of the font.');
  if (!window.opentype) throw new Error('The font reader didn’t load. Check your connection and reload the page.');
  const ot = opentype.parse(buf);
  const nm = (ot.names.fullName && (ot.names.fullName.en || Object.values(ot.names.fullName)[0])) || fileName;
  const f = {id:'up:'+nm, name:nm, kind:'ot', ot, buf};
  f.cap = capOf(f);
  return f;
}
$('loadFont').addEventListener('click',()=>$('fontFile').click());
$('fontFile').addEventListener('change',async e=>{
  const file=e.target.files[0]; e.target.value=''; if(!file) return;
  try{
    const buf=await file.arrayBuffer(); const f=parseFont(buf, file.name);
    const i=fonts.findIndex(x=>x.id===f.id); if(i>=0) fonts.splice(i,1,f); else fonts.push(f);
    fillFontSelect(); await useFont(f); toast(`Loaded ${f.name}`);
    idbPut({id:f.id, name:f.name, buf});
  }catch(err){ toast(err.message||'That file isn’t a font this page can read.'); }
});
// keep uploaded fonts in this browser
function idb(){ return new Promise((res,rej)=>{ const r=indexedDB.open('corner-letters',1); r.onupgradeneeded=()=>r.result.createObjectStore('fonts',{keyPath:'id'}); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); }); }
async function idbPut(rec){ try{ const db=await idb(); db.transaction('fonts','readwrite').objectStore('fonts').put(rec); }catch(e){} }
async function idbAll(){ try{ const db=await idb(); return await new Promise(res=>{ const q=db.transaction('fonts').objectStore('fonts').getAll(); q.onsuccess=()=>res(q.result||[]); q.onerror=()=>res([]); }); }catch(e){ return []; } }
async function restoreFonts(){
  const recs = await idbAll(); let want=null; try{ want=localStorage.getItem('corner.font'); }catch(e){}
  for (const r of recs){ try{ const f=parseFont(r.buf, r.name); if(!fonts.some(x=>x.id===f.id)) fonts.push(f); }catch(e){} }
  fillFontSelect();
  if (want===KO_ID){ const f=await loadKorean(); if (f){ await useFont(f); return; } }
  const pick = fonts.find(x=>x.id===want) || (want ? null : fonts.find(x=>/haas/i.test(x.name)));
  if (pick && pick!==font) await useFont(pick);
}

/* ================= export ================= */
function toast(msg){ const t=$('toast'); t.textContent=msg; t.classList.add('show'); clearTimeout(toast.h); toast.h=setTimeout(()=>t.classList.remove('show'),2600); }
function baseName(){
  const c=chars(S.corner)[0]||'', part=s=>(c+s).replace(/\s/g,'_');
  return ('corner-'+[S.left&&part(S.left),S.right&&part(S.right),S.vert&&part(S.vert)].filter(Boolean).join('-')).replace(/[^\w-]/g,'').slice(0,80) || 'corner-letters';
}
function buildSvg(){
  const W=stage.clientWidth, H=stage.clientHeight, sc=sceneForExport(W,H), f=v=>v.toFixed(2);
  const pd=pts=>'M'+pts.map(p=>f(p[0])+' '+f(p[1])).join('L')+'Z';
  const out=[`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`,
    `<!-- A Third Form · ${esc(font.name)} · ${Math.round(S.lens)}mm · orbit ${Math.round(S.yaw)} · elev ${Math.round(S.pitch)} -->`];
  if (!S.transparent) out.push(`<rect width="${W}" height="${H}" fill="${sc.bg}"/>`);
  out.push('<g stroke-linejoin="round" stroke-linecap="round">');
  const outline=S.letter==='outline';
  for (const it of sc.items){
    if (it.k==='face') out.push(`<path d="${pd(it.pts)}" fill="${it.fill}" stroke="${it.fill}" stroke-width=".6"/>`);
    else if (it.k==='glyph') out.push(outline ? `<path d="${it.rings.map(pd).join('')}" fill="none" stroke="${it.ink}" stroke-width="${f(S.letterW)}"/>` : `<path d="${it.rings.map(pd).join('')}" fill="${it.ink}" fill-rule="nonzero"/>`);
    else if (it.k==='lines') out.push(`<path d="${it.paths.map(pl=>'M'+pl.map(p=>f(p[0])+' '+f(p[1])).join('L')).join('')}" fill="none" stroke="${it.color}" stroke-width="${f(it.w)}"/>`);
    else out.push(`<path d="${pd(it.pts)}" fill="none" stroke="${it.color}" stroke-width="${f(it.w)}"/>`);
  }
  out.push('</g></svg>');
  return out.join('\n');
}
function buildPng(){
  return new Promise((res,rej)=>{
    const W=stage.clientWidth, H=stage.clientHeight, k=3200/Math.max(W,H);
    const c=document.createElement('canvas'); c.width=Math.round(W*k); c.height=Math.round(H*k);
    const g=c.getContext('2d'); g.setTransform(k,0,0,k,0,0);
    paint(g, sceneForExport(W,H), W, H, S.transparent);
    c.toBlob(b=>b?res(b):rej(new Error('PNG failed')),'image/png');
  });
}
let downloads=null;
async function initDownloads(){
  for (let i=0;i<20 && !window.claude;i++) await new Promise(r=>setTimeout(r,100));
  try{ downloads = await (window.claude?.use?.('downloads') ?? null); }catch(e){ downloads=null; }
  // outside Claude (e.g. on GitHub Pages): save through the browser's own download
  if (!downloads && !window.claude) downloads = {save: async ({filename, data})=>{
    const blob = data instanceof Blob ? data : new Blob([data], {type: /\.svg$/i.test(filename) ? 'image/svg+xml' : 'application/octet-stream'});
    const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url), 4000);
  }};
  if (!downloads){ $('dlSvg').disabled=$('dlPng').disabled=$('dlStl').disabled=$('dlBlend').disabled=true; $('dlHint').textContent='Downloads aren’t available in this view. Open the page in Claude to export.'; }
}
async function save(filename, data){
  if (!downloads) return toast('Downloads aren’t available in this view.');
  try{ await downloads.save({filename, data}); toast('Saved '+filename); }
  catch(e){ toast({declined:'Download cancelled.', rate_limited:'A save prompt is already open.', too_large:'File too large.'}[e?.code] || 'Download isn’t available here.'); }
}
const exportName=()=>S.mode==='carved' ? carvedName() : baseName();
$('dlSvg').addEventListener('click',()=>save(exportName()+'.svg', buildSvg()));
$('dlPng').addEventListener('click',async()=>{ try{ save(exportName()+'.png', (S.mode==='carved' && S.draw!=='line') ? await carvedPng() : await buildPng()); }catch(e){ toast('PNG export failed.'); } });

/* ================= carved blocks ================= */
// Face frames used for carving, as seen from the default corner view (+X, +Y, +Z faces).
const FRAME_Z = {u:[0,1,0], r:[1,0,0]};          // left face
const FRAME_X = {u:[0,1,0], r:[0,0,-1]};         // right face
function frameTop(arm){ const u = arm==='left'?[0,0,-1] : arm==='right'?[-1,0,0] : [0,0,-1]; return {u, r:cross(u,[0,1,0])}; }

// relief: every block is cut by the vertical plane through its centre facing the camera's 45° corner view, so only the
// half that holds the front edge (where the Left and Right letters meet) stands out of one flat canvas, x + z = 1
const reliefOn=()=>S.relief && S.layout==='row' && S.rowDir!=='v';
const CANVAS_T=[Math.SQRT1_2,0,-Math.SQRT1_2], CANVAS_N=[Math.SQRT1_2,0,Math.SQRT1_2], CANVAS_O=[.5,0,.5];
function canvasRect(cubes){
  const k=1-S.gap, m=.45; let s0=Infinity, s1=-Infinity, y0=Infinity, y1=-Infinity;
  for (const q of cubes){ const c=add(q.p,[.5,.5,.5]), sc=dot(sub(c,CANVAS_O),CANVAS_T); s0=Math.min(s0,sc); s1=Math.max(s1,sc); y0=Math.min(y0,c[1]); y1=Math.max(y1,c[1]); }
  const hs=k*Math.SQRT1_2+m, hy=k/2+m, P=(s,y)=>add(add(CANVAS_O, mul(CANVAS_T,s)), [0,y,0]);
  return [P(s0-hs,y0-hy), P(s1+hs,y0-hy), P(s1+hs,y1+hy), P(s0-hs,y1+hy)];
}
function carvedCubes(){
  const cubes=[], at=(s,i)=>chars(s||'')[i]||'';
  const put=(p,arm,L)=>{ const i=cubes.filter(q=>q.arm===arm).length; cubes.push({p,arm,L,key:arm==='corner'?'corner':arm+':'+i,c:add(p,[.5,.5,.5])}); };
  const len=(a,b)=>Math.max(chars(a||'').length, chars(b||'').length);
  // extra space: the global spacing plus each block's own "space before", added up along the arm
  const sp=(arm,i)=>S.space+(S.spaceAt[arm+':'+i]||0);
  if (S.layout==='row' && S.rowDir==='v'){
    // vertical turn: a straight row along X; the first word is cut down from the Top, the second through the Front (Left) face.
    // Both views read along X, so the two words share one spacing.
    const n=len(C.row.a,C.row.b); let sx=0;
    for (let i=0;i<n;i++){ if (i) sx+=1+sp('row',i)+(S.spaceL['row:'+i]||0); put([sx,0,0],'row',{y:at(C.row.a,i), z:at(C.row.b,i)}); }
    return cubes;
  }
  if (S.layout==='row'){
    // two words on a diagonal: block i sits one step right in the Left view and one step right in the Right view
    // x sets the spacing you see in the Left view, z the spacing in the Right view, so each word can be spaced on its own
    const n=len(C.row.a,C.row.b); let sx=0, sz=0;
    for (let i=0;i<n;i++){
      if (i){ const k='row:'+i, l=S.spaceL[k]||0, r=S.spaceR[k]||0, rel=reliefOn();
        // on a canvas both views share one step, so every block stays centred on the same plane
        sx+=1+sp('row',i)+(rel?(l+r)/2:l); sz+=1+sp('row',i)+(rel?(l+r)/2:r); }
      put([sx,0,-sz],'row',{z:at(C.row.a,i), x:at(C.row.b,i)});
    }
    return cubes;
  }
  put([0,0,0],'corner',{z:at(C.corner.z,0), y:at(C.corner.y,0), x:at(C.corner.x,0)});
  // optional: each arm is also cut along its length by the corner letter for that axis,
  // so the corner still reads cleanly when the arm sits directly behind it
  const th=(ax)=>S.through ? {[ax]:at(C.corner[ax],0)} : {};
  let s=0;
  for (let i=0;i<len(C.left.z,C.left.y);i++){  s+=1+sp('left',i);  put([-s,0,0],'left', {z:at(C.left.z,i), y:at(C.left.y,i), ...th('x')}); }
  s=0;
  for (let i=0;i<len(C.right.x,C.right.y);i++){ s+=1+sp('right',i); put([0,0,-s],'right',{x:at(C.right.x,i), y:at(C.right.y,i), ...th('z')}); }
  s=0;
  for (let i=0;i<len(C.vert.z,C.vert.x);i++){  s+=1+sp('vert',i);  put([0,S.vdir*s,0],'vert',{z:at(C.vert.z,i), x:at(C.vert.x,i), ...th('y')}); }
  return cubes;
}

function blurMask(a, N, r){
  const b=new Float32Array(N*N);
  for (let pass=0; pass<2; pass++){
    for (let y=0;y<N;y++) for (let x=0;x<N;x++){ let s=0,n=0; for(let k=-r;k<=r;k++){const xx=x+k; s+= (xx>=0&&xx<N)?a[y*N+xx]:0; n++;} b[y*N+x]=s/n; }
    for (let y=0;y<N;y++) for (let x=0;x<N;x++){ let s=0,n=0; for(let k=-r;k<=r;k++){const yy=y+k; s+= (yy>=0&&yy<N)?b[yy*N+x]:0; n++;} a[y*N+x]=s/n; }
  }
}
const maskCache = new Map();
function letterMask(ch, N){
  const key=[font.id,ch,S.size,S.stretch,N,S.soften].join('|');
  if (maskCache.has(key)) return maskCache.get(key);
  let out = null;
  const rings = (ch && ch.trim()) ? glyphRings(ch) : [];
  if (rings.length){
    out = new Float32Array(N*N);
    const SS=4, M=N*SS, c=document.createElement('canvas'); c.width=c.height=M;
    const g=c.getContext('2d',{willReadFrequently:true});
    g.beginPath();
    for (const ring of rings){ ring.forEach(([s,t],i)=>{ const x=s*M, y=(1-t)*M; i?g.lineTo(x,y):g.moveTo(x,y); }); g.closePath(); }
    g.fillStyle='#000'; g.fill('nonzero');
    const d=g.getImageData(0,0,M,M).data;
    for (let v=0;v<N;v++) for (let u=0;u<N;u++){ let s=0; for(let dy=0;dy<SS;dy++){ const row=(v*SS+dy)*M; for(let dx=0;dx<SS;dx++) s+=d[(row+u*SS+dx)*4+3]; } out[v*N+u]=s/(SS*SS*255); }
    if (S.soften>0) blurMask(out, N, Math.round(S.soften*N/44));
  }
  maskCache.set(key, out);   // null = blank, no carving along this axis
  return out;
}
function sampleMask(m, N, s, t){
  const fx=s*N-.5, fy=(1-t)*N-.5, x0=Math.floor(fx), y0=Math.floor(fy), ax=fx-x0, ay=fy-y0;
  const g=(x,y)=>(x<0||y<0||x>=N||y>=N)?0:m[y*N+x];
  return (g(x0,y0)*(1-ax)+g(x0+1,y0)*ax)*(1-ay) + (g(x0,y0+1)*(1-ax)+g(x0+1,y0+1)*ax)*ay;
}
function surfaceNets(F, P, N){
  const P2=P*P, vid=new Int32Array(P*P*P).fill(-1), pos=[], idx=[];
  const corner=[], edges=[];
  for (let c=0;c<8;c++) corner.push([c&1,(c>>1)&1,(c>>2)&1]);
  for (let c=0;c<8;c++) for (const bit of [1,2,4]) if(!(c&bit)) edges.push([c,c|bit]);
  const cv8=new Float32Array(8);
  for (let k=0;k<P-1;k++) for (let j=0;j<P-1;j++) for (let i=0;i<P-1;i++){
    let mask=0;
    for (let c=0;c<8;c++){ const o=corner[c], v=F[(i+o[0])+(j+o[1])*P+(k+o[2])*P2]; cv8[c]=v; if(v>0) mask|=1<<c; }
    if (mask===0||mask===255) continue;
    let sx=0,sy=0,sz=0,n=0;
    for (const [a,b] of edges){ const va=cv8[a], vb=cv8[b]; if((va>0)===(vb>0)) continue;
      const t=va/(va-vb), A=corner[a], B=corner[b]; sx+=A[0]+(B[0]-A[0])*t; sy+=A[1]+(B[1]-A[1])*t; sz+=A[2]+(B[2]-A[2])*t; n++; }
    vid[i+j*P+k*P2]=pos.length/3;
    pos.push((i-.5+sx/n)/N, (j-.5+sy/n)/N, (k-.5+sz/n)/N);
  }
  const quad=(a,b,c,d,inside)=>{ if(a<0||b<0||c<0||d<0) return; inside?idx.push(a,b,c,a,c,d):idx.push(a,c,b,a,d,c); };
  for (let k=0;k<P-1;k++) for (let j=0;j<P-1;j++) for (let i=0;i<P-1;i++){
    const p=i+j*P+k*P2, in0=F[p]>0;
    if (j>0&&k>0&&in0!==(F[p+1]>0))  quad(vid[p],vid[p-P],vid[p-P-P2],vid[p-P2],in0);
    if (i>0&&k>0&&in0!==(F[p+P]>0))  quad(vid[p],vid[p-P2],vid[p-1-P2],vid[p-1],in0);
    if (i>0&&j>0&&in0!==(F[p+P2]>0)) quad(vid[p],vid[p-1],vid[p-1-P],vid[p-P],in0);
  }
  let vol=0;
  for (let t=0;t<idx.length;t+=3){ const a=idx[t]*3,b=idx[t+1]*3,c=idx[t+2]*3;
    vol+=pos[a]*(pos[b+1]*pos[c+2]-pos[b+2]*pos[c+1])-pos[a+1]*(pos[b]*pos[c+2]-pos[b+2]*pos[c])+pos[a+2]*(pos[b]*pos[c+1]-pos[b+1]*pos[c]); }
  if (vol<0) for (let t=0;t<idx.length;t+=3){ const x=idx[t+1]; idx[t+1]=idx[t+2]; idx[t+2]=x; }
  return {pos:new Float32Array(pos), idx:new Uint32Array(idx)};
}
const geoCache = new Map();
function carveBlock(q, N){
  const cut=q.arm==='row' && reliefOn();
  const key=[font.id,q.arm,JSON.stringify(q.L),S.size,S.stretch,S.soften,N,cut].join('|');
  if (geoCache.has(key)) return geoCache.get(key);
  const specs=[];
  if ('z' in q.L){ const m=letterMask(q.L.z,N); if(m) specs.push({...FRAME_Z,m,ax:'z'}); }
  if ('x' in q.L){ const m=letterMask(q.L.x,N); if(m) specs.push({...FRAME_X,m,ax:'x'}); }
  if ('y' in q.L){ const m=letterMask(q.L.y,N); if(m) specs.push({...frameTop(q.arm),m,ax:'y'}); }
  const P=N+2, F=new Float32Array(P*P*P).fill(-.5);
  for (let z=0;z<N;z++) for (let y=0;y<N;y++) for (let x=0;x<N;x++){
    const d=[(x+.5)/N-.5,(y+.5)/N-.5,(z+.5)/N-.5];
    let v=1;
    for (const sp of specs){ const m=sampleMask(sp.m,N,dot(d,sp.r)+.5,dot(d,sp.u)+.5); if(m<v) v=m; }
    if (cut){ const m=Math.max(0,Math.min(1,.5+(d[0]+d[2])*Math.SQRT1_2*N)); if (m<v) v=m; }
    F[(x+1)+(y+1)*P+(z+1)*P*P]=v-.5;
  }
  const g=surfaceNets(F,P,N);
  geoCache.set(key,g); if (geoCache.size>400) geoCache.delete(geoCache.keys().next().value);
  return g;
}

/* ---- three.js view ---- */
let T3=null, merged=null, carveTimer=0;
function ensureThree(){
  if (T3) return T3;
  if (!window.THREE) return null;
  let renderer;
  try{ renderer=new THREE.WebGLRenderer({antialias:true, alpha:true, preserveDrawingBuffer:true}); }catch(e){ return null; }
  renderer.domElement.className='gl'; renderer.domElement.setAttribute('aria-label','Carved letter blocks. Drag to orbit, scroll to zoom.');
  stage.insertBefore(renderer.domElement, cv.nextSibling);
  const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(); cam.matrixAutoUpdate=false;
  const mat=new THREE.MeshStandardMaterial({roughness:.7, metalness:0}), sil=new THREE.MeshBasicMaterial();
  const mesh=new THREE.Mesh(new THREE.BufferGeometry(), mat); mesh.frustumCulled=false; scene.add(mesh);
  const hemi=new THREE.HemisphereLight(0xffffff,0x8a8a8a,.6); scene.add(hemi);
  const key=new THREE.DirectionalLight(0xffffff,.8); key.position.set(-.35,1,.62); scene.add(key);
  const fill=new THREE.DirectionalLight(0xffffff,.28); fill.position.set(.9,.15,.35); scene.add(fill);
  const tintLit=new THREE.MeshStandardMaterial({roughness:.7, metalness:0, vertexColors:true}), tintFlat=new THREE.MeshBasicMaterial({vertexColors:true});
  T3={renderer,scene,cam,mat,sil,mesh,hemi,key,fill,tintLit,tintFlat};
  return T3;
}
function buildCarved(){
  const N=S.detail, cubes=carvedCubes(), k=1-S.gap;
  let nv=0, ni=0; const parts=cubes.map(q=>{ const g=carveBlock(q,N); nv+=g.pos.length; ni+=g.idx.length; return {q,g}; });
  const pos=new Float32Array(nv), idx=new Uint32Array(ni); let vo=0, io=0;
  const tint=S.faceTint, tcol=tint ? new Float32Array(ni) : null; let to=0;
  const act=[];  // axes that actually carry letters: 0=x 1=y 2=z
  if (tint){ for (const q of cubes) for (const [a,ch] of Object.entries(q.L)) if (ch && ch.trim()){ const i='xyz'.indexOf(a); if (i>=0 && !act.includes(i)) act.push(i); }
    if (!act.length) act.push(0,1,2); }
  const AXC = tint ? ['x','y','z'].map(a=>new THREE.Color(S.faceCol[a])) : null;
  for (const {q,g} of parts){
    const base=vo/3;
    const R=rotOf(q.key), t=offOf(q.key)||[0,0,0];
    for (let i=0;i<g.pos.length;i+=3){
      let o=[(g.pos[i]-.5)*k,(g.pos[i+1]-.5)*k,(g.pos[i+2]-.5)*k]; if (R) o=mv(R,o);
      pos[vo++]=q.p[0]+.5+o[0]+t[0]; pos[vo++]=q.p[1]+.5+o[1]+t[1]; pos[vo++]=q.p[2]+.5+o[2]+t[2];
    }
    for (let i=0;i<g.idx.length;i++) idx[io++]=g.idx[i]+base;
    if (tint){ const P=g.pos, I=g.idx;
      for (let i=0;i<I.length;i+=3){
        const a=I[i]*3, b=I[i+1]*3, c=I[i+2]*3;
        const ux=P[b]-P[a], uy=P[b+1]-P[a+1], uz=P[b+2]-P[a+2], vx=P[c]-P[a], vy=P[c+1]-P[a+1], vz=P[c+2]-P[a+2];
        const n=[Math.abs(uy*vz-uz*vy), Math.abs(uz*vx-ux*vz), Math.abs(ux*vy-uy*vx)];
        let best=act[0]; for (const k of act) if (n[k]>n[best]) best=k;
        const col=AXC[best]; tcol[to++]=col.r; tcol[to++]=col.g; tcol[to++]=col.b;
      } }
  }
  merged={pos, idx, cubes};
  const t=ensureThree(); if (!t) return;
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos,3));
  geo.setIndex(new THREE.BufferAttribute(idx,1));
  geo.computeVertexNormals();
  let out=geo;
  if (tint){ out=geo.toNonIndexed(); geo.dispose();
    const nt=tcol.length/3, ca=new Float32Array(nt*9);
    for (let i=0;i<nt;i++) for (let j=0;j<3;j++){ ca[i*9+j*3]=tcol[i*3]; ca[i*9+j*3+1]=tcol[i*3+1]; ca[i*9+j*3+2]=tcol[i*3+2]; }
    out.setAttribute('color', new THREE.BufferAttribute(ca,3)); }
  t.mesh.geometry.dispose(); t.mesh.geometry=out;
}
function scheduleCarve(){
  if (S.mode!=='carved') return;
  if (S.draw==='line' || !window.THREE){ clearTimeout(carveTimer); carveTimer=setTimeout(()=>{ carveTimer=0; draw(); }, 60); return; }
  clearTimeout(carveTimer);
  carveTimer=setTimeout(()=>{ buildCarved(); draw(); }, 90);
}
function changed(){ if (S.mode==='carved') scheduleCarve(); else draw(); }
function setCam(cam, c, W, H){
  const r=new THREE.Vector3(...c.r), u=new THREE.Vector3(...c.u), b=new THREE.Vector3(...mul(c.f,-1));
  cam.matrix.makeBasis(r,u,b).setPosition(new THREE.Vector3(...c.E));
  cam.matrixWorldNeedsUpdate=true;
  const n=Math.max(.01,(c.dist-c.R)*.5), f=c.dist+c.R*2.5, A=-(f+n)/(f-n), B=-2*f*n/(f-n);
  cam.projectionMatrix.set(
    2*c.sc/W, 0, -(2*c.ox/W-1), 0,
    0, 2*c.sc/H, -(1-2*c.oy/H), 0,
    0, 0, A, B,
    0, 0, -1, 0);
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
}
function paintCarved(t, W, H, transparent){
  const st=STYLES[S.style];
  const cubes = merged ? merged.cubes : carvedCubes();
  const c=cameraFor(cubes, W, H, transparent===null ? stageInsets() : null);
  if (transparent===null) lastPick={cam:c, cubes, size:1-S.gap};
  setCam(t.cam, c, W, H);
  t.mat.color.set(S.ink || mix(st.lo, st.hi, .82)); t.hemi.groundColor.set(st.lo);
  t.sil.color.set(S.style==='ink' ? '#0B0B0C' : S.style==='blue' ? '#14228F' : '#151515');
  const hasCol = !!t.mesh.geometry.getAttribute('color');
  t.mesh.material = S.sil ? t.sil : (S.faceTint && hasCol) ? (S.faceFlat ? t.tintFlat : t.tintLit) : t.mat;
  const Ld=lightDir(S.yaw), Fd=lightDir(S.yaw, 150, 14);
  t.key.position.set(...Ld); t.key.intensity=1.6*S.contrast;
  t.fill.position.set(...Fd); t.fill.intensity=.12+.3*S.contrast;
  t.hemi.intensity=1.2*(1-S.contrast)+.05;
  t.renderer.setClearColor(bgColor(), transparent ? 0 : 1);
  t.renderer.render(t.scene, t.cam);
  return c;
}
function renderCarved(){
  const t=ensureThree(); if (!t) return false;
  if (!merged) buildCarved();
  const W=stage.clientWidth, H=stage.clientHeight, dpr=Math.min(2, devicePixelRatio||1);
  if (t.renderer.getPixelRatio()!==dpr) t.renderer.setPixelRatio(dpr);
  const sz=t.renderer.getSize(new THREE.Vector2()); if (sz.x!==W||sz.y!==H) t.renderer.setSize(W,H,false);
  const c=paintCarved(t, W, H, null);
  paintStageChrome();
  readCam(c.fov*180/Math.PI, merged ? merged.cubes.length : 0);
  return true;
}
function carvedPng(){
  return new Promise((res,rej)=>{
    const t=ensureThree(); if(!t) return rej(new Error('no gl'));
    const W=stage.clientWidth, H=stage.clientHeight, k=3200/Math.max(W,H), pr=t.renderer.getPixelRatio();
    t.renderer.setPixelRatio(1); t.renderer.setSize(Math.round(W*k),Math.round(H*k),false);
    paintCarved(t, W, H, S.transparent);
    t.renderer.domElement.toBlob(b=>{ t.renderer.setPixelRatio(pr); t.renderer.setSize(W,H,false); render(); b?res(b):rej(new Error('PNG failed')); },'image/png');
  });
}

/* ---- STL (binary, zipped: the viewer only saves certain file types) ---- */
function buildStl(){
  if (!merged || !merged.idx.length) return null;
  let {pos, idx}=merged; const mm=S.blockMm, relief=reliefOn();
  if (relief && S.reliefPlate){
    // canvas plate: the canvas rectangle, 8% of a block thick, reaching 1% into the relief so the two fuse when printed
    const r=canvasRect(merged.cubes), th=.08, f=mul(CANVAS_N,.01), b=mul(CANVAS_N,-th);
    const v=[...r.map(p=>add(p,f)), ...r.map(p=>add(p,b))], base=pos.length/3;
    const P=new Float32Array(pos.length+24); P.set(pos); v.forEach((p,i)=>P.set(p,pos.length+i*3));
    const q=[[0,1,2,3],[7,6,5,4],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]], I=[];
    for (const [a,b2,c,d] of q) I.push(base+a,base+b2,base+c, base+a,base+c,base+d);
    const J=new Uint32Array(idx.length+I.length); J.set(idx); J.set(I,idx.length); pos=P; idx=J;
  }
  // relief: canvas plane becomes the bed (x along the canvas, y up the canvas, z out of it); otherwise Y-up -> Z-up
  const W=i=>{ const p=[pos[i*3],pos[i*3+1],pos[i*3+2]]; if (!relief) return [p[0], -p[2], p[1]]; const d=sub(p,CANVAS_O); return [dot(d,CANVAS_T), d[1], dot(d,CANVAS_N)]; };
  let minZ=Infinity; for (let i=0;i<pos.length/3;i++) minZ=Math.min(minZ,W(i)[2]);
  const V=i=>{ const w=W(i); return [w[0]*mm, w[1]*mm, (w[2]-minZ)*mm]; };
  const tri=idx.length/3, buf=new ArrayBuffer(84+tri*50), dv=new DataView(buf);
  const head='A Third Form carved blocks';
  for (let i=0;i<head.length;i++) dv.setUint8(i, head.charCodeAt(i));
  dv.setUint32(80, tri, true); let o=84;
  for (let t=0;t<idx.length;t+=3){
    const a=V(idx[t]), b=V(idx[t+1]), c=V(idx[t+2]);
    const nn=norm(cross(sub(b,a),sub(c,a)));
    for (const v of [...nn,...a,...b,...c]){ dv.setFloat32(o,v,true); o+=4; }
    dv.setUint16(o,0,true); o+=2;
  }
  return new Uint8Array(buf);
}
const CRC=(()=>{const t=new Uint32Array(256); for(let n=0;n<256;n++){let c=n; for(let j=0;j<8;j++) c=c&1?0xEDB88320^(c>>>1):c>>>1; t[n]=c>>>0;} return t;})();
function crc32(u8){ let c=0xFFFFFFFF; for(let i=0;i<u8.length;i++) c=CRC[(c^u8[i])&255]^(c>>>8); return (c^0xFFFFFFFF)>>>0; }
function zipOne(name, data){
  const nm=new TextEncoder().encode(name), crc=crc32(data), sz=data.length;
  const lh=new DataView(new ArrayBuffer(30));
  lh.setUint32(0,0x04034b50,true); lh.setUint16(4,20,true); lh.setUint32(14,crc,true); lh.setUint32(18,sz,true); lh.setUint32(22,sz,true); lh.setUint16(26,nm.length,true);
  const cd=new DataView(new ArrayBuffer(46));
  cd.setUint32(0,0x02014b50,true); cd.setUint16(4,20,true); cd.setUint16(6,20,true); cd.setUint32(16,crc,true); cd.setUint32(20,sz,true); cd.setUint32(24,sz,true); cd.setUint16(28,nm.length,true);
  const end=new DataView(new ArrayBuffer(22));
  end.setUint32(0,0x06054b50,true); end.setUint16(8,1,true); end.setUint16(10,1,true); end.setUint32(12,46+nm.length,true); end.setUint32(16,30+nm.length+sz,true);
  return new Blob([lh.buffer,nm,data,cd.buffer,nm,end.buffer]);
}
// ---- Blender export: one OBJ (an object per block, Y-up) + a script that imports it and matches this camera ----
function buildBlenderZip(){
  const N=Math.max(64,S.detail), cubes=carvedCubes(), k=1-S.gap, f6=v=>(+v).toFixed(5);
  const obj=['# A Third Form carved blocks — Y-up, 1 unit = 1 block','mtllib a_third_form.mtl'];
  let vbase=1;
  cubes.forEach((q,bi)=>{
    const g=carveBlock(q,N); if (!g.idx.length) return;
    const R=rotOf(q.key), nv=g.pos.length/3, P=new Float32Array(g.pos.length), Nn=new Float32Array(g.pos.length);
    for (let i=0;i<g.pos.length;i+=3){
      let o=[(g.pos[i]-.5)*k,(g.pos[i+1]-.5)*k,(g.pos[i+2]-.5)*k]; if (R) o=mv(R,o);
      P[i]=q.p[0]+.5+o[0]; P[i+1]=q.p[1]+.5+o[1]; P[i+2]=q.p[2]+.5+o[2];
    }
    for (let t=0;t<g.idx.length;t+=3){
      const a=g.idx[t]*3,b=g.idx[t+1]*3,c=g.idx[t+2]*3;
      const n=cross([P[b]-P[a],P[b+1]-P[a+1],P[b+2]-P[a+2]],[P[c]-P[a],P[c+1]-P[a+1],P[c+2]-P[a+2]]);
      for (const j of [a,b,c]){ Nn[j]+=n[0]; Nn[j+1]+=n[1]; Nn[j+2]+=n[2]; }
    }
    const L=q.L, tag=[L.z,L.y,L.x].map(c=>c||'_').join('').replace(/[^\w]/g,'_');
    obj.push(`o ${q.arm==='corner'?'corner':q.arm+'_'+(bi)}_${tag}`, 'usemtl CornerLetters');
    const lines=[];
    for (let i=0;i<nv;i++) lines.push(`v ${P[i*3].toFixed(4)} ${P[i*3+1].toFixed(4)} ${P[i*3+2].toFixed(4)}`);
    for (let i=0;i<nv;i++){ const n=norm([Nn[i*3],Nn[i*3+1],Nn[i*3+2]]); lines.push(`vn ${n[0].toFixed(3)} ${n[1].toFixed(3)} ${n[2].toFixed(3)}`); }
    lines.push('s 1');
    for (let t=0;t<g.idx.length;t+=3){ const a=g.idx[t]+vbase, b=g.idx[t+1]+vbase, c=g.idx[t+2]+vbase; lines.push(`f ${a}//${a} ${b}//${b} ${c}//${c}`); }
    obj.push(lines.join('\n')); vbase+=nv;
  });
  if (vbase===1) return null;
  // camera of the current view, written in Blender's Z-up axes: (x, y, z) -> (x, -z, y)
  const W=stage.clientWidth, H=stage.clientHeight, cam=cameraFor(cubes, W, H, stageInsets());
  const B=v=>[v[0],-v[2],v[1]], j=v=>'('+B(v).map(f6).join(', ')+')', md=Math.max(W,H);
  const rw=W>=H?3200:Math.round(3200*W/H), rh=W>=H?Math.round(3200*H/W):3200;
  const hex=c=>{ const h=c.replace('#',''); return '('+[0,2,4].map(i=>(Math.pow(parseInt(h.slice(i,i+2),16)/255,2.2)).toFixed(4)).join(', ')+', 1)'; };
  const L=lightDir(S.yaw);
  const py=`# A Third Form -> Blender. In Blender: Scripting tab > Open this file > Run Script.
# Imports a_third_form.obj from the same folder and sets up a camera that matches the view you exported.
import bpy, os, math
from mathutils import Matrix, Vector
cands = [bpy.path.abspath(t.filepath) for t in bpy.data.texts if t.filepath.endswith("setup_a_third_form.py")]
try: cands.append(__file__)
except NameError: pass
path = ""
for c in cands:
    p = os.path.join(os.path.dirname(c), "a_third_form.obj")
    if os.path.exists(p): path = p; break
if not path:
    raise FileNotFoundError("Keep a_third_form.obj in the same folder as this script, then open the script from that folder.")
sc = bpy.context.scene
coll = bpy.data.collections.get("A Third Form") or bpy.data.collections.new("A Third Form")
if coll.name not in sc.collection.children: sc.collection.children.link(coll)
before = set(bpy.data.objects)
if hasattr(bpy.ops.wm, "obj_import"):
    bpy.ops.wm.obj_import(filepath=path, forward_axis="NEGATIVE_Z", up_axis="Y")
else:
    bpy.ops.import_scene.obj(filepath=path, axis_forward="-Z", axis_up="Y")
mat = bpy.data.materials.get("CornerLetters") or bpy.data.materials.new("CornerLetters")
mat.diffuse_color = ${hex(STYLES[S.style].hi)}
try:
    mat.use_nodes = True
    b = mat.node_tree.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = ${hex(STYLES[S.style].hi)}
    b.inputs["Roughness"].default_value = 0.45
except Exception: pass
for ob in set(bpy.data.objects) - before:
    for c in ob.users_collection: c.objects.unlink(ob)
    coll.objects.link(ob)
    if ob.type == "MESH":
        ob.data.materials.clear(); ob.data.materials.append(mat)
# camera: same eye, axes, lens and framing as the web view
cd = bpy.data.cameras.get("CL Camera") or bpy.data.cameras.new("CL Camera")
cam = bpy.data.objects.get("CL Camera") or bpy.data.objects.new("CL Camera", cd)
if cam.name not in sc.collection.objects: sc.collection.objects.link(cam)
r, u, f = Vector(${j(cam.r)}), Vector(${j(cam.u)}), Vector(${j(cam.f)})
m = Matrix((r, u, -f)).transposed().to_4x4()
m.translation = Vector(${j(cam.E)})
cam.matrix_world = m
cd.sensor_fit = "VERTICAL"; cd.sensor_height = 24.0
cd.lens = ${f6(cam.sc*24/H)}
cd.shift_x = ${f6((W/2-cam.ox)/md)}; cd.shift_y = ${f6((cam.oy-H/2)/md)}
cd.clip_start = 0.01; cd.clip_end = 1000
sc.camera = cam
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = ${rw}, ${rh}, 100
# key light from the same direction as the web view, plus background colour
sun = bpy.data.objects.get("CL Sun") or bpy.data.objects.new("CL Sun", bpy.data.lights.new("CL Sun", "SUN"))
if sun.name not in sc.collection.objects: sc.collection.objects.link(sun)
sun.data.energy = 3.0
sun.rotation_mode = "QUATERNION"
sun.rotation_quaternion = (-Vector(${j(L)})).to_track_quat("-Z", "Y")
w = sc.world or bpy.data.worlds.new("World"); sc.world = w
try:
    w.use_nodes = True
    bg = w.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = ${hex(bgColor())}
    bg.inputs["Strength"].default_value = 1.0
except Exception: pass
print("A Third Form: imported", len(coll.objects), "blocks")
`;
  const mtl=`newmtl CornerLetters\nKd 0.95 0.95 0.93\nNs 30\n`;
  const zip=new ZipBuilder(), te=new TextEncoder();
  zip.add('a_third_form.obj', te.encode(obj.join('\n')+'\n'));
  zip.add('a_third_form.mtl', te.encode(mtl));
  zip.add('setup_a_third_form.py', te.encode(py));
  zip.add('README.txt', te.encode(`A Third Form for Blender\n\nQuick: File > Import > Wavefront (.obj) > a_third_form.obj (defaults are fine).\n\nWith matching camera, light and background: unzip, open Blender, Scripting tab > Open > setup_a_third_form.py > Run Script.\nIt imports the OBJ next to it as one object per block into a "A Third Form" collection and adds "CL Camera" framed like the web view.\n\n1 Blender unit = 1 block.\n`));
  return zip.blob();
}
function carvedName(){
  if (S.layout==='row') return ('carved-'+(C.row.a||'')+'-'+(C.row.b||'')).replace(/[^\w-]/g,'').slice(0,80)||'carved-row';
  const w=(a,b)=>(a||'')+(b||'');
  return ('carved-'+[w(C.corner.z,C.left.z),w(C.corner.y,C.left.y),w(C.corner.x,C.right.x)].join('-')).replace(/[^\w-]/g,'').slice(0,80)||'carved-corner';
}
$('dlBlend').addEventListener('click',()=>{
  const z=buildBlenderZip(); if(!z) return toast('Nothing to export yet.');
  save(carvedName()+'_blender.zip', z);
});
$('dlStl').addEventListener('click',()=>{
  if (carveTimer){ clearTimeout(carveTimer); carveTimer=0; }
  buildCarved();   // always from the current letters: the line drawing does not keep the mesh up to date
  const bytes=buildStl(); if(!bytes) return toast('Nothing to export yet.');
  const n=carvedName()+(reliefOn()?'_relief':''); save(n+'.zip', zipOne(n+'.stl', bytes));
});
$('blockMm').addEventListener('input',e=>{ S.blockMm=+e.target.value; $('mmVal').textContent=S.blockMm+' mm'; });

/* ---- carved letter inputs ---- */
function syncLayout(){
  const row=S.layout==='row';
  $('rowBox').hidden=!row; $('cgridBox').hidden=row; $('cgridHint').hidden=row; $('vdirRow').hidden=row;
  document.querySelectorAll('#layout button').forEach(b=>b.classList.toggle('on',b.dataset.v===S.layout));
  const v=S.rowDir==='v';
  document.querySelectorAll('#rowDir button').forEach(b=>b.classList.toggle('on',b.dataset.v===S.rowDir));
  $('rowALbl').textContent=v?'T':'L'; $('rowBLbl').textContent=v?'F':'R';
  $('rowA').setAttribute('aria-label', v?'Word read from the top':'Word read from the left face');
  $('rowB').setAttribute('aria-label', v?'Word read from the front':'Word read from the right face');
  const a=chars(C.row.a).length, b=chars(C.row.b).length;
  $('rowHint').textContent = a!==b && row
    ? `The words have ${a} and ${b} letters; the extra blocks keep one face plain. Same-length words collide in every block.`
    : v ? 'One block per letter in a straight row: the first word reads from the Top, the second from the Front (Left face). Turn between them with Turntable motion (Top → Left), a vertical tumble. Both words run along the same edge, so they share one spacing.'
        : 'One block per letter, set on a diagonal so both words read left to right: the first from the Left face, the second from the Right face. Turn between them with Turntable motion (Left → Right).';
}
document.querySelectorAll('#layout button').forEach(b=>b.addEventListener('click',()=>{
  if (S.layout===b.dataset.v) return;
  S.layout=b.dataset.v; S.rot={}; syncLayout(); syncRot(); refreshBlockList(); scheduleCarve();
}));
document.querySelectorAll('#rowDir button').forEach(b=>b.addEventListener('click',()=>{
  if (S.rowDir===b.dataset.v) return;
  S.rowDir=b.dataset.v; S.rot={}; S.spaceL={}; S.spaceR={}; S.spaceAt={};
  const v=S.rowDir==='v', ends=v?['top','left']:['left','right'];
  TT.from=ends[0]; TT.to=ends[1];
  document.querySelectorAll('#tFrom button').forEach(x=>x.classList.toggle('on',x.dataset.v===TT.from));
  document.querySelectorAll('#tTo button').forEach(x=>x.classList.toggle('on',x.dataset.v===TT.to));
  syncLayout(); syncRot(); refreshBlockList(); scheduleCarve();
  const face=document.querySelector('#hudwrap [data-p="'+(v?'faceT':'faceL')+'"]'); if (face) face.click();
}));
for (const [id,k] of [['rowA','a'],['rowB','b']]) $(id).addEventListener('input',e=>{
  e.target.value=chars(e.target.value).slice(0,14).join(''); C.row[k]=e.target.value; syncLayout(); scheduleCarve(); refreshBlockList();
});
for (const arm of ['corner','left','right','vert']) for (const ax of ['x','y','z']){
  const el=$(`c${ax}-${arm}`); if(!el) continue;
  el.addEventListener('focus',()=>{ if(arm==='corner') el.select(); });
  el.addEventListener('input',()=>{
    if (arm==='corner'){ const a=chars(el.value); el.value=a[a.length-1]||''; }
    else el.value=chars(el.value).slice(0,14).join('');
    C[arm][ax]=el.value; scheduleCarve(); refreshBlockList();
  });
}
$('gap').addEventListener('input',e=>{ S.gap=e.target.value/100; $('gapVal').textContent=e.target.value+'%'; if(S.mode==='carved'){ buildCarved(); draw(); } });
$('soften').addEventListener('input',e=>{ S.soften=+e.target.value; $('softVal').textContent=e.target.value; scheduleCarve(); });
$('detail').addEventListener('change',e=>{ S.detail=+e.target.value; scheduleCarve(); });
$('through').addEventListener('change',e=>{ S.through=e.target.checked; scheduleCarve(); });
$('relief').addEventListener('change',e=>{
  S.relief=e.target.checked; $('plateRow').hidden=!S.relief;
  if (S.relief){
    if (S.layout!=='row') document.querySelector('#layout button[data-v="row"]').click();
    if (S.rowDir==='v') document.querySelector('#rowDir button[data-v="h"]').click();
    // face the canvas, a little from above
    S.yaw=45; S.pitch=12; S.roll=0; clearPreset(); syncCam();
  }
  refreshBlockList(); scheduleCarve(); draw();
});
$('reliefPlate').addEventListener('change',e=>{ S.reliefPlate=e.target.checked; });
function syncSil(){ const b=$('silBtn'); b.classList.toggle('on',S.sil); b.setAttribute('aria-pressed',S.sil); }
$('silBtn').addEventListener('click',()=>{ S.sil=!S.sil; syncSil(); draw(); });


