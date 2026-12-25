/* ================================================================
   দোকানসাথী — ✏️ ছবি এডিটর (Photoshop-এর মতো)
   ফোন (স্পর্শ) আর কম্পিউটার (মাউস) — দুইটাতেই একই রকম চলে।
   ব্যবহার:  ED.open({img: ছবি, onDone: function(canvas){...}})
             ED.pick({onDone: ...})   → ফাইল বাছিয়ে এডিটর খোলে
   ================================================================ */
(function(){
  var W=window, D=document;
  var S={img:null, rot:0, fh:false, fv:false, crop:null,
         bright:100, contrast:100, sat:100, sharp:0, smooth:0, redeye:false,
         bg:'', tol:75};
  var CROP={on:false, ratio:0, rect:null, drag:null};
  var work=null, view=null, k=1, overlay=null, onDone=null, maxPx=1800, busy=false;

  function $(id){ return D.getElementById(id); }
  function bn(x){ return String(x).replace(/[0-9]/g,function(d){ return '০১২৩৪৫৬৭৮৯'[+d]; }); }
  function injectCss(){
    if($('edStyle')) return;
    var st=D.createElement('style'); st.id='edStyle';
    st.textContent=`
#edToast{position:fixed;left:50%;bottom:96px;transform:translateX(-50%);background:#0d2420;color:#fff;
 padding:10px 16px;border-radius:12px;font-size:13.5px;font-weight:600;z-index:420;opacity:0;transition:.2s;
 pointer-events:none;max-width:88vw;text-align:center;font-family:'Hind Siliguri','Noto Sans Bengali',sans-serif}
#edToast.on{opacity:1}
.edover{position:fixed;inset:0;z-index:400;display:none;background:#0b1a18}
.edover.on{display:flex;flex-direction:column}
.edbody{position:absolute;inset:0;display:flex;flex-direction:column;
 font-family:'Hind Siliguri','Noto Sans Bengali',system-ui,sans-serif;color:#e8f1ef}
.edtop{flex:0 0 auto;display:flex;align-items:center;gap:10px;padding:10px 14px;background:#0f2623;border-bottom:1px solid #1e3b36}
.edtop .ttl{font-weight:800;font-size:14.5px;flex:1}
.edx{background:#1e3b36;border:0;color:#cfe6e1;border-radius:10px;padding:8px 12px;font:inherit;font-weight:800;cursor:pointer}
.edmain{flex:1 1 auto;display:flex;min-height:0;overflow:hidden}
.edstage{flex:1;display:flex;align-items:center;justify-content:center;padding:8px;min-width:0;overflow:hidden}
#edCanvas{max-width:100%;max-height:100%;touch-action:none;background:#0d1f1c;border-radius:8px;display:block}
.edside{width:330px;flex:0 0 auto;min-height:0;background:#0f2623;border-left:1px solid #1e3b36;overflow:auto;padding:10px 12px 20px}
.edu{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.edu button{background:#17332f;border:0;color:#dff0ec;border-radius:10px;padding:9px 10px;font:inherit;
 font-weight:700;font-size:12.5px;cursor:pointer;flex:1 1 30%}
.edu button.on{background:linear-gradient(135deg,#0d9488,#2563eb);color:#fff}
.edu button.wide{flex:1 1 100%}
.edgrp{border:1px solid #1e3b36;border-radius:12px;padding:8px 10px;margin-top:10px;background:#122b27}
.edgrp summary{font-weight:800;font-size:13px;cursor:pointer;color:#cfe6e1}
.edgrp label{display:block;font-size:12px;font-weight:700;color:#8fb3ac;margin:9px 0 4px}
.edgrp input[type=range]{width:100%;accent-color:#2dd4bf}
.edgrp select{width:100%;padding:9px 10px;border-radius:9px;border:1px solid #24463f;background:#0f2623;color:#dff0ec;font:inherit}
.edfoot{flex:0 0 auto;display:flex;gap:8px;padding:10px 14px;background:#0f2623;border-top:1px solid #1e3b36}
.edfoot button{border:0;border-radius:12px;padding:13px 14px;font:inherit;font-weight:800;font-size:14px;cursor:pointer;flex:1}
.edfoot .ok{background:linear-gradient(135deg,#0d9488,#2563eb);color:#fff;flex:2}
.edfoot .gh{background:#17332f;color:#dff0ec}
.edfoot .dl{background:#e8971b;color:#fff}
.edhint{font-size:11.5px;color:#7fa39c;margin-top:6px;line-height:1.5}
@media(max-width:820px){
  .edmain{flex-direction:column}
  .edstage{flex:0 0 auto;height:44vh;min-height:200px;padding:6px}
  .edside{width:auto;border-left:0;border-top:1px solid #1e3b36;flex:1 1 auto;min-height:120px;max-height:none}
  #edCanvas{max-height:100%;max-width:100%}
  .edfoot{padding:8px 10px}
  .edfoot button{padding:12px 8px;font-size:13px}
}
@media(max-width:820px) and (max-height:700px){
  .edstage{height:36vh;min-height:150px}
}
`;
    D.head.appendChild(st);
  }
  function toast(m){
    var t=$('edToast');
    if(!t){ t=D.createElement('div'); t.id='edToast'; D.body.appendChild(t); }
    t.textContent=m; t.className='on';
    clearTimeout(t._t); t._t=setTimeout(function(){ t.className=''; },2200);
  }

  /* ---------- পিক্সেল কাজ ---------- */
  function skinGuard(r,g,b){
    if(Math.max(r,g,b)<70) return true;
    return (r>95 && g>40 && b>25 && (r-g)>10 && (r-b)>18 &&
            (Math.max(r,g,b)-Math.min(r,g,b))>10 && (r-b)<120);
  }
  function isSkin(r,g,b){
    return (r>95 && g>40 && b>25 && (r-g)>10 && (r-b)>18 && (r-b)<120);
  }
  function lum(r,g,b){ return r*0.299+g*0.587+b*0.114; }
  function blur3(d,w,h,rad){
    var tmp=new Uint8ClampedArray(d.length), out=new Uint8ClampedArray(d.length);
    var x,y,off,xa,xb,cnt,s0,s1,s2;
    for(y=0;y<h;y++){
      var base=y*w*4; s0=s1=s2=0; cnt=0;
      for(x=0;x<=Math.min(w-1,rad);x++){ off=base+x*4; s0+=d[off]; s1+=d[off+1]; s2+=d[off+2]; cnt++; }
      for(x=0;x<w;x++){
        off=base+x*4; tmp[off]=s0/cnt; tmp[off+1]=s1/cnt; tmp[off+2]=s2/cnt; tmp[off+3]=255;
        xa=x-rad; xb=x+rad+1;
        if(xa>=0){ off=base+xa*4; s0-=d[off]; s1-=d[off+1]; s2-=d[off+2]; cnt--; }
        if(xb<w){ off=base+xb*4; s0+=d[off]; s1+=d[off+1]; s2+=d[off+2]; cnt++; }
      }
    }
    for(x=0;x<w;x++){
      s0=s1=s2=0; cnt=0;
      for(y=0;y<=Math.min(h-1,rad);y++){ off=(y*w+x)*4; s0+=tmp[off]; s1+=tmp[off+1]; s2+=tmp[off+2]; cnt++; }
      for(y=0;y<h;y++){
        off=(y*w+x)*4; out[off]=s0/cnt; out[off+1]=s1/cnt; out[off+2]=s2/cnt; out[off+3]=255;
        var ya=y-rad, yb=y+rad+1;
        if(ya>=0){ off=(ya*w+x)*4; s0-=tmp[off]; s1-=tmp[off+1]; s2-=tmp[off+2]; cnt--; }
        if(yb<h){ off=(yb*w+x)*4; s0+=tmp[off]; s1+=tmp[off+1]; s2+=tmp[off+2]; cnt++; }
      }
    }
    return out;
  }
  function blur1(a,w,h,rad){
    var t=new Float32Array(a.length), o=new Float32Array(a.length), x,y,s,cnt;
    for(y=0;y<h;y++){
      var base=y*w; s=0; cnt=0;
      for(x=0;x<=Math.min(w-1,rad);x++){ s+=a[base+x]; cnt++; }
      for(x=0;x<w;x++){
        t[base+x]=s/cnt;
        var xa=x-rad, xb=x+rad+1;
        if(xa>=0){ s-=a[base+xa]; cnt--; }
        if(xb<w){ s+=a[base+xb]; cnt++; }
      }
    }
    for(x=0;x<w;x++){
      s=0; cnt=0;
      for(y=0;y<=Math.min(h-1,rad);y++){ s+=t[y*w+x]; cnt++; }
      for(y=0;y<h;y++){
        o[y*w+x]=s/cnt;
        var ya=y-rad, yb=y+rad+1;
        if(ya>=0){ s-=t[ya*w+x]; cnt--; }
        if(yb<h){ s+=t[yb*w+x]; cnt++; }
      }
    }
    return o;
  }
  /* কিনারার রঙ ধরে ব্যাকগ্রাউন্ড মোছা */
  function maskBg(d,w,h,rgb,tol){
    var n=w*h,i,k,K=6,sx=[],sy=[],sz=[],cnt=[],samples=[],x,y;
    var step=Math.max(1, Math.floor((2*w+2*h)/360));
    for(x=0;x<w;x+=step){ samples.push(x); samples.push((h-1)*w+x); }
    for(y=0;y<h;y+=step){ samples.push(y*w); samples.push(y*w+w-1); }
    if(samples.length<K+2) samples.push(0);
    for(k=0;k<K;k++){
      var si=samples[Math.floor(k*samples.length/K)];
      sx.push(d[si*4]); sy.push(d[si*4+1]); sz.push(d[si*4+2]); cnt.push(0);
    }
    for(var it=0;it<9;it++){
      var nx=[],ny=[],nz=[],nc=[];
      for(k=0;k<K;k++){ nx.push(0); ny.push(0); nz.push(0); nc.push(0); }
      for(var j=0;j<samples.length;j++){
        var si2=samples[j], pr=d[si2*4], pg=d[si2*4+1], pb=d[si2*4+2], best=0, bd=1e18;
        for(k=0;k<K;k++){
          var dr=pr-sx[k], dg=pg-sy[k], db=pb-sz[k], dd=dr*dr+dg*dg+db*db;
          if(dd<bd){ bd=dd; best=k; }
        }
        nx[best]+=pr; ny[best]+=pg; nz[best]+=pb; nc[best]++;
      }
      for(k=0;k<K;k++){ if(nc[k]){ sx[k]=nx[k]/nc[k]; sy[k]=ny[k]/nc[k]; sz[k]=nz[k]/nc[k]; } }
    }
    var t2=tol*tol*3, cand=new Uint8Array(n), mark=new Uint8Array(n);
    for(i=0;i<n;i++){
      var ci=i*4, r=d[ci], g=d[ci+1], b=d[ci+2];
      if(skinGuard(r,g,b)) continue;
      for(k=0;k<K;k++){
        var r3=r-sx[k], g3=g-sy[k], b3=b-sz[k];
        if(r3*r3+g3*g3+b3*b3<=t2){ cand[i]=1; break; }
      }
    }
    var st=new Int32Array(n), sp=0;
    function seed(i2){ if(cand[i2] && !mark[i2]){ mark[i2]=1; st[sp++]=i2; } }
    for(x=0;x<w;x++){ seed(x); seed((h-1)*w+x); }
    for(y=0;y<h;y++){ seed(y*w); seed(y*w+w-1); }
    while(sp>0){
      i=st[--sp];
      var px=i%w, py=(i-px)/w;
      if(px>0 && cand[i-1] && !mark[i-1]){ mark[i-1]=1; st[sp++]=i-1; }
      if(px<w-1 && cand[i+1] && !mark[i+1]){ mark[i+1]=1; st[sp++]=i+1; }
      if(py>0 && cand[i-w] && !mark[i-w]){ mark[i-w]=1; st[sp++]=i-w; }
      if(py<h-1 && cand[i+w] && !mark[i+w]){ mark[i+w]=1; st[sp++]=i+w; }
    }
    for(var it2=0;it2<2;it2++){
      var add=[];
      for(i=0;i<n;i++){
        if(!mark[i]) continue;
        var px0=i%w, py0=(i-px0)/w;
        if(px0>0 && !mark[i-1] && !skinGuard(d[(i-1)*4],d[(i-1)*4+1],d[(i-1)*4+2])) add.push(i-1);
        if(px0<w-1 && !mark[i+1] && !skinGuard(d[(i+1)*4],d[(i+1)*4+1],d[(i+1)*4+2])) add.push(i+1);
        if(py0>0 && !mark[i-w] && !skinGuard(d[(i-w)*4],d[(i-w)*4+1],d[(i-w)*4+2])) add.push(i-w);
        if(py0<h-1 && !mark[i+w] && !skinGuard(d[(i+w)*4],d[(i+w)*4+1],d[(i+w)*4+2])) add.push(i+w);
      }
      for(var a2=0;a2<add.length;a2++) mark[add[a2]]=1;
    }
    var hit=0;
    for(i=0;i<n;i++) if(mark[i]) hit++;
    if(hit/n<=0.58){
      for(i=0;i<n;i++){
        if(mark[i]){ d[i*4]=rgb.r; d[i*4+1]=rgb.g; d[i*4+2]=rgb.b; d[i*4+3]=255; }
      }
    }
  }
  function sharpen(d,w,h,amt){
    var b=blur3(d,w,h,1), n=w*h, i, o;
    for(i=0;i<n;i++){
      o=i*4;
      d[o]  = d[o]  + (d[o]  - b[o])  *amt*1.8;
      d[o+1]= d[o+1]+ (d[o+1]- b[o+1])*amt*1.8;
      d[o+2]= d[o+2]+ (d[o+2]- b[o+2])*amt*1.8;
    }
  }
  function smoothSkin(d,w,h,amt){
    if(!amt) return;
    var rad=Math.max(2,Math.round(Math.min(w,h)/110));
    var b=blur3(d,w,h,rad), a0=Math.min(0.96, amt*0.98), i, o, r,g,bl, L1, L2, diff, kk, q;
    for(i=0;i<w*h;i++){
      o=i*4; r=d[o]; g=d[o+1]; bl=d[o+2];
      if(!isSkin(r,g,bl)) continue;
      L1=lum(r,g,bl); L2=lum(b[o],b[o+1],b[o+2]);
      diff=L1>L2? L1-L2 : L2-L1;
      q=diff/46; if(q>1.6) continue;
      kk=a0*Math.exp(-q*q);
      d[o]  = r  +(b[o]  -r )*kk;
      d[o+1]= g  +(b[o+1]-g )*kk;
      d[o+2]= bl +(b[o+2]-bl)*kk;
    }
  }
  function redEye(d,w,h){
    var n=w*h,i,o,rr=new Float32Array(n);
    for(i=0;i<n;i++) rr[i]=d[i*4];
    var rad=Math.max(6,Math.round(Math.min(w,h)/28));
    var lr=blur1(rr,w,h,rad);
    for(i=0;i<n;i++){
      o=i*4;
      var r=d[o], g=d[o+1], b=d[o+2];
      if(r<65 || r<g+52 || r<b+52) continue;
      if(r < lr[i]*1.55+22) continue;
      d[o]=Math.min(r, (g+b)/2*1.3+12);
    }
  }

  /* ---------- ছবি তৈরি ---------- */
  function baseCanvas(){
    var img=S.img;
    var w=img.naturalWidth||img.width, h=img.naturalHeight||img.height;
    var sc=Math.min(1, maxPx/Math.max(w,h));
    var cw=Math.round(w*sc), ch=Math.round(h*sc);
    var turned=(S.rot%180)!==0;
    var c=D.createElement('canvas');
    c.width = turned? ch : cw;
    c.height= turned? cw : ch;
    var x=c.getContext('2d');
    x.save();
    if(S.rot===90){ x.translate(c.width,0); x.rotate(Math.PI/2); }
    else if(S.rot===180){ x.translate(c.width,c.height); x.rotate(Math.PI); }
    else if(S.rot===270){ x.translate(0,c.height); x.rotate(-Math.PI/2); }
    if(S.fh){ x.translate(cw,0); x.scale(-1,1); }
    if(S.fv){ x.translate(0,ch); x.scale(1,-1); }
    x.drawImage(img,0,0,cw,ch);
    x.restore();
    return c;
  }
  function render(){
    if(!S.img) return null;
    var base=baseCanvas();
    var cx=base.getContext('2d');
    var im=cx.getImageData(0,0,base.width,base.height);
    var d=im.data, w=base.width, h=base.height, i, o, q;
    if(S.bg){
      var col=S.bg==='white'? {r:255,g:255,b:255}
             : S.bg==='blue'? {r:216,g:233,b:255}
             : S.bg==='grey'? {r:239,g:239,b:239}
             : {r:247,g:236,b:226};
      maskBg(d,w,h,col,+S.tol||75);
    }
    if(+S.bright!==100 || +S.contrast!==100 || +S.sat!==100){
      var br=(+S.bright)/100, ct=(+S.contrast)/100, sa=(+S.sat)/100;
      for(i=0;i<w*h;i++){
        o=i*4;
        var r=d[o]*br, g=d[o+1]*br, b=d[o+2]*br;
        r=(r-128)*ct+128; g=(g-128)*ct+128; b=(b-128)*ct+128;
        if(sa!==1){
          var lg=lum(r,g,b);
          r=lg+(r-lg)*sa; g=lg+(g-lg)*sa; b=lg+(b-lg)*sa;
        }
        d[o]= r<0?0:(r>255?255:r);
        d[o+1]= g<0?0:(g>255?255:g);
        d[o+2]= b<0?0:(b>255?255:b);
      }
    }
    if(+S.smooth>0) smoothSkin(d,w,h,(+S.smooth)/100);
    if(S.redeye) redEye(d,w,h);
    if(+S.sharp>0) sharpen(d,w,h,(+S.sharp)/100);
    cx.putImageData(im,0,0);
    /* ক্রপ */
    var out=base;
    if(S.crop){
      var cc=D.createElement('canvas');
      cc.width=Math.max(1,Math.round(S.crop.w));
      cc.height=Math.max(1,Math.round(S.crop.h));
      cc.getContext('2d').drawImage(base, Math.round(S.crop.x), Math.round(S.crop.y),
        Math.round(S.crop.w), Math.round(S.crop.h), 0,0, cc.width, cc.height);
      out=cc;
    }
    work=out;
    return out;
  }
  function repaint(){ try{ paint(); }catch(e){} }
  function paint(){
    var out=render();
    if(!out) return;
    var cv=$('edCanvas'); if(!cv) return;
    var par=cv.parentNode;
    var maxW=(par&&par.clientWidth? par.clientWidth : (W.innerWidth||360))-8;
    var maxH=(par&&par.clientHeight? par.clientHeight : (W.innerHeight? Math.round(W.innerHeight*0.44):360))-8;
    if(maxW<40||maxH<40){ maxW=Math.max(120,(W.innerWidth||360)-16); maxH=Math.round((W.innerHeight||600)*0.44); }
    var kk=Math.min(maxW/out.width, maxH/out.height, 1);
    k=kk;
    cv.width=Math.max(1,Math.round(out.width*kk));
    cv.height=Math.max(1,Math.round(out.height*kk));
    var x=cv.getContext('2d');
    x.fillStyle='#0d1f1c'; x.fillRect(0,0,cv.width,cv.height);
    x.drawImage(out,0,0,cv.width,cv.height);
    drawCrop();
    var info=$('edInfo');
    if(info) info.textContent='ছবি: '+bn(out.width)+'×'+bn(out.height)+' পিক্সেল'+
      (S.crop?' · ক্রপ করা':'');
  }
  /* ---------- ক্রপ ---------- */
  function drawCrop(){
    if(!CROP.on) return;
    var cv=$('edCanvas'), x=cv.getContext('2d');
    var r=CROP.rect; if(!r) return;
    var rx=r.x*k, ry=r.y*k, rw=r.w*k, rh=r.h*k;
    x.save();
    x.fillStyle='rgba(3,15,13,.55)';
    x.fillRect(0,0,cv.width,ry);
    x.fillRect(0,ry+rh,cv.width,cv.height-ry-rh);
    x.fillRect(0,ry,rx,rh);
    x.fillRect(rx+rw,ry,cv.width-rx-rw,rh);
    x.strokeStyle='#2dd4bf'; x.lineWidth=2; x.strokeRect(rx,ry,rw,rh);
    x.setLineDash([5,4]); x.strokeStyle='rgba(255,255,255,.65)'; x.lineWidth=1;
    for(var i=1;i<3;i++){
      x.beginPath(); x.moveTo(rx+rw*i/3, ry); x.lineTo(rx+rw*i/3, ry+rh); x.stroke();
      x.beginPath(); x.moveTo(rx, ry+rh*i/3); x.lineTo(rx+rw, ry+rh*i/3); x.stroke();
    }
    x.setLineDash([]);
    x.fillStyle='#2dd4bf';
    [[rx,ry],[rx+rw,ry],[rx+rw,ry+rh],[rx,ry+rh]].forEach(function(p){ x.fillRect(p[0]-7,p[1]-7,14,14); });
    x.restore();
  }
  function startCrop(ratio){
    CROP.on=true; CROP.ratio=ratio||0;
    var out=work||render();
    var w=out.width, h=out.height;
    var rw=w, rh=h;
    if(CROP.ratio){
      rw=Math.min(w, h*CROP.ratio); rh=rw/CROP.ratio;
      if(rh>h){ rh=h; rw=rh*CROP.ratio; }
    } else { rw=w*0.85; rh=h*0.85; }
    CROP.rect={x:(w-rw)/2, y:(h-rh)/2, w:rw, h:rh};
    paint();
    toast('ক্রপ বাক্স টেনে ঠিক করুন, তারপর "ক্রপ লাগাও"');
  }
  function edPt(e){
    var cv=$('edCanvas'), r=cv.getBoundingClientRect();
    return { x:(e.clientX-r.left)*(cv.width/r.width),
             y:(e.clientY-r.top)*(cv.height/r.height) };
  }
  function cropCorner(p){
    var r=CROP.rect, rx=r.x*k, ry=r.y*k, rw=r.w*k, rh=r.h*k, T=26;
    var c=[[rx,ry],[rx+rw,ry],[rx+rw,ry+rh],[rx,ry+rh]];
    for(var i=0;i<4;i++) if(Math.abs(p.x-c[i][0])<T && Math.abs(p.y-c[i][1])<T) return i;
    return -1;
  }
  function bindCanvas(){
    var cv=$('edCanvas'); if(!cv || cv.getAttribute('data-bind')==='1') return;
    cv.setAttribute('data-bind','1');
    cv.addEventListener('pointerdown', function(e){
      if(!CROP.on || !CROP.rect) return;
      var p=edPt(e), ci=cropCorner(p), r=CROP.rect;
      var rx=r.x*k, ry=r.y*k, rw=r.w*k, rh=r.h*k;
      if(ci>=0){
        var an=[{x:rx+rw,y:ry+rh},{x:rx,y:ry+rh},{x:rx,y:ry},{x:rx+rw,y:ry}][ci];
        CROP.drag={mode:'size', corner:ci, ax:an.x, ay:an.y};
      } else if(p.x>=rx && p.x<=rx+rw && p.y>=ry && p.y<=ry+rh){
        CROP.drag={mode:'move', ox:p.x-rx, oy:p.y-ry};
      } else return;
      if(cv.setPointerCapture) try{ cv.setPointerCapture(e.pointerId); }catch(err){}
      e.preventDefault();
    });
    cv.addEventListener('pointermove', function(e){
      if(!CROP.drag || !CROP.rect) return;
      var p=edPt(e), cv2=$('edCanvas'), raw=work||{width:1,height:1};
      if(CROP.drag.mode==='move'){
        var rw=CROP.rect.w*k, rh=CROP.rect.h*k;
        var nx=Math.max(0,Math.min(cv2.width-rw, p.x-CROP.drag.ox));
        var ny=Math.max(0,Math.min(cv2.height-rh, p.y-CROP.drag.oy));
        CROP.rect.x=nx/k; CROP.rect.y=ny/k;
      } else {
        var ax=CROP.drag.ax, ay=CROP.drag.ay;
        var w=Math.max(Math.abs(p.x-ax), CROP.ratio? Math.abs(p.y-ay)*CROP.ratio : Math.abs(p.x-ax));
        var maxW=(p.x>=ax)?(cv2.width-ax):ax;
        var maxH=(p.y>=ay)?(cv2.height-ay):ay;
        w=Math.min(w, maxW, CROP.ratio? maxH*CROP.ratio : w);
        w=Math.max(w, 40);
        var h=CROP.ratio? w/CROP.ratio : Math.min(maxH, Math.abs(p.y-ay));
        h=Math.max(h, 30);
        CROP.rect.x=((p.x>=ax)?ax:ax-w)/k;
        CROP.rect.y=((p.y>=ay)?ay:ay-h)/k;
        CROP.rect.w=w/k; CROP.rect.h=h/k;
      }
      paint();
      e.preventDefault();
    });
    ['pointerup','pointercancel','pointerleave'].forEach(function(ev){
      cv.addEventListener(ev, function(){ CROP.drag=null; });
    });
  }

  /* ---------- মাকআপ ---------- */
  function markup(){
    return ''+
    '<div class="edtop"><div class="ttl" id="edTitle">✏️ ছবি এডিট</div>'+
      '<button class="edx" id="edClose">✖ বন্ধ</button></div>'+
    '<div class="edmain">'+
      '<div class="edstage"><canvas id="edCanvas"></canvas></div>'+
      '<div class="edside">'+
        '<div class="edhint" id="edInfo">ছবি বাছুন…</div>'+
        '<div class="edu">'+
          '<button data-ed="rotl">↺ বাঁয়ে</button>'+
          '<button data-ed="rotr">↻ ডানে</button>'+
          '<button data-ed="fh">⇄ আয়না</button>'+
          '<button data-ed="fv">⇅ উল্টো</button>'+
          '<button data-ed="pick" class="wide">📷 নতুন ছবি বাছুন</button>'+
        '</div>'+
        '<details class="edgrp" open><summary>✂️ ক্রপ (কোথায় কাটবে)</summary>'+
          '<div class="edu">'+
            '<button data-crop="1">ফ্রি</button>'+
            '<button data-crop="0.7778">পাসপোর্ট ৩৫×৪৫</button>'+
            '<button data-crop="0.8182">৪৫×৫৫</button>'+
            '<button data-crop="1">স্কয়ার</button>'+
            '<button data-crop="0.8333">স্ট্যাম্প ২৫×৩০</button>'+
            '<button data-crop="0.6711">৪×৬ ইঞ্চি</button>'+
          '</div>'+
          '<div class="edu">'+
            '<button data-ed="cropok" class="wide">✅ ক্রপ লাগাও</button>'+
            '<button data-ed="cropclear" class="wide">✖ ক্রপ বাতিল</button>'+
          '</div>'+
          '<div class="edhint">নীল বাক্স টেনে সরান · কোণার হাতল টেনে ছোট-বড় করুন</div>'+
        '</details>'+
        '<details class="edgrp"><summary>☀️ আলো ও রং</summary>'+
          '<label>উজ্জ্বলতা</label><input type="range" data-edv="bright" min="50" max="170" value="100">'+
          '<label>কনট্রাস্ট</label><input type="range" data-edv="contrast" min="50" max="170" value="100">'+
          '<label>রঙের গাঢ়তা</label><input type="range" data-edv="sat" min="0" max="200" value="100">'+
          '<label>স্পষ্টতা (শার্প)</label><input type="range" data-edv="sharp" min="0" max="100" value="0">'+
        '</details>'+
        '<details class="edgrp"><summary>🖼️ ব্যাকগ্রাউন্ড</summary>'+
          '<select id="edBg">'+
            '<option value="">আসল ছবি (যেমন আছে)</option>'+
            '<option value="white">সাদা</option>'+
            '<option value="blue">হালকা নীল</option>'+
            '<option value="grey">হালকা ধূসর</option>'+
            '<option value="skin">হালকা ক্রিম</option>'+
          '</select>'+
          '<label>মোছার মাত্রা</label><input type="range" data-edv="tol" min="20" max="120" value="75">'+
        '</details>'+
        '<details class="edgrp"><summary>👤 ত্বক ও চোখ</summary>'+
          '<label>ত্বক মসৃণ</label><input type="range" data-edv="smooth" min="0" max="100" value="0">'+
          '<label style="display:flex;gap:8px;align-items:center;margin-top:10px">'+
            '<input type="checkbox" id="edRedEye" style="width:auto"> 👁️ লাল চোখ কমান</label>'+
        '</details>'+
        '<div class="edu"><button data-ed="reset" class="wide">↺ সব রিসেট</button></div>'+
      '</div>'+
    '</div>'+
    '<div class="edfoot">'+
      '<button class="gh" data-ed="reset">↺</button>'+
      '<button class="dl" data-ed="download">⬇️ JPG</button>'+
      '<button class="ok" data-ed="done">✓ এই ছবি ব্যবহার করুন</button>'+
    '</div>'+
    '<input type="file" id="edFile" accept="image/*" style="display:none" />';
  }
  function ensure(){
    injectCss();
    if(!overlay){
      overlay=D.createElement('div');
      overlay.className='edover';
      overlay.innerHTML=markup();
      D.body.appendChild(overlay);
      wire();
    }
    return overlay;
  }
  function wire(){
    overlay.querySelector('#edClose').addEventListener('click', close);
    Array.prototype.forEach.call(overlay.querySelectorAll('[data-ed]'), function(b){
      b.addEventListener('click', function(){ act(b.getAttribute('data-ed')); });
    });
    Array.prototype.forEach.call(overlay.querySelectorAll('[data-crop]'), function(b){
      b.addEventListener('click', function(){
        var r=parseFloat(b.getAttribute('data-crop'));
        startCrop(r===1?0:r);
      });
    });
    Array.prototype.forEach.call(overlay.querySelectorAll('[data-edv]'), function(el){
      var kk=el.getAttribute('data-edv');
      el.addEventListener('input', function(){
        S[kk]=+this.value;
        if(kk==='smooth'||kk==='sharp'||kk==='tol') paint();
        else paint();
      });
    });
    var bg=$('edBg');
    if(bg) bg.addEventListener('change', function(){ S.bg=this.value; paint(); });
    var re=$('edRedEye');
    if(re) re.addEventListener('change', function(){ S.redeye=this.checked; paint(); });
    var f=$('edFile');
    if(f) f.addEventListener('change', function(){
      var fl=this.files && this.files[0]; this.value='';
      if(!fl) return;
      var fr=new FileReader();
      fr.onload=function(){
        var im=new Image();
        im.onload=function(){ setImg(im); };
        im.src=fr.result;
      };
      fr.readAsDataURL(fl);
    });
    bindCanvas();
    W.addEventListener('resize', function(){ if(overlay && overlay.className.indexOf('on')>=0) paint(); });
  }
  function setImg(img){
    S.img=img; S.rot=0; S.fh=false; S.fv=false; S.crop=null;
    CROP.on=false; CROP.rect=null;
    paint();
  }
  function act(k){
    if(k==='close'){ close(); return; }
    if(k==='pick'){ $('edFile').click(); return; }
    if(k==='rotl'){ S.rot=(S.rot+270)%360; paint(); return; }
    if(k==='rotr'){ S.rot=(S.rot+90)%360; paint(); return; }
    if(k==='fh'){ S.fh=!S.fh; paint(); return; }
    if(k==='fv'){ S.fv=!S.fv; paint(); return; }
    if(k==='reset'){
      S.rot=0; S.fh=false; S.fv=false; S.crop=null;
      S.bright=100; S.contrast=100; S.sat=100; S.sharp=0; S.smooth=0;
      S.redeye=false; S.bg=''; S.tol=75;
      CROP.on=false; CROP.rect=null; syncInputs(); paint();
      toast('সব রিসেট হয়েছে'); return;
    }
    if(k==='cropok'){
      if(!CROP.rect){ toast('আগে ক্রপ বাক্স বেছে নিন'); return; }
      S.crop={x:CROP.rect.x, y:CROP.rect.y, w:CROP.rect.w, h:CROP.rect.h};
      CROP.on=false; CROP.rect=null; paint();
      toast('ক্রপ লাগানো হয়েছে ✓'); return;
    }
    if(k==='cropclear'){ S.crop=null; CROP.on=false; CROP.rect=null; paint(); return; }
    if(k==='download'){
      var out=render(); if(!out) return;
      var a=D.createElement('a');
      a.href=out.toDataURL('image/jpeg',0.95);
      a.download='ছবি-এডিট.jpg';
      D.body.appendChild(a); a.click(); a.remove();
      toast('JPG নামছে ✓'); return;
    }
    if(k==='done'){
      var res=render();
      if(!res){ toast('আগে ছবি বাছুন'); return; }
      if(onDone) onDone(res);
      close();
      return;
    }
  }
  function syncInputs(){
    Array.prototype.forEach.call(D.querySelectorAll('[data-edv]'), function(el){
      el.value=S[el.getAttribute('data-edv')];
    });
    if($('edBg')) $('edBg').value=S.bg;
    if($('edRedEye')) $('edRedEye').checked=!!S.redeye;
  }
  function open(opts){
    ensure();
    opts=opts||{};
    onDone=opts.onDone||null;
    maxPx=opts.maxPx || (W.innerWidth<820? 1600: 2200);
    $('edTitle').textContent=opts.title||'✏️ ছবি এডিট';
    overlay.className='edover on';
    if(!W.__edResize){
      W.__edResize=1;
      W.addEventListener('resize', function(){ if(overlay&&overlay.className.indexOf('on')>=0) repaint(); });
      W.addEventListener('orientationchange', function(){ setTimeout(repaint,250); });
    }
    if(opts.img){ setImg(opts.img); setTimeout(repaint,60); }
    else {
      if(work){ paint(); }
      else { $('edFile').click(); }
    }
  }
  function close(){ if(overlay) overlay.className='edover'; }
  function pick(opts){
    opts=opts||{};
    ensure();
    open(opts);
    $('edFile').click();
  }
  W.ED={open:open, pick:pick, close:close,
        current:function(){ return work; },
        hasImage:function(){ return !!S.img; }};
})();
