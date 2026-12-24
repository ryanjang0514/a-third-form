// A Third Form, part 2 of 3. The parts share one scope: load them in order after glyphs.js.
/* ================= carved blocks as a contour line drawing =================
   Each carved block is the intersection of three straight extrusions (one per face direction;
   a blank direction is the plain cube). Its edges are therefore exact:
     - wall/wall seams where two extrusions meet (clipped to the third), and
     - lines along an extrusion at glyph corners (creases) or where a curved wall turns away (silhouettes),
       clipped to the other two.
   Visibility is decided by casting a ray from the camera to each sample against every block, exactly. */
function axisFrame3(ax, arm){
  if (ax==='z') return {n:[0,0,1], u:FRAME_Z.u, r:FRAME_Z.r};
  if (ax==='x') return {n:[1,0,0], u:FRAME_X.u, r:FRAME_X.r};
  const t=frameTop(arm); return {n:[0,1,0], u:t.u, r:t.r};
}
const lerp3=(A,B,t)=>[A[0]+(B[0]-A[0])*t, A[1]+(B[1]-A[1])*t, A[2]+(B[2]-A[2])*t];
function ringArea(rg){ let a=0; for(let i=0;i<rg.length;i++){ const p=rg[i], q=rg[(i+1)%rg.length]; a+=p[0]*q[1]-q[0]*p[1]; } return a/2; }
function pipRing(rg,x,y){ let c=false; for(let i=0,j=rg.length-1;i<rg.length;j=i++){ const a=rg[i], b=rg[j]; if((a[1]>y)!==(b[1]>y) && x < a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1])) c=!c; } return c; }
function pipE(E,x,y){ let c=false; for(let i=0;i<E.length;i+=4){ const ay=E[i+1], by=E[i+3]; if((ay>y)!==(by>y)){ const ax=E[i], bx=E[i+2]; if (x < ax+(y-ay)*(bx-ax)/(by-ay)) c=!c; } } return c; }
const cleanCache=new Map();
function cleanOutline(ch){
  const key=[font.id,ch,S.size,S.stretch].join('|');
  if (cleanCache.has(key)) return cleanCache.get(key);
  const rings=glyphRings(ch), segs=[];
  for (const rg of rings) for (let i=0;i<rg.length;i++){ const a=rg[i], b=rg[(i+1)%rg.length]; if (a[0]!==b[0]||a[1]!==b[1]) segs.push([a,b]); }
  const wn=(x,y)=>{ let w=0; for (const [a,b] of segs){ const c=(b[0]-a[0])*(y-a[1])-(x-a[0])*(b[1]-a[1]);
    if (a[1]<=y){ if (b[1]>y && c>0) w++; } else if (b[1]<=y && c<0) w--; } return w; };
  const pieces=[], seen=new Set();
  segs.forEach(([a,b],i)=>{
    const dx=b[0]-a[0], dy=b[1]-a[1], L=Math.hypot(dx,dy), ts=[0,1];
    segs.forEach(([c,d],j)=>{ if (i===j) return;
      const ex=d[0]-c[0], ey=d[1]-c[1], den=dx*ey-dy*ex; if (Math.abs(den)<1e-14) return;
      const wx=c[0]-a[0], wy=c[1]-a[1], t=(wx*ey-wy*ex)/den, u=(wx*dy-wy*dx)/den;
      if (t>1e-9 && t<1-1e-9 && u>=-1e-9 && u<=1+1e-9) ts.push(t); });
    ts.sort((x,y)=>x-y);
    const nx=-dy/L, ny=dx/L, eps=2e-4;
    for (let k=0;k<ts.length-1;k++){
      const t0=ts[k], t1=ts[k+1]; if (t1-t0<1e-7) continue;
      const mx=a[0]+dx*(t0+t1)/2, my=a[1]+dy*(t0+t1)/2;
      const left=wn(mx+nx*eps,my+ny*eps)!==0, right=wn(mx-nx*eps,my-ny*eps)!==0;
      if (left===right) continue;                       // inside an overlap, or a doubled-back edge
      const P=[a[0]+dx*t0,a[1]+dy*t0], Q=[a[0]+dx*t1,a[1]+dy*t1];
      const pc=left ? [P,Q] : [Q,P], dk=Math.round(pc[0][0]*1e5)+','+Math.round(pc[0][1]*1e5)+'>'+Math.round(pc[1][0]*1e5)+','+Math.round(pc[1][1]*1e5);
      if (!seen.has(dk)){ seen.add(dk); pieces.push(pc); }   // solid kept on the left
    }
  });
  // chain pieces into loops so every vertex knows its neighbours
  const kf=p=>Math.round(p[0]*1e5)+','+Math.round(p[1]*1e5), byStart=new Map(), used=new Uint8Array(pieces.length);
  pieces.forEach((pc,i)=>{ const k=kf(pc[0]); let a=byStart.get(k); if(!a) byStart.set(k,a=[]); a.push(i); });
  const loops=[];
  for (let i=0;i<pieces.length;i++){
    if (used[i]) continue; used[i]=1; const loop=[pieces[i][0]]; let cur=pieces[i];
    for (let guard=0; guard<pieces.length; guard++){
      loop.push(cur[1]);
      const cand=(byStart.get(kf(cur[1]))||[]).find(j=>!used[j]);
      if (cand===undefined) break;
      used[cand]=1; cur=pieces[cand];
    }
    const closed = kf(loop[0])===kf(loop[loop.length-1]);
    if (closed) loop.pop();
    loops.push({pts:loop, closed});
  }
  const res={pieces, loops};
  cleanCache.set(key,res);
  return res;
}
const BMR=1024, bmCache=new Map();
function outlineBitmap(key, loops, k){
  const kk=key+'|'+k;
  if (bmCache.has(kk)) return bmCache.get(kk);
  const c=document.createElement('canvas'); c.width=c.height=BMR; const g=c.getContext('2d',{willReadFrequently:true});
  g.beginPath();
  for (const rg of loops){ rg.forEach((p,i)=>{ const x=(p[0]/k+.5)*BMR, y=(.5-p[1]/k)*BMR; i?g.lineTo(x,y):g.moveTo(x,y); }); g.closePath(); }
  g.fillStyle='#000'; g.fill('nonzero');
  const d=g.getImageData(0,0,BMR,BMR).data, bm=new Uint8Array(BMR*BMR);
  for (let i=0;i<bm.length;i++) bm[i]=d[i*4+3]>127?1:0;
  // eroded copy for occlusion: a sight line that only skims a surface must not count as blocked
  const ER=2, tmp=new Uint8Array(BMR*BMR), er=new Uint8Array(BMR*BMR);
  for (let y=0;y<BMR;y++){ let run=0; for (let x=0;x<BMR;x++){ run = bm[y*BMR+x] ? run+1 : 0; tmp[y*BMR+x]=run; } }
  for (let y=0;y<BMR;y++) for (let x=ER;x<BMR-ER;x++){ if (tmp[y*BMR+x+ER] < 2*ER+1) continue; tmp[y*BMR+x]|=0; er[y*BMR+x]=1; }
  const er2=new Uint8Array(BMR*BMR);
  for (let x=0;x<BMR;x++){ let run=0; for (let y=0;y<BMR;y++){ run = er[y*BMR+x] ? run+1 : 0; if (y>=2*ER && run>=2*ER+1) er2[(y-ER)*BMR+x]=1; } }
  const res={bm, er:er2};
  bmCache.set(kk,res); if (bmCache.size>48) bmCache.delete(bmCache.keys().next().value);
  return res;
}
function blockPrisms(q){
  const k=1-S.gap, C=add(q.p,[.5,.5,.5]), prisms=[];
  for (const ax of ['z','x','y']){
    const f=axisFrame3(ax,q.arm), ch=q.L[ax];
    let cl=(ch && ch.trim()) ? cleanOutline(ch) : null;
    // relief: the top direction (blank in a row) is the half square dx + dz >= 0; in the top frame of a row block x = dx, y = -dz
    const half=ax==='y' && q.arm==='row' && reliefOn() && !(ch && ch.trim());
    if (half){ const tr=[[0,0],[1,0],[1,1]]; cl={pieces:tr.map((p,i)=>[p,tr[(i+1)%3]]), loops:[{pts:tr, closed:true}]}; }
    else if (!cl || !cl.pieces.length){ const sq=[[0,0],[1,0],[1,1],[0,1]]; cl={pieces:sq.map((p,i)=>[p,sq[(i+1)%4]]), loops:[{pts:sq, closed:true}]}; }
    const M=p=>[(p[0]-.5)*k,(p[1]-.5)*k];
    const loops=cl.loops.map(L=>({pts:L.pts.map(M), closed:L.closed}));
    const ed=[]; for (const [a,b] of cl.pieces){ const A=M(a), B=M(b); ed.push(A[0],A[1],B[0],B[1]); }
    let raw=(ch && ch.trim()) ? glyphRings(ch) : [];
    if (half) raw=[[[0,0],[1,0],[1,1]]];
    else if (!raw.length || !cl.pieces.length) raw=[[[0,0],[1,0],[1,1],[0,1]]];
    const rawM=raw.map(rg=>rg.map(M)), od=[];
    for (const rg of rawM) for (let i=0;i<rg.length;i++){ const a=rg[i], b=rg[(i+1)%rg.length]; od.push(a[0],a[1],b[0],b[1]); }
    const BB=outlineBitmap([font.id, half?'#half':ch&&ch.trim()?ch:'#square', S.size, S.stretch].join('|'), rawM, k);
    prisms.push({ax, C, n:f.n, r:f.r, u:f.u, loops, E:new Float64Array(ed), O:new Float64Array(od), bm:BB.bm, er:BB.er, k});
  }
  return {C, k, prisms, lo:sub(C,[k/2,k/2,k/2]), hi:add(C,[k/2,k/2,k/2])};
}
function windE(O,x,y){ let w=0; for (let i=0;i<O.length;i+=4){ const ax=O[i], ay=O[i+1], bx=O[i+2], by=O[i+3], c=(bx-ax)*(y-ay)-(x-ax)*(by-ay);
  if (ay<=y){ if (by>y && c>0) w++; } else if (by<=y && c<0) w--; } return w; }
