/* ================================================================
   দোকানসাথী — 🖼️ পেজ সাজান (কাস্টম লেআউট) · শেয়ার করা ইঞ্জিন
   ফোন (স্পর্শ) আর কম্পিউটার (মাউস) — দুই জায়গাতেই চলে।
   ব্যবহার:  LYTOOL.mount(hostEl)  →  LYTOOL.preview()
             LYTOOL.open()         →  পুরো পর্দার নিজের জানালা খোলে
   ================================================================ */
(function(){
  var W=window, D=document;
  var S=96/25.4;                       /* প্রিভিউতে ১ মিমি = কত পিক্সেল */
  var LY={pages:[{w:210,h:297,items:[]}], pi:0, sel:-1, q:[]};
  var CR={img:null, x:0, y:0, w:0, h:0, k:1, size:{w:35,h:45}, drag:null};
  var mounted=false, overlay=null, hosted=false, closer=null, toastFn=null, printFn=null;
  var saveTimer=null, DKEY='dokan_layout_v1';


  /* ---------- নিজের স্টাইল (দুই জায়গাতেই একই) ---------- */
  function injectCss(){
    if(D.getElementById('lyStyle')) return;
    var st=D.createElement('style'); st.id='lyStyle';
    st.textContent=`
#lyToast{position:fixed;left:50%;bottom:86px;transform:translateX(-50%) translateY(16px);
 background:#0d2420;color:#fff;padding:10px 16px;border-radius:12px;font-size:13.5px;font-weight:600;
 opacity:0;transition:.25s;z-index:300;pointer-events:none;max-width:88vw;text-align:center;
 font-family:'Hind Siliguri','Noto Sans Bengali',sans-serif}
#lyToast.on{opacity:1;transform:translateX(-50%) translateY(0)}
.lyover{position:fixed;inset:0;z-index:150;display:none}
.lyover.on{display:block}
.lyopen-bg{position:absolute;inset:0;background:rgba(9,32,29,.5)}
.lyopen-body{position:absolute;left:0;right:0;bottom:0;background:#fff;border-radius:18px 18px 0 0;
 padding:16px 16px 26px;max-height:92vh;overflow:auto;max-width:840px;margin:0 auto;
 box-shadow:0 -8px 30px rgba(0,0,0,.18);font-family:'Hind Siliguri','Noto Sans Bengali',sans-serif;color:#0d2420}
@media(min-width:900px){
  .lyopen-body{bottom:auto;top:50%;transform:translateY(-50%);border-radius:18px;max-height:90vh;padding:20px 22px 24px}
}
.lycrop{position:fixed;inset:0;z-index:200;display:none;background:rgba(9,32,29,.6)}
.lycrop.on{display:block}
.lycrop .lyopen-body{top:0;bottom:0;max-height:100vh;border-radius:0;padding-top:18px}
@media(min-width:900px){
  .lycrop .lyopen-body{top:50%;bottom:auto;border-radius:18px;max-height:92vh}
}
.lyhead{margin-bottom:6px}
.lytitle{font-size:17px;font-weight:800}
.lysub{font-size:12.5px;color:#5b6f6b;font-weight:600;margin-top:2px}
.lyrow{display:flex;gap:10px;flex-wrap:wrap}
.lycol{flex:1 1 200px;min-width:150px}
.lylbl{display:block;font-size:12.5px;font-weight:700;color:#5b6f6b;margin:8px 0 5px}
.lyinp{width:100%;padding:10px 12px;border:1.5px solid #dfe7e5;border-radius:11px;background:#fbfcfc;
 outline:none;font:inherit;color:inherit}
.lyinp:focus{border-color:#0d9488;background:#fff}
.lybtn{border:0;border-radius:12px;padding:10px 12px;font:inherit;font-weight:700;font-size:13.5px;
 cursor:pointer;background:#eef3f2;color:#0d2420;flex:1 1 auto;min-width:96px}
.lybtn.main{background:linear-gradient(135deg,#0d9488,#2563eb);color:#fff}
.lybtn.amber{background:#e8971b;color:#fff}
.lybtn.ghost{background:#eef3f2;color:#123}
.lybar{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}
.lybar .lybtn{flex:1 1 22%;padding:10px 6px}
#lyCustomPage{display:none;gap:6px;margin-top:8px}
#lyCustomPage.on{display:flex}
#lyWrap{background:#eef2f1;border-radius:12px;padding:8px;margin-top:10px;display:flex;justify-content:center}
#lyCanvas{width:auto;height:auto;max-width:100%;max-height:58vh;touch-action:none;border-radius:6px;
 box-shadow:0 2px 10px rgba(9,42,38,.14);background:#fff;display:block;cursor:move}
#crWrap{background:#eef2f1;border-radius:12px;padding:8px;margin-top:10px;display:flex;justify-content:center}
#crCanvas{touch-action:none;border-radius:6px;max-width:100%;height:auto;display:block;cursor:crosshair}
.lythumbs{display:flex;gap:8px;overflow-x:auto;padding:6px 2px;margin-top:6px}
.lythumbs img{height:54px;width:auto;border-radius:6px;border:2px solid transparent;flex:0 0 auto;cursor:pointer}
.lythumbs img.on{border-color:#0d9488}
.lyhelp{font-size:12.5px;color:#5b6f6b;line-height:1.6;margin-top:8px}
.lysaveinfo{font-size:12.5px;font-weight:700;color:#0d9488;margin-top:8px;min-height:16px}
.lyfoot{margin-top:14px;display:flex;gap:8px}
.lyfoot .lybtn{flex:1}
@media(min-width:1000px){
  .lyopen-body{max-width:1120px}
  #lyWrap{float:right;width:46%;margin:0 0 12px 18px;position:sticky;top:0;padding:10px}
  #lyCanvas{max-height:none;width:100%;height:auto;max-width:100%}
}
`;
    D.head.appendChild(st);
  }
  injectCss();

  /* ---------- ছোট সহায়ক ---------- */
  function $(id){ return D.getElementById(id); }
  function bn(x){ return String(x).replace(/[0-9]/g,function(d){ return '০১২৩৪৫৬৭৮৯'[+d]; }); }
  function mmpx(v,dpi){ return v*(dpi||300)/25.4; }
  function toast(m){
    if(toastFn){ toastFn(m); return; }
    var t=$('lyToast');
    if(!t){ t=D.createElement('div'); t.id='lyToast'; D.body.appendChild(t); }
    t.textContent=m; t.className='on';
    clearTimeout(t._t); t._t=setTimeout(function(){ t.className=''; },2400);
  }
  function loadImgFile(f,cb){
    var fr=new FileReader();
    fr.onload=function(){
      var im=new Image();
      im.onload=function(){ cb(im); };
      im.onerror=function(){ toast('ছবিটা খোলা যায়নি'); };
      im.src=fr.result;
    };
    fr.onerror=function(){ toast('ফাইল পড়া যায়নি'); };
    fr.readAsDataURL(f);
  }
  function imgFor(it,big){
    if(W.__fxApply){ try{ var c=W.__fxApply(it.img, big?2600:1100); if(c) return c; }catch(e){} }
    return it.img;
  }
  function a4canvas(dpi){
    var c=D.createElement('canvas');
    c.width=Math.round(mmpx(210,dpi)); c.height=Math.round(mmpx(297,dpi));
    var x=c.getContext('2d'); if(!x) return null;
    x.fillStyle='#ffffff'; x.fillRect(0,0,c.width,c.height);
    return c;
  }

  /* ---------- মাকআপ ---------- */
  function markup(){
    return ''+
    '<div class="lyhead">'+
      '<div class="lytitle">🖼️ পেজ সাজান</div>'+
      '<div class="lysub" id="lyPageNo"></div>'+
    '</div>'+
    '<div class="lyrow">'+
      '<div class="lycol">'+
        '<label class="lylbl">পেজের মাপ</label>'+
        '<select class="lyinp" id="lySizeSel">'+
          '<option value="210x297">A4 — ২১০ × ২৯৭ মিমি</option>'+
          '<option value="148x210">A5 — ১৪৮ × ২১০ মিমি</option>'+
          '<option value="102x152">৪R — ১০২ × ১৫২ মিমি</option>'+
          '<option value="127x178">৫R — ১২৭ × ১৭৮ মিমি</option>'+
          '<option value="152x203">৬R — ১৫২ × ২০৩ মিমি</option>'+
          '<option value="custom">নিজের মাপ…</option>'+
        '</select>'+
      '</div>'+
      '<div class="lycol">'+
        '<label class="lylbl">ছবির মাপ (এই মাপে ক্রপ হবে)</label>'+
        '<select class="lyinp" id="lyPhotoSize">'+
          '<option value="35x45">পাসপোর্ট — ৩৫ × ৪৫</option>'+
          '<option value="45x55">বড় পাসপোর্ট / ভিসা — ৪৫ × ৫৫</option>'+
          '<option value="51x51">ভিসা স্কয়ার — ৫১ × ৫১</option>'+
          '<option value="25x30">স্ট্যাম্প — ২৫ × ৩০</option>'+
          '<option value="20x25">স্ট্যাম্প ছোট — ২০ × ২৫</option>'+
          '<option value="102x152">৪ × ৬ ইঞ্চি — ১০২ × ১৫২</option>'+
          '<option value="76x102">৩ × ৪ ইঞ্চি — ৭৬ × ১০২</option>'+
          '<option value="custom">নিজের মাপ…</option>'+
        '</select>'+
      '</div>'+
    '</div>'+
    '<div id="lyCustomPage">'+
      '<input class="lyinp" id="lyPW" type="number" inputmode="numeric" placeholder="প্রস্থ (মিমি)" />'+
      '<input class="lyinp" id="lyPH" type="number" inputmode="numeric" placeholder="উচ্চতা (মিমি)" />'+
      '<button class="lybtn ghost" id="lyPApply">লাগাও</button>'+
    '</div>'+
    '<div id="lyWrap"><canvas id="lyCanvas"></canvas></div>'+
    '<div class="lythumbs" id="lyThumbs"></div>'+
    '<div class="lybar">'+
      '<button class="lybtn main" data-ly="add">➕ ছবি যোগ</button>'+
      '<button class="lybtn ghost" data-ly="rotl">↺ ঘোরান</button>'+
      '<button class="lybtn ghost" data-ly="rotr">↻ ঘোরান</button>'+
      '<button class="lybtn ghost" data-ly="big">➕ বড়</button>'+
      '<button class="lybtn ghost" data-ly="small">➖ ছোট</button>'+
      '<button class="lybtn ghost" data-ly="front">⬆ সামনে আনুন</button>'+
      '<button class="lybtn ghost" data-ly="del">🗑️ ছবি মুছুন</button>'+
    '</div>'+
    '<div class="lybar">'+
      '<button class="lybtn ghost" data-ly="prev">◀ আগের পেজ</button>'+
      '<button class="lybtn ghost" data-ly="next">পরের পেজ ▶</button>'+
      '<button class="lybtn amber" data-ly="newpage">➕ নতুন পেজ</button>'+
      '<button class="lybtn ghost" data-ly="delpage">🗑️ পেজ মুছুন</button>'+
    '</div>'+
    '<div class="lybar">'+
      '<button class="lybtn ghost" data-ly="save">💾 কাজ সেভ করুন</button>'+
      '<button class="lybtn ghost" data-ly="restore">📂 সেভ করা খুলুন</button>'+
      '<button class="lybtn ghost" data-ly="wipe">🗑️ সেভ মুছুন</button>'+
    '</div>'+
    '<div class="lysaveinfo" id="lySaveInfo"></div>'+
    '<div id="fxPanelLY"></div>'+
    '<div class="lybar">'+
      '<button class="lybtn main" style="flex:1 1 100%" data-ly="print">🖨️ সব পেজ প্রিন্ট (A4)</button>'+
    '</div>'+
    '<div class="lyhelp">পেজের ছবিতে চাপ দিয়ে টানলেই সরবে। ছবির <b>কোণার সবুজ হাতল</b> টেনে ছোট-বড় করতে পারবেন। মাপ বা ঘোরানোর বোতাম চাপার আগে ছবিটা বেছে নিন।</div>'+
    '<div class="lyfoot"><button class="lybtn ghost" data-ly="close">বন্ধ</button></div>'+
    '<input type="file" id="lyFile" accept="image/*" multiple style="display:none" />';
  }

  /* ---------- মাউন্ট ---------- */
  function mount(host){
    if(host){
      hosted=true;
      if(!$('lyCanvas') || host.getAttribute('data-ly-mounted')!=='1'){
        host.innerHTML=markup();
        host.setAttribute('data-ly-mounted','1');
        bindAll(host);
        mounted=true;
        autoRestore();
        preview();
      }
      return;
    }
    if(!overlay){
      overlay=D.createElement('div');
      overlay.className='lyover';
      overlay.innerHTML='<div class="lyopen-bg"></div><div class="lyopen-body" id="lyHost"></div>';
      D.body.appendChild(overlay);
      overlay.querySelector('.lyopen-bg').addEventListener('click',function(){ close(); });
    }
    overlay.className='lyover on';
    if(!overlay.querySelector('#lyCanvas')){
      var h=$('lyHost');
      h.innerHTML=markup();
      bindAll(h);
      mounted=true;
      autoRestore();
    }
    preview();
  }
  function close(){
    if(overlay) overlay.className='lyover';
    if(closer) closer();
  }
  function setClose(fn){ closer=fn; }
  function setToast(fn){ toastFn=fn; }
  function setPrint(fn){ printFn=fn; }

  /* ---------- আঁকা ---------- */
  function lyPage(){
    if(!LY.pages.length) LY.pages.push({w:210,h:297,items:[]});
    if(LY.pi>=LY.pages.length) LY.pi=LY.pages.length-1;
    if(LY.pi<0) LY.pi=0;
    return LY.pages[LY.pi];
  }
  function lyItems(){ return lyPage().items; }

  function paint(ctx,page,s,cut){
    var items=page.items;
    for(var i=0;i<items.length;i++){
      var it=items[i], img=imgFor(it, cut);
      if(!img) continue;
      var cw=img.width||img.naturalWidth, chh=img.height||img.naturalHeight;
      var pw=it.w*s, ph=it.h*s, px=it.x*s, py=it.y*s;
      ctx.save();
      ctx.translate(px+pw/2, py+ph/2);
      if(it.rot) ctx.rotate(it.rot*Math.PI/180);
      var dw=(it.rot%180)?ph:pw, dh=(it.rot%180)?pw:ph;
      try{ ctx.drawImage(img, it.fx0*cw, it.fy0*chh, it.fw*cw, it.fh*chh, -dw/2, -dh/2, dw, dh); }catch(e){}
      ctx.restore();
      if(cut){
        var g=s*1.5;
        ctx.save();
        ctx.setLineDash([s*2, s*1.5]);
        ctx.strokeStyle='#aab8b4';
        ctx.lineWidth=Math.max(1, s*0.22);
        ctx.strokeRect(px-g, py-g, pw+2*g, ph+2*g);
        ctx.restore();
      } else if(i===LY.sel){
        ctx.save();
        ctx.setLineDash([7,5]); ctx.lineWidth=2; ctx.strokeStyle='#0d9488';
        ctx.strokeRect(px, py, pw, ph);
        ctx.setLineDash([]); ctx.fillStyle='#0d9488';
        [[px,py],[px+pw,py],[px+pw,py+ph],[px,py+ph]].forEach(function(p){
          ctx.fillRect(p[0]-7, p[1]-7, 14, 14);
        });
        ctx.restore();
      }
    }
  }
  function preview(){
    var cv=$('lyCanvas'); if(!cv) return;
    var page=lyPage();
    var w=Math.max(1,Math.round(page.w*S)), h=Math.max(1,Math.round(page.h*S));
    if(cv.width!==w) cv.width=w;
    if(cv.height!==h) cv.height=h;
    var x=cv.getContext('2d'); if(!x) return;
    x.fillStyle='#ffffff'; x.fillRect(0,0,w,h);
    paint(x,page,S,false);
    x.strokeStyle='#dbe2e0'; x.lineWidth=1; x.strokeRect(0.5,0.5,w-1,h-1);
    var t=$('lyPageNo');
    if(t) t.textContent='পেজ '+bn(LY.pi+1)+' / '+bn(LY.pages.length)+
      ' · '+bn(Math.round(page.w))+'×'+bn(Math.round(page.h))+' মিমি · ছবি '+bn(page.items.length)+'টা';
    thumbs();
  }
  function thumbs(){
    var box=$('lyThumbs'); if(!box) return;
    box.innerHTML='';
    lyItems().forEach(function(it,i){
      var im=D.createElement('img');
      im.src=it.thumb||it.data||'';
      if(i===LY.sel) im.className='on';
      im.addEventListener('click',function(){ LY.sel=i; preview(); });
      box.appendChild(im);
    });
  }

  /* ---------- টেনে সরানো ও কোণা ধরে বড়/ছোট ---------- */
  function pt(e){
    var cv=$('lyCanvas'), r=cv.getBoundingClientRect();
    return { x:(e.clientX-r.left)*(cv.width/r.width)/S,
             y:(e.clientY-r.top)*(cv.height/r.height)/S,
             cx:(e.clientX-r.left)*(cv.width/r.width),
             cy:(e.clientY-r.top)*(cv.height/r.height) };
  }
  function hitTest(p){
    var it=lyItems();
    for(var i=it.length-1;i>=0;i--){
      var a=it[i], w=a.w, h=a.h;
      if(a.rot%180){ w=a.h; h=a.w; }
      var cx=a.x+a.w/2, cy=a.y+a.h/2;
      if(p.x>=cx-w/2 && p.x<=cx+w/2 && p.y>=cy-h/2 && p.y<=cy+h/2) return i;
    }
    return -1;
  }
  function cornerAt(p){
    var a=lyItems()[LY.sel]; if(!a) return -1;
    var px=a.x*S, py=a.y*S, pw=a.w*S, ph=a.h*S, T=22;
    var c=[[px,py],[px+pw,py],[px+pw,py+ph],[px,py+ph]];
    for(var i=0;i<4;i++){
      if(Math.abs(p.cx-c[i][0])<T && Math.abs(p.cy-c[i][1])<T) return i;
    }
    return -1;
  }
  var drag=null;
  function bindCanvas(){
    var cv=$('lyCanvas'); if(!cv || cv.getAttribute('data-ly-bind')==='1') return;
    cv.setAttribute('data-ly-bind','1');
    cv.addEventListener('pointerdown', function(e){
      var p=pt(e), ci=(LY.sel>=0)?cornerAt(p):-1;
      if(ci>=0){
        var a=lyItems()[LY.sel];
        drag={mode:'size', i:LY.sel, corner:ci,
              ax:(ci===0||ci===3)? a.x+a.w : a.x,      /* উল্টো দিকের কোণা স্থির */
              ay:(ci===0||ci===1)? a.y+a.h : a.y,
              ratio:a.w/a.h};
      } else {
        var i=hitTest(p);
        LY.sel=i;
        if(i>=0){
          var it=lyItems()[i];
          drag={mode:'move', i:i, dx:p.x-it.x, dy:p.y-it.y};
        } else drag=null;
      }
      if(drag && cv.setPointerCapture) try{ cv.setPointerCapture(e.pointerId); }catch(err){}
      e.preventDefault(); preview();
    });
    cv.addEventListener('pointermove', function(e){
      if(!drag) return;
      var p=pt(e), a=lyItems()[drag.i], page=lyPage();
      if(!a) return;
      if(drag.mode==='move'){
        var vw=(a.rot%180)?a.h:a.w, vh=(a.rot%180)?a.w:a.h;
        a.x=Math.max(0, Math.min(page.w-vw, p.x-drag.dx));
        a.y=Math.max(0, Math.min(page.h-vh, p.y-drag.dy));
      } else {
        var w=Math.max(5, Math.abs(p.x-drag.ax));
        var hMax=(Math.abs(p.y-drag.ay)||1)*1;
        /* কোন দিকে টানছেন সেই অনুযায়ী প্রস্থ ঠিক হয়, উচ্চতা অনুপাতে */
        w=Math.min(w, Math.abs(p.y-drag.ay)*drag.ratio, page.w, page.h*drag.ratio);
        w=Math.max(5, w);
        var h=w/drag.ratio;
        a.w=w; a.h=h;
        a.x=(drag.corner===0||drag.corner===3)? drag.ax-w : drag.ax;
        a.y=(drag.corner===0||drag.corner===1)? drag.ay-h : drag.ay;
        a.x=Math.max(0,Math.min(page.w-w,a.x));
        a.y=Math.max(0,Math.min(page.h-h,a.y));
      }
      e.preventDefault(); preview();
    });
    ['pointerup','pointercancel'].forEach(function(ev){
      cv.addEventListener(ev, function(){ if(drag){ drag=null; preview(); scheduleSave(); } });
    });
  }

  /* ---------- বোতাম ---------- */
  function clampItems(page){
    page.items.forEach(function(a){
      var vw=(a.rot%180)?a.h:a.w, vh=(a.rot%180)?a.w:a.h;
      a.x=Math.max(0, Math.min(page.w-vw, a.x));
      a.y=Math.max(0, Math.min(page.h-vh, a.y));
    });
  }
  function act(k){
    var page=lyPage();
    if(k==='close'){ close(); return; }
    if(k==='add'){ $('lyFile').click(); return; }
    if(k==='print'){ printAll(); return; }
    if(k==='save'){ doSave(true); return; }
    if(k==='restore'){ restore(true); return; }
    if(k==='wipe'){
      try{ localStorage.removeItem(DKEY); }catch(e){}
      info('সেভ মুছে ফেলা হয়েছে'); toast('সেভ মুছে ফেলা হয়েছে'); return;
    }
    if(k==='newpage'){
      LY.pages.push({w:page.w, h:page.h, items:[]});
      LY.pi=LY.pages.length-1; LY.sel=-1; preview(); scheduleSave();
      toast('নতুন পেজ যোগ হয়েছে ✓'); return;
    }
    if(k==='delpage'){
      if(LY.pages.length<2){ toast('অন্তত একটা পেজ থাকতে হবে'); return; }
      LY.pages.splice(LY.pi,1); LY.pi=Math.max(0,LY.pi-1); LY.sel=-1;
      preview(); scheduleSave(); toast('পেজ মুছে গেছে'); return;
    }
    if(k==='prev'){ LY.pi=Math.max(0,LY.pi-1); LY.sel=-1; preview(); return; }
    if(k==='next'){ LY.pi=Math.min(LY.pages.length-1,LY.pi+1); LY.sel=-1; preview(); return; }
    var a=page.items[LY.sel];
    if(!a){ toast('আগে পেজের ভেতরের ছবিতে চাপ দিন'); return; }
    if(k==='del'){ page.items.splice(LY.sel,1); LY.sel=-1; preview(); scheduleSave(); toast('ছবি মুছে গেছে'); return; }
    if(k==='front'){ page.items.splice(LY.sel,1); page.items.push(a); LY.sel=page.items.length-1; preview(); scheduleSave(); return; }
    if(k==='rotl'||k==='rotr') a.rot=(a.rot+(k==='rotr'?90:270))%360;
    if(k==='big'||k==='small'){
      var f=(k==='big')?1.12:0.89, cx=a.x+a.w/2, cy=a.y+a.h/2;
      var w=Math.max(5, Math.min(page.w, a.w*f));
      a.h=w*(a.h/a.w); a.w=w; a.x=cx-a.w/2; a.y=cy-a.h/2;
    }
    clampItems(page); preview(); scheduleSave();
  }

  /* ---------- পেজ ও ছবির মাপ ---------- */
  function bindSize(){
    var sel=$('lySizeSel');
    if(sel && !sel.getAttribute('data-bind')){
      sel.setAttribute('data-bind','1');
      sel.addEventListener('change', function(){
        var v=this.value, page=lyPage();
        if(v==='custom'){ var cb=$('lyCustomPage'); if(cb) cb.className='on'; return; }
        var cb2=$('lyCustomPage'); if(cb2) cb2.className='';
        var a=v.split('x'); page.w=+a[0]; page.h=+a[1];
        clampItems(page); preview(); scheduleSave();
      });
    }
    var ap=$('lyPApply');
    if(ap && !ap.getAttribute('data-bind')){
      ap.setAttribute('data-bind','1');
      ap.addEventListener('click', function(){
        var w=+$('lyPW').value||0, h=+$('lyPH').value||0;
        if(w<20||h<20||w>1000||h>1000){ toast('মাপ ২০–১০০০ মিমি মধ্যে দিন'); return; }
        var page=lyPage(); page.w=w; page.h=h;
        clampItems(page); preview(); scheduleSave();
        toast('পেজের মাপ '+bn(w)+'×'+bn(h)+' মিমি ✓');
      });
    }
    var ps=$('lyPhotoSize');
    if(ps && !ps.getAttribute('data-bind')){
      ps.setAttribute('data-bind','1');
      ps.addEventListener('change', function(){
        if(this.value==='custom') return;
        var a=this.value.split('x');
        CR.size={w:+a[0], h:+a[1]};
        if(CR.img){ crFit(); crDraw(); }
      });
    }
    var lf=$('lyFile');
    if(lf && !lf.getAttribute('data-bind')){
      lf.setAttribute('data-bind','1');
      lf.addEventListener('change', function(){
        var files=Array.prototype.slice.call(this.files||[]);
        this.value='';
        if(!files.length) return;
        LY.q=files.slice(1);
        cropOpen(files[0]);
      });
    }
  }

  /* ---------- ক্রপ পর্দা ---------- */
  function cropEl(){
    var o=$('lyCropOver');
    if(o) return o;
    o=D.createElement('div');
    o.id='lyCropOver'; o.className='lycrop';
    o.innerHTML=''+
      '<div class="lyopen-body">'+
        '<h3>✂️ কোথায় ক্রপ হবে — নিজে ঠিক করুন</h3>'+
        '<div class="lyhelp">নীল বাক্সটা টেনে সরান (আঙুল বা মাউস), <b>কোণার হাতল</b> টেনে ছোট-বড় করুন। ভেতরের অংশটুকুই ছাপা হবে।</div>'+
        '<div class="lyrow" style="margin-top:8px">'+
          '<div class="lycol">'+
            '<label class="lylbl">ছবির মাপ</label>'+
            '<select class="lyinp" id="crSizeSel">'+
              '<option value="35x45">পাসপোর্ট — ৩৫ × ৪৫</option>'+
              '<option value="45x55">বড় পাসপোর্ট — ৪৫ × ৫৫</option>'+
              '<option value="51x51">স্কয়ার — ৫১ × ৫১</option>'+
              '<option value="25x30">স্ট্যাম্প — ২৫ × ৩০</option>'+
              '<option value="20x25">স্ট্যাম্প ছোট — ২০ × ২৫</option>'+
              '<option value="102x152">৪ × ৬ ইঞ্চি</option>'+
              '<option value="76x102">৩ × ৪ ইঞ্চি</option>'+
              '<option value="custom">নিজের মাপ…</option>'+
            '</select>'+
          '</div>'+
          '<div class="lycol">'+
            '<label class="lylbl">নিজের মাপ (মিমি)</label>'+
            '<div style="display:flex;gap:6px">'+
              '<input class="lyinp" id="crW" type="number" inputmode="numeric" placeholder="প্রস্থ" />'+
              '<input class="lyinp" id="crH" type="number" inputmode="numeric" placeholder="উচ্চতা" />'+
            '</div>'+
          '</div>'+
        '</div>'+
        '<div id="crWrap"><canvas id="crCanvas"></canvas></div>'+
        '<div class="lysaveinfo" id="crInfo"></div>'+
        '<div class="lyrow" style="margin-top:12px">'+
          '<button class="lybtn ghost" data-cr="cancel" style="flex:1">বাতিল</button>'+
          '<button class="lybtn main" data-cr="ok" style="flex:1">এই অংশটা নিন ✓</button>'+
        '</div>'+
      '</div>';
    D.body.appendChild(o);
    o.querySelector('[data-cr="cancel"]').addEventListener('click', function(){ CR.img=null; o.className='lycrop'; });
    o.querySelector('[data-cr="ok"]').addEventListener('click', cropConfirm);
    $('crSizeSel').addEventListener('change', function(){
      if(this.value==='custom'){ $('crW').focus(); return; }
      var a=this.value.split('x');
      $('crW').value=a[0]; $('crH').value=a[1];
      crSetSize(+a[0], +a[1]);
    });
    ['crW','crH'].forEach(function(id){
      $(id).addEventListener('change', function(){
        var w=+$('crW').value, h=+$('crH').value;
        if(w>4 && h>4) crSetSize(w,h);
      });
    });
    crBind();
    return o;
  }
  function cropOpen(file){
    cropEl();
    loadImgFile(file, function(img){
      CR.img=img; CR.drag=null;
      var v=$('lyPhotoSize')?$('lyPhotoSize').value:'35x45';
      var a=v.split('x');
      if(a[0]!=='custom') CR.size={w:+a[0], h:+a[1]};
      $('crSizeSel').value=(a[0]==='custom'?'35x45':v);
      crFit(); crDraw();
      $('lyCropOver').className='lycrop on';
    });
  }
  function crSetSize(w,h){ CR.size={w:w,h:h}; if(CR.img){ crFit(); crDraw(); } }
  function crFit(){
    var iw=CR.img.naturalWidth, ih=CR.img.naturalHeight, s=CR.size.w/CR.size.h;
    var w=iw, h=w/s;
    if(h>ih){ h=ih; w=h*s; }
    CR.w=w; CR.h=h; CR.x=(iw-w)/2; CR.y=(ih-h)/2;
  }
  function crDraw(){
    var cv=$('crCanvas'); if(!cv||!CR.img) return;
    var iw=CR.img.naturalWidth, ih=CR.img.naturalHeight;
    var maxW=Math.min((W.innerWidth||380)-56, 520);
    var maxH=(W.innerHeight||640)*0.52;
    var k=Math.min(maxW/iw, maxH/ih, 1.2); CR.k=k;
    cv.width=Math.max(1,Math.round(iw*k));
    cv.height=Math.max(1,Math.round(ih*k));
    var x=cv.getContext('2d'); if(!x) return;
    x.drawImage(CR.img,0,0,cv.width,cv.height);
    var rx=CR.x*k, ry=CR.y*k, rw=CR.w*k, rh=CR.h*k;
    x.fillStyle='rgba(6,24,22,.55)';
    x.fillRect(0,0,cv.width,ry);
    x.fillRect(0,ry+rh,cv.width,cv.height-ry-rh);
    x.fillRect(0,ry,rx,rh);
    x.fillRect(rx+rw,ry,cv.width-rx-rw,rh);
    x.strokeStyle='#22d3ee'; x.lineWidth=2; x.strokeRect(rx,ry,rw,rh);
    x.setLineDash([5,4]); x.lineWidth=1; x.strokeStyle='rgba(255,255,255,.7)';
    for(var i=1;i<3;i++){
      x.beginPath(); x.moveTo(rx+rw*i/3, ry); x.lineTo(rx+rw*i/3, ry+rh); x.stroke();
      x.beginPath(); x.moveTo(rx, ry+rh*i/3); x.lineTo(rx+rw, ry+rh*i/3); x.stroke();
    }
    x.setLineDash([]);
    x.fillStyle='#22d3ee';
    [[rx,ry],[rx+rw,ry],[rx+rw,ry+rh],[rx,ry+rh]].forEach(function(p){ x.fillRect(p[0]-6,p[1]-6,12,12); });
    var lab=$('crInfo');
    if(lab) lab.textContent='ক্রপ হচ্ছে '+bn(Math.round(CR.size.w))+'×'+bn(Math.round(CR.size.h))+' মিমি';
  }
  function crPtC(e){
    var cv=$('crCanvas'), r=cv.getBoundingClientRect();
    return { x:(e.clientX-r.left)*(cv.width/r.width), y:(e.clientY-r.top)*(cv.height/r.height) };
  }
  function crCorner(p){
    var rx=CR.x*CR.k, ry=CR.y*CR.k, rw=CR.w*CR.k, rh=CR.h*CR.k, T=26;
    var c=[[rx,ry],[rx+rw,ry],[rx+rw,ry+rh],[rx,ry+rh]];
    for(var i=0;i<4;i++) if(Math.abs(p.x-c[i][0])<T && Math.abs(p.y-c[i][1])<T) return i;
    return -1;
  }
  function crBind(){
    var cv=$('crCanvas'); if(!cv || cv.getAttribute('data-bind')==='1') return;
    cv.setAttribute('data-bind','1');
    cv.addEventListener('pointerdown', function(e){
      if(!CR.img) return;
      var p=crPtC(e), ci=crCorner(p);
      var rx=CR.x*CR.k, ry=CR.y*CR.k, rw=CR.w*CR.k, rh=CR.h*CR.k;
      if(ci>=0){
        var an=[{x:rx+rw,y:ry+rh},{x:rx,y:ry+rh},{x:rx,y:ry},{x:rx+rw,y:ry}][ci];
        CR.drag={mode:'size', corner:ci, ax:an.x, ay:an.y};
      } else if(p.x>=rx&&p.x<=rx+rw&&p.y>=ry&&p.y<=ry+rh){
        CR.drag={mode:'move', ox:p.x-rx, oy:p.y-ry};
      } else return;
      if(cv.setPointerCapture) try{ cv.setPointerCapture(e.pointerId); }catch(err){}
      e.preventDefault();
    });
    cv.addEventListener('pointermove', function(e){
      if(!CR.drag) return;
      var p=crPtC(e), s=CR.size.w/CR.size.h;
      if(CR.drag.mode==='move'){
        var rw=CR.w*CR.k, rh=CR.h*CR.k;
        var nx=Math.max(0,Math.min(cv.width-rw, p.x-CR.drag.ox));
        var ny=Math.max(0,Math.min(cv.height-rh, p.y-CR.drag.oy));
        CR.x=nx/CR.k; CR.y=ny/CR.k;
      } else {
        var ax=CR.drag.ax, ay=CR.drag.ay;
        var w=Math.max(Math.abs(p.x-ax), Math.abs(p.y-ay)*s);
        var maxW=(p.x>=ax)?(cv.width-ax):ax;
        var maxH=(p.y>=ay)?(cv.height-ay):ay;
        w=Math.min(w, maxW, maxH*s); w=Math.max(w,60);
        var h=w/s;
        CR.x=((p.x>=ax)?ax:ax-w)/CR.k;
        CR.y=((p.y>=ay)?ay:ay-h)/CR.k;
        CR.w=w/CR.k; CR.h=h/CR.k;
      }
      crDraw(); e.preventDefault();
    });
    ['pointerup','pointercancel'].forEach(function(ev){
      cv.addEventListener(ev, function(){ CR.drag=null; });
    });
  }
  function compress(img){
    var w=img.naturalWidth, h=img.naturalHeight, k=Math.min(1, 1200/Math.max(w,h));
    var c=D.createElement('canvas');
    c.width=Math.max(1,Math.round(w*k)); c.height=Math.max(1,Math.round(h*k));
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);
    try{ return c.toDataURL('image/jpeg',0.82); }catch(e){ return ''; }
  }
  function cropConfirm(){
    if(!CR.img) return;
    var iw=CR.img.naturalWidth, ih=CR.img.naturalHeight;
    var page=lyPage();
    var data=compress(CR.img);
    var it={img:CR.img, thumb:data, data:data,
            fx0:CR.x/iw, fy0:CR.y/ih, fw:CR.w/iw, fh:CR.h/ih,
            w:CR.size.w, h:CR.size.h, x:0, y:0, rot:0};
    var maxw=page.w-8, maxh=page.h-8;
    if(it.w>maxw || it.h>maxh){
      var k=Math.min(maxw/it.w, maxh/it.h);
      it.w*=k; it.h*=k;
    }
    it.x=(page.w-it.w)/2; it.y=(page.h-it.h)/2;
    page.items.push(it); LY.sel=page.items.length-1;
    $('lyCropOver').className='lycrop';
    preview(); scheduleSave();
    toast('ছবি পেজে বসেছে ✓ — টেনে সরান, কোণা ধরে বড়-ছোট করুন');
    if(LY.q.length) cropOpen(LY.q.shift());
  }

  /* ---------- সেভ / খোলা ---------- */
  function info(msg){
    var el=$('lySaveInfo'); if(el) el.textContent=msg||'';
  }
  function doSave(loud){
    try{
      var pack={v:1, pi:LY.pi, pages:LY.pages.map(function(p){
        return {w:p.w, h:p.h, items:p.items.map(function(it){
          return {d:it.data||'', t:it.thumb||'', fx0:it.fx0, fy0:it.fy0, fw:it.fw, fh:it.fh,
                  x:it.x, y:it.y, w:it.w, h:it.h, rot:it.rot||0};
        })};
      })};
      var str=JSON.stringify(pack);
      if(str.length>4600000){ toast('অনেক বড় হয়ে গেছে — কিছু ছবি মুছে আবার চেষ্টা করুন'); return; }
      localStorage.setItem(DKEY, str);
      var kb=Math.round(str.length/1024);
      info('💾 সেভ হয়েছে · '+bn(LY.pages.length)+' পাতা · '+bn(kb)+' কেবি');
      if(loud) toast('কাজ সেভ হয়েছে ✓');
    }catch(e){
      info('সেভ করা যায়নি (ফোনের জায়গা কম)');
      if(loud) toast('সেভ করা যায়নি — ফোনের জায়গা কম');
    }
  }
  function scheduleSave(){
    clearTimeout(saveTimer);
    saveTimer=setTimeout(function(){ doSave(false); }, 1200);
  }
  function restore(loud){
    var str=null;
    try{ str=localStorage.getItem(DKEY); }catch(e){}
    if(!str){ if(loud) toast('আগের কোনো সেভ নেই'); return; }
    var pack; try{ pack=JSON.parse(str); }catch(e){ if(loud) toast('সেভ নষ্ট হয়ে গেছে'); return; }
    var pages=[], pending=0;
    pack.pages.forEach(function(p){
      var items=[];
      pages.push({w:p.w, h:p.h, items:items});
      p.items.forEach(function(it){
        var o={fx0:it.fx0, fy0:it.fy0, fw:it.fw, fh:it.fh,
               x:it.x, y:it.y, w:it.w, h:it.h, rot:it.rot||0,
               data:it.d, thumb:it.t, img:null};
        items.push(o);
        if(it.d){
          pending++;
          var im=new Image();
          im.onload=function(){ o.img=im; pending--; if(!pending) preview(); };
          im.src=it.d;
        }
      });
    });
    LY.pages=pages; LY.pi=Math.min(pack.pi||0, pages.length-1); LY.sel=-1;
    preview();
    info('📂 সেভ করা কাজ খোলা হয়েছে');
    if(loud) toast('সেভ করা কাজ খোলা হয়েছে ✓');
  }
  function autoRestore(){
    try{ if(localStorage.getItem(DKEY)) restore(false); }catch(e){}
  }

  /* ---------- প্রিন্ট ---------- */
  function printAll(){
    var any=false;
    LY.pages.forEach(function(p){ if(p.items.length) any=true; });
    if(!any){ toast('আগে পেজে ছবি বসান'); return; }
    var dpi=300, out=[];
    LY.pages.forEach(function(pg){
      var c=a4canvas(dpi), x=c.getContext('2d'); if(!x) return;
      var s=dpi/25.4;
      var pw=mmpx(pg.w,dpi), ph=mmpx(pg.h,dpi), m=mmpx(8,dpi);
      var k=Math.min(1, (c.width-2*m)/pw, (c.height-2*m)/ph);
      var dw=pw*k, dh=ph*k, dx=(c.width-dw)/2, dy=(c.height-dh)/2;
      x.save();
      x.beginPath(); x.rect(dx,dy,dw,dh); x.clip();
      x.translate(dx,dy); x.scale(k,k);
      x.fillStyle='#fff'; x.fillRect(0,0,pw,ph);
      paint(x, pg, s, true);
      x.restore();
      x.save();
      x.setLineDash([mmpx(2,dpi), mmpx(1.5,dpi)]);
      x.strokeStyle='#a9b8b4'; x.lineWidth=Math.max(1,mmpx(0.2,dpi));
      x.strokeRect(dx,dy,dw,dh);
      x.restore();
      out.push(c);
    });
    if(printFn){ printFn(out); return; }
    /* নিজের প্রিন্ট (যখন হোস্ট প্রিন্ট দেয়নি) */
    var f=$('lyPrintFrame');
    if(!f){ f=D.createElement('iframe'); f.id='lyPrintFrame';
      f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';
      D.body.appendChild(f); }
    var d=f.contentDocument;
    d.open();
    d.write('<!doctype html><html><head><meta charset="utf-8"><style>'+
      '@page{size:A4;margin:0}html,body{margin:0;padding:0}'+
      'img{width:210mm;height:297mm;display:block;page-break-after:always}</style></head><body></body></html>');
    d.close();
    out.forEach(function(c){
      var im=d.createElement('img');
      im.src=c.toDataURL('image/jpeg',0.93);
      d.body.appendChild(im);
    });
    setTimeout(function(){
      try{ f.contentWindow.focus(); f.contentWindow.print(); }
      catch(e){ toast('প্রিন্ট খুলতে পারিনি'); }
    }, 600);
  }

  /* ---------- সব বাঁধন ---------- */
  function bindAll(host){
    Array.prototype.forEach.call(host.querySelectorAll('[data-ly]'), function(b){
      if(b.getAttribute('data-bound')==='1') return;
      b.setAttribute('data-bound','1');
      b.addEventListener('click', function(){ act(b.getAttribute('data-ly')); });
    });
    bindCanvas(); bindSize();
  }

  /* ---------- বাইরের জন্য ---------- */
  W.LYTOOL={
    mount:mount, open:function(){ mount(); }, preview:preview, close:close,
    setClose:setClose, setToast:setToast, setPrint:setPrint,
    save:function(){ doSave(true); }, restore:function(){ restore(true); },
    hasSave:function(){ try{ return !!localStorage.getItem(DKEY); }catch(e){ return false; } },
    state:function(){ return {pages:LY.pages.length, items:LY.pages.map(function(p){return p.items.length;})}; },
    geo:function(){ var p=lyPage(); return {w:p.w, h:p.h, pi:LY.pi, sel:LY.sel,
      items:p.items.map(function(a){ return {x:a.x,y:a.y,w:a.w,h:a.h,rot:a.rot||0}; }) }; }
  };
})();
