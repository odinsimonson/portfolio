// Shared pieces for the interactive project pages (assets/rich/<id>.js).
// Everything a page starts goes through a scope, so closing the page stops every loop, timer and sound.
(()=>{
'use strict';
const K=window.KIT={};
window.RICH=window.RICH||{};
K.reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
K.clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
K.lerp=(a,b,t)=>a+(b-a)*t;
K.ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
K.fmt=n=>n.toLocaleString('en-US');

K.scope=()=>{
  const fns=[];
  const S={
    add(f){fns.push(f);return f;},
    on(el,ev,fn,o){el.addEventListener(ev,fn,o);fns.push(()=>el.removeEventListener(ev,fn,o));},
    timeout(fn,ms){const id=setTimeout(fn,ms);fns.push(()=>clearTimeout(id));return id;},
    // a requestAnimationFrame loop that only runs while `el` is on screen
    loop(el,fn){
      let id=0,last=0,vis=false,alive=true;
      const tick=now=>{if(!alive||!vis)return;const dt=Math.min(.05,(now-(last||now))/1000);last=now;fn(dt,now);id=requestAnimationFrame(tick);};
      const io=new IntersectionObserver(es=>{const v=es[es.length-1].isIntersecting;if(v&&!vis){vis=true;last=0;id=requestAnimationFrame(tick);}else if(!v){vis=false;cancelAnimationFrame(id);}},{threshold:0});
      io.observe(el);
      fns.push(()=>{alive=false;cancelAnimationFrame(id);io.disconnect();});
    },
    // run once when `el` scrolls into view
    seen(el,fn,threshold=.25){
      const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();fn();}},{threshold});
      io.observe(el); fns.push(()=>io.disconnect());
    },
    dispose(){fns.splice(0).reverse().forEach(f=>{try{f();}catch(e){}});}
  };
  return S;
};

// fade sections in as they scroll into view
K.reveal=(S,root)=>root.querySelectorAll('.rv').forEach(el=>{if(K.reduce){el.classList.add('in');return;}S.seen(el,()=>el.classList.add('in'),.12);});

// count a number up when it scrolls into view
K.count=(S,el,to,{dur=1400,dec=0,pre='',suf=''}={})=>{
  el.textContent=pre+(0).toFixed(dec)+suf;
  S.seen(el,()=>{const t0=performance.now();
    const step=now=>{const t=K.clamp((now-t0)/dur,0,1),v=to*(1-Math.pow(1-t,3));
      el.textContent=pre+(dec?v.toFixed(dec):K.fmt(Math.round(v)))+suf; if(t<1)requestAnimationFrame(step);};
    requestAnimationFrame(step);});
};

// <model-viewer> (Google's web component for glTF models), loaded the first time a page needs it
let mvP=null;
K.mv=()=>mvP=mvP||new Promise((ok,no)=>{
  if(customElements.get('model-viewer'))return ok();
  const s=document.createElement('script'); s.type='module';
  s.src='https://cdn.jsdelivr.net/npm/@google/model-viewer@3.5.0/dist/model-viewer.min.js';
  s.onerror=()=>{mvP=null;no(new Error('model-viewer failed to load'));};
  document.head.appendChild(s);
  customElements.whenDefined('model-viewer').then(ok);
  setTimeout(()=>no(new Error('model-viewer timed out')),25000);
});