function segInsideW(pr, A, B){
  const dA=sub(A,pr.C), dB=sub(B,pr.C), O=pr.O;
  const ax=dot(dA,pr.r), ay=dot(dA,pr.u), dx=dot(dB,pr.r)-ax, dy=dot(dB,pr.u)-ay;
  if (dx*dx+dy*dy < 1e-18) return windE(O,ax,ay)!==0 ? [[0,1]] : [];
  const xs=[];
  for (let i=0;i<O.length;i+=4){
    const px=O[i], py=O[i+1], qx=O[i+2]-px, qy=O[i+3]-py, den=dx*qy-dy*qx;
    if (den>-1e-15 && den<1e-15) continue;
    const wx=px-ax, wy=py-ay, t=(wx*qy-wy*qx)/den, u=(wx*dy-wy*dx)/den;
    if (t>0 && t<1 && u>=0 && u<1) xs.push([t, den>0?-1:1]);
  }
  xs.sort((a,b)=>a[0]-b[0]);
  let w=windE(O,ax,ay), start=w!==0?0:null; const out=[];
  for (const [t,dw] of xs){ const was=w!==0; w+=dw; const now=w!==0;
    if (!was && now) start=t; else if (was && !now && start!==null){ out.push([start,t]); start=null; } }
  if (w!==0 && start!==null) out.push([start,1]);
  return out;
}
function segInside(pr, A, B){
  const dA=sub(A,pr.C), dB=sub(B,pr.C), E=pr.E;
  const ax=dot(dA,pr.r), ay=dot(dA,pr.u), dx=dot(dB,pr.r)-ax, dy=dot(dB,pr.u)-ay;
  if (dx*dx+dy*dy < 1e-18) return pipE(E,ax,ay) ? [[0,1]] : [];
  const ts=[];
  for (let i=0;i<E.length;i+=4){
    const px=E[i], py=E[i+1], qx=E[i+2]-px, qy=E[i+3]-py, den=dx*qy-dy*qx;
    if (den>-1e-15 && den<1e-15) continue;
    const wx=px-ax, wy=py-ay, t=(wx*qy-wy*qx)/den, u=(wx*dy-wy*dx)/den;
    if (t>0 && t<1 && u>=0 && u<1) ts.push(t);
  }
  ts.sort((a,b)=>a-b);
  let inside=pipE(E,ax,ay), start=inside?0:null; const out=[];
  for (const t of ts){ inside=!inside; if (inside) start=t; else if (start!==null){ out.push([start,t]); start=null; } }
  if (inside && start!==null) out.push([start,1]);
  return out;
}
function andIv(A,B){ const o=[]; let i=0,j=0; while(i<A.length&&j<B.length){ const a=Math.max(A[i][0],B[j][0]), b=Math.min(A[i][1],B[j][1]); if(b>a) o.push([a,b]); if(A[i][1]<B[j][1]) i++; else j++; } return o; }
function insideBlock(bp, X){
  for (const pr of bp.prisms){
    const d=sub(X,pr.C), x=Math.floor((dot(d,pr.r)/pr.k+.5)*BMR), y=Math.floor((.5-dot(d,pr.u)/pr.k)*BMR);
    if (x<0||y<0||x>=BMR||y>=BMR||!pr.bm[y*BMR+x]) return false;
  }
  return true;
}
function insideBlockCore(bp, X){
  for (const pr of bp.prisms){
    const d=sub(X,pr.C), x=Math.floor((dot(d,pr.r)/pr.k+.5)*BMR), y=Math.floor((.5-dot(d,pr.u)/pr.k)*BMR);
    if (x<0||y<0||x>=BMR||y>=BMR||!pr.er[y*BMR+x]) return false;
  }
  return true;
}
const RN=32, RING=[...Array(RN)].map((_,i)=>[Math.cos(i*2*Math.PI/RN), Math.sin(i*2*Math.PI/RN)]);
// candidate face normals every 4°, for the tolerant flat test below
const FLATN=[...Array(90)].map((_,j)=>{ const a=j*4*Math.PI/180; return RING.map(([c,s])=>c*Math.cos(a)+s*Math.sin(a)); });
const FLAT_TOL=Math.sin(4*Math.PI/180);
// A letter's corner line that only grazes another letter's surface lying parallel to one of its own two faces (one
// letter's flat top touching the crown of the other's curve) is a contact, not an edge. Returns the distance to the
// nearest such parallel wall within reach, or Infinity. Flush walls (distance ~0 all along) are real corners.
function contactDist(bp, own, X, n1, n2){
  let best=Infinity;
  for (const pr of bp.prisms){
    if (pr===own) continue;
    const d=sub(X,pr.C), x=dot(d,pr.r), y=dot(d,pr.u), O=pr.O;
    for (let i=0;i<O.length;i+=4){
      const ax=O[i], ay=O[i+1], ex=O[i+2]-ax, ey=O[i+3]-ay, l2=ex*ex+ey*ey; if (l2<1e-14) continue;
      const t=Math.max(0,Math.min(1,((x-ax)*ex+(y-ay)*ey)/l2)), dx=ax+ex*t-x, dy=ay+ey*t-y, dd=dx*dx+dy*dy;
      if (dd > 0.006*0.006 || dd >= best*best) continue;
      const l=Math.sqrt(l2), nw=add(mul(pr.r, ey/l), mul(pr.u, -ex/l));
      if (Math.abs(dot(nw,n1))>0.985 || Math.abs(dot(nw,n2))>0.985) best=Math.sqrt(dd);
    }
  }
  return best;
}
const CONTACT_FLUSH=0.0015;
function realEdgeParts(bp, A, B, smooth, shallowSeam, corner){
  const D=sub(B,A), L=Math.hypot(...D); if (L<1e-6) return [];
  const dir=mul(D,1/L); let p1=cross(dir,[0,1,0]); if (Math.hypot(...p1)<.2) p1=cross(dir,[1,0,0]); p1=norm(p1); const p2=cross(dir,p1);
  const eps=0.007*bp.k/0.92;
  const offs=RING.map(([c,s])=>add(mul(p1,c*eps), mul(p2,s*eps)));
  const ok=t=>{
    const X=lerp3(A,B,t), ins=offs.map(o=>insideBlock(bp, add(X,o)));
    let n=0; for (const v of ins) if (v) n++;
    if (n===0 || n===RN) return false;                 // nothing solid nearby, or buried inside the solid
    if (corner){ const cd=contactDist(bp, corner.own, X, corner.n1, corner.n2); if (cd>CONTACT_FLUSH && cd<Infinity) return false; }
    // lies flat across one face: solid on one half of the ring, empty on the other. Such a line runs across a flat face
    // (e.g. a seam or extrusion line passing over another letter's wall) and is not a real edge. Samples nearly in that
    // face's plane can fall either way on the bitmap, so they are not judged. A shallow seam (its two walls meet at under
    // ~25°) is a real ridge fading out and samples as nearly flat by nature, so it only gets the exact test.
    if (!smooth && shallowSeam && n===RN/2){ let flat=true; for (let i=0;i<RN/2;i++) if (ins[i]===ins[i+RN/2]){ flat=false; break; } if (flat) return false; }
    if (!smooth && !shallowSeam && Math.abs(n-RN/2)<=1){
      for (const cs of FLATN){ let flat=true; for (let i=0;i<RN;i++){ if ((cs[i]>FLAT_TOL && !ins[i]) || (cs[i]<-FLAT_TOL && ins[i])){ flat=false; break; } } if (flat) return false; }
    }
    return true;
  };
  const n=Math.max(2, Math.ceil(L/0.02)), out=[]; let prevT=0, prev=ok(0.5/n), start=prev?0:null;
  for (let i=1;i<n;i++){
    const t=(i+.5)/n, v=ok(t);
    if (v!==prev){ let lo=prevT+.5/n, hi=t; for (let j=0;j<5;j++){ const m=(lo+hi)/2; if (ok(m)===prev) lo=m; else hi=m; } const tc=(lo+hi)/2;
      if (prev){ out.push([start,tc]); start=null; } else start=tc; }
    prevT=t-.5/n; prev=v;
  }
  if (prev && start!==null) out.push([start,1]);
  if (!corner) return out;
  // a short piece that is flush against a parallel wall all the way is just the crown of a curve touching a flat face
  return out.filter(([a,b])=>{ if ((b-a)*L >= 0.1) return true;
    for (let k=0;k<5;k++){ const X=lerp3(A,B,a+(b-a)*(k+.5)/5); if (!(contactDist(bp, corner.own, X, corner.n1, corner.n2)<=CONTACT_FLUSH)) return true; }
    return false; });
}
function blockLines(bp){
  const segs=[], P=bp.prisms, h=bp.k/2+1e-4;
  const push=(A,B,iv,extra)=>{ for (const [t0,t1] of iv) if (t1-t0>1e-6){
      const a=lerp3(A,B,t0), b=lerp3(A,B,t1);
      for (const [u0,u1] of realEdgeParts(bp, a, b, extra.crease===false, extra.kind==='seam' && extra.shallow, extra.own ? extra : null)) if (u1-u0>1e-4) segs.push({A:lerp3(a,b,u0), B:lerp3(a,b,u1), ...extra});
    } };
  // 1) lines along each extrusion at glyph vertices
  P.forEach((pa,ai)=>{
    const others=P.filter((_,i)=>i!==ai);
    for (const lp of pa.loops){
      const rg=lp.pts, m=rg.length;
      const N=(e)=>{ const l=Math.hypot(e[0],e[1])||1; return add(mul(pa.r, e[1]/l), mul(pa.u, -e[0]/l)); };
      for (let i=0;i<m;i++){
        if (!lp.closed && (i===0 || i===m-1)) { /* open chain end: treat as a corner */ }
        const v=rg[i], pv=rg[(i-1+m)%m], nv=rg[(i+1)%m];
        const e1=[v[0]-pv[0],v[1]-pv[1]], e2=[nv[0]-v[0],nv[1]-v[1]];
        const l1=Math.hypot(...e1), l2=Math.hypot(...e2); if (l1<1e-9||l2<1e-9) continue;
        // corner test on the outline's direction a little way off on each side, not on the two neighbouring segments:
        // where a curve's points crowd together (around a bezier joint or a cut) those tiny segments point anywhere,
        // and a smooth curve would read as a sharp corner and get a stray line along the extrusion
        const far=(d)=>{ for (let s=1;s<m;s++){ const j=i+d*s; if (!lp.closed && (j<0||j>=m)) break; const q=rg[(j+m)%m]; if (Math.hypot(q[0]-v[0],q[1]-v[1])>=0.012) return q; } return d<0?pv:nv; };
        const fp=far(-1), fn=far(1), f1=[v[0]-fp[0],v[1]-fp[1]], f2=[fn[0]-v[0],fn[1]-v[1]], g1=Math.hypot(...f1)||1, g2=Math.hypot(...f2)||1;
        const crease=(!lp.closed && (i===0||i===m-1)) || (f1[0]*f2[0]+f1[1]*f2[1])/(g1*g2) < 0.91; // > ~24° turn
        const base=add(pa.C, add(mul(pa.r,v[0]), mul(pa.u,v[1])));
        const A=add(base,mul(pa.n,-h)), B=add(base,mul(pa.n,h));
        push(A,B,[[0,1]], crease ? {crease:true, own:pa, n1:N(e1), n2:N(e2)} : {crease:false, N1:N(e1), N2:N(e2)});
      }
    }
  });
  // 2) seams where the walls of two extrusions meet, clipped to the third
  for (const [ai,bi,ci] of [[0,1,2],[0,2,1],[1,2,0]]){
    const pa=P[ai], pb=P[bi], pc=P[ci], c=cross(pa.n,pb.n);
    const fac=(pr)=>{ const F=[]; const E=pr.E; for(let i=0;i<E.length;i+=4){
        const P0=add(pr.C, add(mul(pr.r,E[i]), mul(pr.u,E[i+1]))), e=add(mul(pr.r,E[i+2]-E[i]), mul(pr.u,E[i+3]-E[i+1]));
        const pc0=dot(P0,c), ec=dot(e,c); F.push({P0,e,pc0,ec,c0:Math.min(pc0,pc0+ec),c1:Math.max(pc0,pc0+ec)}); } return F; };
    const FA=fac(pa), FB=fac(pb);
    for (const A of FA) for (const B of FB){
      if (A.c1 < B.c0-1e-9 || B.c1 < A.c0-1e-9) continue;
      const ea=A.ec, eb=B.ec, K=B.pc0-A.pc0;
      if (Math.abs(ea)<1e-12 && Math.abs(eb)<1e-12) continue;
      let pairs;
      if (Math.abs(ea)>=Math.abs(eb)){
        // s = (K + eb*s')/ea, s' in [0,1], s in [0,1]
        let lo=0, hi=1;
        if (Math.abs(eb)>1e-12){ const x0=(-K)/eb, x1=(ea-K)/eb; lo=Math.max(lo,Math.min(x0,x1)); hi=Math.min(hi,Math.max(x0,x1)); }
        else { const s=K/ea; if (s<0||s>1) continue; }
        if (hi-lo<1e-9) continue;
        pairs=[lo,hi].map(sp=>[(K+eb*sp)/ea, sp]);
      } else {
        // s' = (ea*s - K)/eb, s in [0,1], s' in [0,1]
        let lo=0, hi=1;
        if (Math.abs(ea)>1e-12){ const x0=K/ea, x1=(eb+K)/ea; lo=Math.max(lo,Math.min(x0,x1)); hi=Math.min(hi,Math.max(x0,x1)); }
        else { const sp=-K/eb; if (sp<0||sp>1) continue; }
        if (hi-lo<1e-9) continue;
        pairs=[lo,hi].map(s=>[s,(ea*s-K)/eb]);
      }
      // walls that lie in the same plane (e.g. both letters' tops at cap height) or blend into each other tangentially
      // (a flat bar running into a round bowl) meet in no visible edge: drawing their seam leaves a stray line across a smooth face
      const wa=norm(cross(A.e, pa.n)), wb=norm(cross(B.e, pb.n));
      if (Math.abs(dot(wa,wb)) > 0.985) continue;
      const pts=pairs.map(([s,sp])=>{ const onB=add(B.P0, mul(B.e,sp)); const w=dot(sub(onB,A.P0), pa.n); return add(add(A.P0, mul(A.e,s)), mul(pa.n,w)); });
      push(pts[0], pts[1], [[0,1]], {crease:true, kind:'seam', shallow:Math.abs(dot(wa,wb))>0.9});
    }
  }
  return segs;
}
function occluded(Xw, Ew, blocks){
  const L=Math.hypot(...sub(Xw,Ew)), tmax=1-0.004/L;
  for (const bp of blocks){
    // work in the block's own (unrotated) frame
    const Et=bp.T?sub(Ew,bp.T):Ew, Xt=bp.T?sub(Xw,bp.T):Xw;
    const E=bp.R?add(bp.C, mtv(bp.R, sub(Et,bp.C))):Et, X=bp.R?add(bp.C, mtv(bp.R, sub(Xt,bp.C))):Xt;
    const D=sub(X,E);
    let t0=0, t1=tmax;
    for (let i=0;i<3;i++){
      const d=D[i];
      if (Math.abs(d)<1e-12){ if (E[i]<bp.lo[i]||E[i]>bp.hi[i]){ t0=1; t1=0; } }
      else { let a=(bp.lo[i]-E[i])/d, b=(bp.hi[i]-E[i])/d; if (a>b){ const s=a; a=b; b=s; } if (a>t0) t0=a; if (b<t1) t1=b; }
      if (t0>=t1) break;
    }
    if (t0>=t1) continue;
    // step along the sight line through the letters' solid core (shrunk by a hair), so lines that sit on a
    // surface the camera looks straight along are not mistaken for hidden ones
    const tEnd=Math.min(t1, 1-0.008/L), dt=MARCH/L;
    for (let t=t0+dt*.5; t<tEnd; t+=dt) if (insideBlockCore(bp, add(E,mul(D,t)))) return true;
  }
  return false;
}
let MARCH=0.004;
function visibleParts3(A,B,E,blocks,P2,step,bis){
  const a2=P2(A), b2=P2(B), n=Math.max(1, Math.ceil(Math.hypot(b2[0]-a2[0], b2[1]-a2[1])/step));
  const vis=t=>!occluded(lerp3(A,B,t),E,blocks);
  const out=[]; let pt=0, pv=vis(0), start=pv?0:null;
  for (let i=1;i<=n;i++){
    const t=i/n, v=vis(t);
    if (v!==pv){
      let lo=pt, hi=t; for (let j=0;j<bis;j++){ const m=(lo+hi)/2; if (vis(m)===pv) lo=m; else hi=m; }
      const tc=(lo+hi)/2;
      if (pv){ out.push([start,tc]); start=null; } else start=tc;
    }
    pt=t; pv=v;
  }
  if (pv && start!==null) out.push([start,1]);
  return out;
}
function chainSegs(segs){
  const key=p=>Math.round(p[0]*8)+','+Math.round(p[1]*8), map=new Map(), used=new Uint8Array(segs.length);
  segs.forEach((s,i)=>{ for (const e of [0,1]){ const k=key(s[e]); let a=map.get(k); if(!a) map.set(k,a=[]); a.push(i); } });
  const take=pt=>{ const a=map.get(key(pt)); if(!a) return -1; for (const i of a) if(!used[i]) return i; return -1; };
  const paths=[];
  for (let i=0;i<segs.length;i++){
    if (used[i]) continue; used[i]=1; const pl=[segs[i][0],segs[i][1]];
    for (let dir=0; dir<2; dir++) for(;;){
      const end=dir?pl[0]:pl[pl.length-1], j=take(end); if (j<0) break; used[j]=1;
      const s=segs[j], other=key(s[0])===key(end)?s[1]:s[0];
      if (dir) pl.unshift(other); else pl.push(other);
    }
    paths.push(pl);
  }
  return paths;
}
let lineCache={key:null};
function carvedLineGeometry(){
  const cubes=carvedCubes();
  const key=JSON.stringify([font.id, S.size, S.stretch, S.gap, reliefOn(), cubes.map(q=>[q.p,q.arm,q.L])]);
  if (lineCache.key!==key){
    const blocks=cubes.map(blockPrisms);
    lineCache={key, cubes, blocks, blockSegs:blocks.map(blockLines)};
  }
  return lineCache;
}
function computeCarvedLines(W,H,ins,fast){
  const g=carvedLineGeometry(), cam=cameraFor(g.cubes,W,H,ins), E=cam.E;
  const step=fast?16:2.5, bis=fast?2:7, out=[];
  MARCH = fast ? 0.02 : 0.004;
  g.blocks.forEach((bp,i)=>{ bp.R=rotOf(g.cubes[i].key); bp.T=offOf(g.cubes[i].key); });
  const relief=reliefOn(), rect=relief ? canvasRect(g.cubes) : null;
  // seen from behind, the canvas hides the relief
  const behind=relief && dot(sub(E,CANVAS_O),CANVAS_N) < 0;
  if (relief) for (let i=0;i<4;i++){ const A=rect[i], B=rect[(i+1)%4];
    for (const [a,b] of (behind ? [[0,1]] : visibleParts3(A,B,E,g.blocks,cam.P2,step,bis))) out.push([cam.P2(lerp3(A,B,a)), cam.P2(lerp3(A,B,b))]); }
  if (!behind) g.blocks.forEach((bp,bi)=>{
    const R=bp.R, T=bp.T, Eo=T?sub(E,T):E;
    const toW0=v=>R?add(bp.C, mv(R, sub(v,bp.C))):v, toW=T?v=>add(toW0(v),T):toW0, El=R?add(bp.C, mtv(R, sub(Eo,bp.C))):Eo;
    for (const sg of g.blockSegs[bi]){
      if (!sg.crease){ const toE=sub(El, lerp3(sg.A,sg.B,.5)); if ((dot(sg.N1,toE)>0)===(dot(sg.N2,toE)>0)) continue; }
      const A=toW(sg.A), B=toW(sg.B);
      for (const [a,b] of visibleParts3(A,B,E,g.blocks,cam.P2,step,bis))
        out.push([cam.P2(lerp3(A,B,a)), cam.P2(lerp3(A,B,b))]);
    }
  });
  // drop specks: isolated fragments a few pixels long are leftovers of hidden lines, not real edges
  const plen=pl=>{ let L=0; for (let i=1;i<pl.length;i++) L+=Math.hypot(pl[i][0]-pl[i-1][0], pl[i][1]-pl[i-1][1]); return L; };
  const paths=chainSegs(out).filter(pl=>plen(pl)>=6);
  return {items:[{k:'lines', paths, color:inkColor(), w:S.letterW}], bg:bgColor(), fovDeg:cam.fov*180/Math.PI, count:g.cubes.length, cam, cubes:g.cubes, size:1-S.gap};
}
let lineIdle=0, lastLineT=0;
function renderCarvedLines(){
  const W=stage.clientWidth, H=stage.clientHeight, dpr=Math.min(3, devicePixelRatio||1);
  if (cv.width!==Math.round(W*dpr) || cv.height!==Math.round(H*dpr)){ cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr); }
  const now=performance.now(), fast=false; lastLineT=now;   // full quality on every frame: the coarse pass dropped and misplaced lines while dragging or playing motion
  clearTimeout(lineIdle); if (fast) lineIdle=setTimeout(()=>{ lastLineT=0; render(); }, 220);
  const sc=computeCarvedLines(W,H,stageInsets(),fast);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  paint(ctx, sc, W, H, S.transparent);
  lastPick={cam:sc.cam, cubes:sc.cubes, size:sc.size}; drawSelection(ctx);
  paintStageChrome();
  readCam(sc.fovDeg, sc.count);
}
function sceneForExport(W,H){ return (S.mode==='carved' && S.draw==='line') ? computeCarvedLines(W,H,null,false) : computeScene(W,H); }
function syncExport(){
  const carved=S.mode==='carved', lines=S.draw==='line';
  $('dlSvg').hidden = carved && !lines; $('dlStl').hidden=!carved; $('dlBlend').hidden=!carved; $('stlSize').hidden=!carved;
  $('silBtn').hidden = !carved || lines;
  $('dlHint').textContent = carved
    ? (lines ? 'SVG holds the carved contours as clean vector strokes, hidden lines removed. PNG exports at 3200 px. STL is the whole carved corner as one mesh, Z-up in millimetres, inside a .zip.'
             : 'STL is the whole carved corner as one mesh, Z-up in millimetres, delivered inside a .zip. PNG renders the current view at 3200 px.')
    : 'SVG keeps every letter as a vector outline, already drawn in perspective, ready for Illustrator or Figma. PNG exports at 3200 px.';
}

/* ---- mode switch ---- */
function setMode(m){
  if (m==='carved' && !ensureThree() && S.draw!=='line'){ toast('3D view couldn’t start here (WebGL or the 3D library is unavailable). Line drawing still works.'); return; }
  S.mode=m;
  document.querySelectorAll('#mode button').forEach(b=>b.classList.toggle('on',b.dataset.v===m));
  refreshBlockList();
  const carved=m==='carved';
  $('flatLetters').hidden=carved; $('carvedLetters').hidden=!carved; $('carveSec').hidden=!carved;
  $('letterRow').querySelector('#letterMode').hidden=carved;
  document.querySelectorAll('.flatOnly').forEach(e=>e.hidden=carved);
  syncExport();
  S.size=TYPE[m].size; S.stretch=TYPE[m].stretch;
  $('size').value=Math.round(S.size*100); $('sizeVal').textContent=Math.round(S.size*100)+'%'; $('stretch').checked=S.stretch;
  if (T3) T3.renderer.domElement.hidden=!carved || S.draw==='line';
  cv.hidden=carved && S.draw!=='line';
  if (carved && window.THREE){ buildCarved(); }
  draw();
}
document.querySelectorAll('#mode button').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.v)));


/* ================= light + background ================= */
function lightDir(yawDeg, azOff=0, elOverride=null){
  const a=rad(yawDeg+S.lightAz+azOff), e=rad(elOverride==null?S.lightEl:elOverride);
  return norm([Math.cos(e)*Math.sin(a), Math.sin(e), Math.cos(e)*Math.cos(a)]);
}
function bgColor(){ return S.bg || STYLES[S.style].bg; }
function lum(h){ const [r,g,b]=hex(h).map(v=>{v/=255; return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);}); return .2126*r+.7152*g+.0722*b; }
function paintStageChrome(){
  const bg=bgColor(); stage.style.background=bg;
  stage.classList.toggle('checker', !!S.transparent);
  stage.style.setProperty('--stage-fg', lum(bg)<.2 ? '#B9BBC0' : '#55575C');
}
function syncBg(){
  const c=bgColor().toUpperCase();
  $('bgColor').value=c; $('bgHex').textContent=c; $('bgReset').hidden=!S.bg;
  document.querySelectorAll('#bgRow .bgchip').forEach(b=>b.classList.toggle('on', b.dataset.c===c));
}
document.querySelectorAll('#bgRow .bgchip').forEach(b=>b.addEventListener('click',()=>{ S.bg=b.dataset.c; syncBg(); draw(); }));
$('bgColor').addEventListener('input',e=>{ S.bg=e.target.value.toUpperCase(); syncBg(); draw(); });
$('bgReset').addEventListener('click',()=>{ S.bg=null; syncBg(); draw(); });