// tiny synthesized sound effects (no audio files)
K.sfx={
  ctx:null, muted:false,
  get(){if(this.muted)return null;try{this.ctx=this.ctx||new (window.AudioContext||window.webkitAudioContext)();if(this.ctx.state==='suspended')this.ctx.resume();}catch(e){return null;}return this.ctx;},
  thump(p=1,when=0){
    const c=this.get(); if(!c)return; const t=c.currentTime+when/1000;
    const o=c.createOscillator(),g=c.createGain();
    o.type='sine'; o.frequency.setValueAtTime(150+40*p,t); o.frequency.exponentialRampToValueAtTime(42,t+.16);
    g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(.5*Math.min(1.4,p),t+.005); g.gain.exponentialRampToValueAtTime(.0001,t+.22);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t+.25);
    const len=Math.floor(c.sampleRate*.09),buf=c.createBuffer(1,len,c.sampleRate),d=buf.getChannelData(0);
    for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.5);
    const n=c.createBufferSource(),f=c.createBiquadFilter(),ng=c.createGain();
    n.buffer=buf; f.type='bandpass'; f.frequency.value=900+300*p; f.Q.value=.8; ng.gain.value=.35*Math.min(1.4,p);
    n.connect(f).connect(ng).connect(c.destination); n.start(t);
  },
  blip(freq=660,dur=.08,vol=.12,type='square'){
    const c=this.get(); if(!c)return; const t=c.currentTime,o=c.createOscillator(),g=c.createGain();
    o.type=type; o.frequency.value=freq; g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t+dur+.02);
  },
  // a computer fan: filtered noise plus a blade hum; set(0..1) spins it up or down
  // 8-bit style, kept mellow: a triangle-wave hum (an old console's soft bass channel) with a gentle sine flutter
  // for the blades, a little stepped 4-bit noise for the air, pitch that climbs in semitone steps, and a lowpass
  // over everything to take the edge off
  fan(){
    const c=this.get(); if(!c)return null;
    const sr=c.sampleRate,len=sr,buf=c.createBuffer(1,len,sr),d=buf.getChannelData(0),hold=Math.max(1,Math.round(sr/2000)); let s=0;
    for(let i=0;i<len;i++){if(i%hold===0)s=Math.round((Math.random()*2-1)*7)/7; d[i]=s;}
    const n=c.createBufferSource(); n.buffer=buf; n.loop=true;
    const nl=c.createBiquadFilter(); nl.type='lowpass'; nl.frequency.value=500; nl.Q.value=.5;
    const g=c.createGain(); g.gain.value=.0001;
    const tri=c.createOscillator(),tg=c.createGain(); tri.type='triangle'; tri.frequency.value=55; tg.gain.value=.0001;
    const lfo=c.createOscillator(),lg=c.createGain(); lfo.type='sine'; lfo.frequency.value=3; lg.gain.value=.0001;
    const out=c.createBiquadFilter(); out.type='lowpass'; out.frequency.value=1100; out.Q.value=.4;
    lfo.connect(lg).connect(tg.gain);
    n.connect(nl).connect(g).connect(out); tri.connect(tg).connect(out); out.connect(c.destination);
    n.start(); tri.start(); lfo.start(); let dead=false,cur=0;
    const note=v=>55*Math.pow(2,Math.round(v*10)/12); // 0..1 -> up to 10 semitones above A1
    return{
      set(v,secs=1){if(dead)return; const t=c.currentTime; v=Math.max(0,Math.min(1,v)); const N=5;
        for(let i=1;i<=N;i++){const u=cur+(v-cur)*i/N,at=t+secs*(i-1)/N;
          tri.frequency.setValueAtTime(note(u),at); lfo.frequency.setValueAtTime(3+Math.round(u*4),at); nl.frequency.setValueAtTime(400+Math.round(u*4)*150,at);}
        const k=Math.max(.06,secs/3);
        g.gain.setTargetAtTime(v?.006+.018*v:.0001,t,k); tg.gain.setTargetAtTime(v?.03+.03*v:.0001,t,k); lg.gain.setTargetAtTime(v?.006+.006*v:.0001,t,k); cur=v;},
      stop(){if(dead)return; dead=true; const t=c.currentTime; [g,tg,lg].forEach(x=>{x.gain.cancelScheduledValues(t);x.gain.setTargetAtTime(.0001,t,.25);});
        setTimeout(()=>{try{n.stop();tri.stop();lfo.stop();}catch(e){}},1500);}
    };
  },
  stop(){try{this.ctx&&this.ctx.suspend();}catch(e){}}
};