const dial=$('dial'), dg=dial.getContext('2d');
const cssv=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
function drawDial(){
  const W=dial.width, R=W/2-10, c=W/2; dg.clearRect(0,0,W,W);
  dg.fillStyle=cssv('--field'); dg.strokeStyle=cssv('--line'); dg.lineWidth=2;
  dg.beginPath(); dg.arc(c,c,R,0,7); dg.fill(); dg.stroke();
  dg.setLineDash([4,6]); for (const k of [1/3,2/3]){ dg.beginPath(); dg.arc(c,c,R*k,0,7); dg.stroke(); } dg.setLineDash([]);
  // the piece, seen from above, and the viewer's side
  dg.fillStyle=cssv('--muted'); dg.fillRect(c-9,c-9,18,18);
  dg.font='500 18px '+cssv('--f-mono'); dg.textAlign='center'; dg.fillText('YOU', c, W-1);
  const a=rad(S.lightAz), r=R*(1-S.lightEl/90), x=c+Math.sin(a)*r, y=c+Math.cos(a)*r;
  dg.strokeStyle=cssv('--accent'); dg.lineWidth=2; dg.beginPath(); dg.moveTo(c,c); dg.lineTo(x,y); dg.stroke();
  dg.fillStyle=cssv('--accent'); dg.beginPath(); dg.arc(x,y,11,0,7); dg.fill();
  dg.fillStyle=cssv('--accent-ink'); dg.beginPath(); dg.arc(x,y,4,0,7); dg.fill();
}
function syncLight(){
  $('lightAz').value=Math.round(S.lightAz); $('lightEl').value=Math.round(S.lightEl); $('contrast').value=Math.round(S.contrast*100);
  const az=Math.round(S.lightAz);
  $('lightVal').textContent=`${az<0?'−'+(-az):az}° · ${Math.round(S.lightEl)}° high · ${Math.round(S.contrast*100)}%`;
  drawDial();
}
function dialSet(e){
  const b=dial.getBoundingClientRect(), dx=e.clientX-b.left-b.width/2, dy=e.clientY-b.top-b.height/2, R=b.width/2*(1-20/dial.width);
  S.lightAz=Math.atan2(dx,dy)*180/Math.PI; S.lightEl=Math.max(5,Math.min(90,90*(1-Math.min(1,Math.hypot(dx,dy)/R))));
  syncLight(); draw();
}
let dialDrag=false;
dial.addEventListener('pointerdown',e=>{ dialDrag=true; dial.setPointerCapture(e.pointerId); dialSet(e); });
dial.addEventListener('pointermove',e=>{ if(dialDrag) dialSet(e); });
dial.addEventListener('pointerup',()=>{ dialDrag=false; }); dial.addEventListener('pointercancel',()=>{ dialDrag=false; });
dial.addEventListener('keydown',e=>{
  const k={ArrowLeft:[-5,0],ArrowRight:[5,0],ArrowUp:[0,5],ArrowDown:[0,-5]}[e.key]; if(!k) return; e.preventDefault();
  S.lightAz=((S.lightAz+k[0]+540)%360)-180; S.lightEl=Math.max(5,Math.min(90,S.lightEl+k[1])); syncLight(); draw();
});
$('lightAz').addEventListener('input',e=>{ S.lightAz=+e.target.value; syncLight(); draw(); });
$('lightEl').addEventListener('input',e=>{ S.lightEl=+e.target.value; syncLight(); draw(); });
$('contrast').addEventListener('input',e=>{ S.contrast=e.target.value/100; syncLight(); draw(); });
const mqDark=matchMedia('(prefers-color-scheme: dark)'); mqDark.addEventListener&&mqDark.addEventListener('change',drawDial);
new MutationObserver(drawDial).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});

/* ================= letter + edge colour, line drawing ================= */
function inkColor(){ const st=STYLES[S.style]; return S.ink || (S.draw==='line' ? st.edge : st.ink); }
function edgeColorNow(){ return S.edgeColor || STYLES[S.style].edge; }
function syncColors(){
  const ic=inkColor().toUpperCase(), ec=edgeColorNow().toUpperCase();
  $('inkColor').value=ic; $('inkHex').textContent=ic; $('inkReset').hidden=!S.ink;
  $('edgeColor').value=ec; $('edgeHex').textContent=ec; $('edgeReset').hidden=!S.edgeColor;
  document.querySelectorAll('#inkRow .bgchip').forEach(b=>b.classList.toggle('on', !!S.ink && b.dataset.c===ic));
  document.querySelectorAll('#edgeRow .bgchip').forEach(b=>b.classList.toggle('on', !!S.edgeColor && b.dataset.c===ec));
}
document.querySelectorAll('#inkRow .bgchip').forEach(b=>b.addEventListener('click',()=>{ S.ink=b.dataset.c; syncColors(); draw(); }));
$('inkColor').addEventListener('input',e=>{ S.ink=e.target.value.toUpperCase(); syncColors(); draw(); });
$('inkReset').addEventListener('click',()=>{ S.ink=null; syncColors(); draw(); });
document.querySelectorAll('#edgeRow .bgchip').forEach(b=>b.addEventListener('click',()=>{ S.edgeColor=b.dataset.c; syncColors(); draw(); }));
$('edgeColor').addEventListener('input',e=>{ S.edgeColor=e.target.value.toUpperCase(); syncColors(); draw(); });
$('edgeReset').addEventListener('click',()=>{ S.edgeColor=null; syncColors(); draw(); });
$('letterW').addEventListener('input',e=>{ S.letterW=e.target.value/10; $('letterWVal').textContent=S.letterW.toFixed(1)+' px'; draw(); });
document.querySelectorAll('#drawMode button').forEach(b=>b.addEventListener('click',()=>{
  S.draw=b.dataset.v; document.querySelectorAll('#drawMode button').forEach(x=>x.classList.toggle('on',x===b));
  $('drawHint').hidden = S.draw!=='line'; syncExport();
  if (S.draw==='line' && !S.edges){ S.edges=true; $('edges').checked=true; }
  if (S.draw!=='line' && S.mode==='carved' && window.THREE){ buildCarved(); }
  syncColors(); draw();
}));