// a flipbook: preloads frames, then play / pause / scrub with a slider
K.flip=(S,el,{frames,caption=()=>'',fps=6,label=''})=>{
  el.innerHTML=`<div class="flip"><div class="fscreen"><img alt=""><div class="fcap"></div><div class="fnum"></div><div class="fload">loading frames…</div></div>
  <div class="fctl"><button class="tbtn fplay" aria-label="Play">▶ play</button><input class="frange" type="range" min="0" max="${frames.length-1}" value="0" aria-label="${label} frame">
  <span class="fspd"><button class="tbtn" data-s=".5">½×</button><button class="tbtn on" data-s="1">1×</button><button class="tbtn" data-s="2">2×</button></span></div></div>`;
  const img=el.querySelector('img'),cap=el.querySelector('.fcap'),num=el.querySelector('.fnum'),rng=el.querySelector('.frange'),btn=el.querySelector('.fplay'),load=el.querySelector('.fload');
  let i=0,playing=false,acc=0,spd=1,alive=true,loaded=0;
  const ims=frames.map(src=>{const m=new Image();m.onload=m.onerror=()=>{loaded++;load.textContent=`loading frames… ${loaded}/${frames.length}`;if(loaded>=frames.length)load.hidden=true;};m.src=src;return m;});
  const show=k=>{i=(k+frames.length)%frames.length;img.src=frames[i];rng.value=i;cap.textContent=caption(i);num.textContent=`${String(i+1).padStart(2,'0')}/${frames.length}`;};
  const setPlay=v=>{playing=v;btn.textContent=v?'❚❚ pause':'▶ play';btn.setAttribute('aria-label',v?'Pause':'Play');};
  btn.onclick=()=>{if(!playing&&i>=frames.length-1)show(0);setPlay(!playing);};
  rng.oninput=()=>{setPlay(false);show(+rng.value);};
  el.querySelectorAll('.fspd .tbtn').forEach(b=>b.onclick=()=>{spd=+b.dataset.s;el.querySelectorAll('.fspd .tbtn').forEach(x=>x.classList.toggle('on',x===b));});
  S.loop(el,dt=>{if(!alive||!playing||loaded<Math.min(frames.length,4))return;acc+=dt*fps*spd;while(acc>=1){acc--;if(i>=frames.length-1){setPlay(false);break;}show(i+1);}});
  show(0);
  return{play(){setPlay(true);},destroy(){alive=false;ims.forEach(m=>m.src='');}};
};

// full-screen image viewer with arrows and Esc
K.lightbox=(items,start=0)=>{
  let i=start; const box=document.createElement('div'); box.className='rlight'; box.setAttribute('role','dialog'); box.setAttribute('aria-label','Image viewer');
  box.innerHTML=`<button class="tbtn rlx" aria-label="Close">[ × close ]</button><button class="tbtn rlp" aria-label="Previous">‹</button><figure><img alt=""><figcaption></figcaption></figure><button class="tbtn rln" aria-label="Next">›</button>`;
  const img=box.querySelector('img'),cap=box.querySelector('figcaption');
  const show=k=>{i=(k+items.length)%items.length;img.src=items[i][0];img.alt=items[i][1];cap.textContent=`${i+1}/${items.length} · ${items[i][1]}`;};
  const close=()=>{removeEventListener('keydown',key,true);box.remove();};
  const key=e=>{if(e.key==='Escape'){e.stopImmediatePropagation();e.preventDefault();close();}else if(e.key==='ArrowRight'){e.stopImmediatePropagation();show(i+1);}else if(e.key==='ArrowLeft'){e.stopImmediatePropagation();show(i-1);}};
  box.querySelector('.rlx').onclick=close; box.querySelector('.rlp').onclick=()=>show(i-1); box.querySelector('.rln').onclick=()=>show(i+1);
  box.onclick=e=>{if(e.target===box)close();};
  addEventListener('keydown',key,true); document.body.appendChild(box); show(i); box.querySelector('.rlx').focus();
  return close;
};

// size a canvas to its CSS box at device resolution; returns the 2D context scaled to CSS pixels
K.fit=(cv,w,h)=>{const r=Math.min(2,devicePixelRatio||1);cv.width=Math.round(w*r);cv.height=Math.round(h*r);const c=cv.getContext('2d');c.setTransform(r,0,0,r,0,0);return c;};
})();