/* ================= colour by face ================= */
function syncFaceTint(){ $('faceTint').checked=S.faceTint; $('faceTintBox').hidden=!S.faceTint; $('faceFlat').checked=S.faceFlat; }
function faceTintChanged(){ if (S.mode==='carved' && S.draw!=='line' && window.THREE) buildCarved(); draw(); }
$('faceTint').addEventListener('change',e=>{
  S.faceTint=e.target.checked; syncFaceTint();
  if (S.faceTint && S.draw==='line'){ const sb=document.querySelector('#drawMode button[data-v="solid"]'); if (sb) sb.click(); }
  if (S.faceTint && S.mode!=='carved') toast('Colour by face works on carved blocks.');
  faceTintChanged();
});
$('faceFlat').addEventListener('change',e=>{ S.faceFlat=e.target.checked; draw(); });
[['fcZ','z'],['fcX','x'],['fcY','y']].forEach(([id,a])=>$(id).addEventListener('input',e=>{ S.faceCol[a]=e.target.value.toUpperCase(); if (S.faceTint){ clearTimeout(faceTintChanged.h); faceTintChanged.h=setTimeout(faceTintChanged,60); } }));

/* ================= rotate a block ================= */
let lastPick=null;
function blockLabel(q){
  const n=q.key==='corner'?'Corner':q.arm==='row'?'Letter '+(+q.key.split(':')[1]+1)+' · '+(S.rowDir==='v'?(q.L.y||'_')+'/'+(q.L.z||'_'):(q.L.z||'_')+'/'+(q.L.x||'_')):(q.arm==='left'?'Left':q.arm==='right'?'Right':(S.vdir<0?'Down':'Up'))+' '+(+q.key.split(':')[1]+1);
  const letters = q.L ? ['z','y','x'].map(a=>q.L[a]).filter(c=>c&&c.trim()).join(' / ') : (q.ch||'').trim();
  return letters ? n+' · '+letters : n+' · blank';
}
function currentCubes(){ return S.mode==='carved' ? carvedCubes() : buildCubes().cubes; }
function refreshBlockList(){
  const sel=$('blockSel'), cubes=currentCubes(), keys=new Set(cubes.map(q=>q.key));
  if (S.sel && !keys.has(S.sel)) S.sel=null;
  sel.innerHTML='';
  const o0=document.createElement('option'); o0.value=''; o0.textContent='Click a block on the canvas…'; sel.append(o0);
  for (const q of cubes){ const o=document.createElement('option'); o.value=q.key; const r=S.rot[q.key];
    o.textContent=blockLabel(q)+(r&&(r[0]||r[1]||r[2])?'  ↻':''); sel.append(o); }
  sel.value=S.sel||'';
  syncRot();
}
function syncRot(){
  const r=(S.sel && S.rot[S.sel]) || [0,0,0], on=!!S.sel;
  ['rx','ry','rz'].forEach((id,i)=>{ $(id).disabled=!on; $(id).value=Math.round(r[i]); $(id+'Val').textContent=Math.round(r[i])+'°'; });
  document.querySelectorAll('#rotSec [data-turn]').forEach(b=>b.disabled=!on);
  $('rotReset').disabled=!on;
  const first = !S.sel || S.sel==='corner' || S.sel==='row:0';
  const v=Math.round(100*(S.spaceAt[S.sel]||0)); $('spAt').disabled=first; $('spAt').value=first?0:v; $('spAtVal').textContent=(first?0:v)+'%';
  const row=S.layout==='row'; $('spAtBox').hidden=row; $('spLRBox').hidden=!row;
  $('spRBox').hidden=S.rowDir==='v'; $('spLLbl').textContent=S.rowDir==='v'?'Space before this letter':'Space before · left word';
  for (const [id,map] of [['spL',S.spaceL],['spR',S.spaceR]]){ const w=first?0:Math.round(100*(map[S.sel]||0)); $(id).disabled=first; $(id).value=w; $(id+'Val').textContent=w+'%'; }
  $('rotResetAll').hidden=!Object.values(S.rot).some(r=>r[0]||r[1]||r[2]);
}
function rotChanged(){
  if (S.mode==='carved' && S.draw!=='line' && window.THREE) buildCarved();
  syncRot(); draw();
  const o=$('blockSel').selectedOptions[0];
  if (o && S.sel){ const q=currentCubes().find(c=>c.key===S.sel); if (q){ const r=S.rot[S.sel]; o.textContent=blockLabel(q)+(r&&(r[0]||r[1]||r[2])?'  ↻':''); } }
}
function selectBlock(key){ S.sel=key||null; $('blockSel').value=S.sel||''; syncRot(); draw(); }
$('blockSel').addEventListener('change',e=>selectBlock(e.target.value));
['rx','ry','rz'].forEach((id,i)=>$(id).addEventListener('input',e=>{ if(!S.sel) return; const r=(S.rot[S.sel]||[0,0,0]).slice(); r[i]=+e.target.value; S.rot[S.sel]=r; rotChanged(); }));
document.querySelectorAll('#rotSec [data-turn]').forEach(b=>b.addEventListener('click',()=>{ if(!S.sel) return; const i=+b.dataset.turn, r=(S.rot[S.sel]||[0,0,0]).slice(); r[i]=((r[i]+90+540)%360)-180; S.rot[S.sel]=r; rotChanged(); }));
$('rotReset').addEventListener('click',()=>{ if(!S.sel) return; delete S.rot[S.sel]; rotChanged(); refreshBlockList(); });
$('rotResetAll').addEventListener('click',()=>{ S.rot={}; rotChanged(); refreshBlockList(); });
function spaceChanged(){ if (S.mode==='carved' && S.draw!=='line' && window.THREE) buildCarved(); draw(); }
$('spAt').addEventListener('input',e=>{ if(!S.sel) return; const v=+e.target.value; if (v) S.spaceAt[S.sel]=v/100; else delete S.spaceAt[S.sel]; $('spAtVal').textContent=v+'%'; spaceChanged(); });
for (const [id,k] of [['spL','spaceL'],['spR','spaceR']]) $(id).addEventListener('input',e=>{ if(!S.sel) return; const v=+e.target.value; if (v) S[k][S.sel]=v/100; else delete S[k][S.sel]; $(id+'Val').textContent=v+'%'; spaceChanged(); });
// even spacing: measure each letter's ink and set the space so every pair of letters has the same visible gap as two H's
function inkSpan(ch){
  const rings=(ch && ch.trim()) ? glyphRings(ch) : [];
  if (!rings.length) return null;
  let a=1e9,b=-1e9; for (const r of rings) for (const p of r){ a=Math.min(a,p[0]); b=Math.max(b,p[0]); }
  const k=1-S.gap; return [.5+(a-.5)*k, .5+(b-.5)*k];
}
function autoSpaceRow(){
  const h=inkSpan('H')||[.1,.9], target=1-(h[1]-h[0]);
  S.spaceL={}; S.spaceR={}; S.spaceAt={};
  const ex=word=>{ const L=chars(word||''), o={}; for (let i=1;i<L.length;i++){ const p=inkSpan(L[i-1]), q=inkSpan(L[i]); if (p&&q) o['row:'+i]=target-(1+q[0]-p[1]); } return o; };
  const A=ex(C.row.a), B=ex(C.row.b);
  if (S.rowDir==='v'){
    // one shared spacing: split the difference between the two words
    for (const k of new Set([...Object.keys(A),...Object.keys(B)])){ const v=(k in A && k in B)?(A[k]+B[k])/2:(k in A?A[k]:B[k]); if (Math.abs(v)>.005) S.spaceL[k]=v; }
  } else {
    for (const [o,map] of [[A,S.spaceL],[B,S.spaceR]]) for (const k in o) if (Math.abs(o[k])>.005) map[k]=o[k];
  }
  syncRot(); spaceChanged(); toast('Spaced both words evenly');
}
$('rowAuto').addEventListener('click',autoSpaceRow);
$('rowReset').addEventListener('click',()=>{ S.spaceL={}; S.spaceR={}; S.spaceAt={}; syncRot(); spaceChanged(); });
$('space').addEventListener('input',e=>{ S.space=e.target.value/100; $('spaceVal').textContent=e.target.value+'%'; spaceChanged(); });
function cubeCorners(q, size){
  const R=rotOf(q.key), c=add(q.p,[.5,.5,.5]), h=size/2, pts=[];
  for (let i=0;i<8;i++){ const o=[((i&1)?h:-h),(((i>>1)&1)?h:-h),(((i>>2)&1)?h:-h)]; pts.push(add(c, R?mv(R,o):o)); }
  return pts;
}
function drawSelection(c){
  if (!S.sel || !lastPick) return;
  const q=lastPick.cubes.find(x=>x.key===S.sel); if (!q) return;
  const P=cubeCorners(q, lastPick.size*1.06).map(lastPick.cam.P2);
  const E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
  c.save(); c.setLineDash([5,4]); c.lineWidth=1.25; c.strokeStyle='#2340F0'; c.beginPath();
  for (const [a,b] of E){ c.moveTo(P[a][0],P[a][1]); c.lineTo(P[b][0],P[b][1]); } c.stroke(); c.restore();
}
function pickBlock(x,y){
  if (!lastPick) return;
  let best=null, bd=1e9;
  for (const q of lastPick.cubes){
    const P=cubeCorners(q, lastPick.size).map(lastPick.cam.P2);
    const xs=P.map(p=>p[0]), ys=P.map(p=>p[1]);
    if (x<Math.min(...xs)||x>Math.max(...xs)||y<Math.min(...ys)||y>Math.max(...ys)) continue;
    const cc=lastPick.cam.P2(add(q.p,[.5,.5,.5])), d=Math.hypot(cc[0]-x, cc[1]-y);
    if (d<bd){ bd=d; best=q; }
  }
  selectBlock(best ? (best.key===S.sel ? null : best.key) : null);
  if (best && S.sel) toast('Selected '+blockLabel(best));
}


