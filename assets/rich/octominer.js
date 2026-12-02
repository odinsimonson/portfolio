// Octominer: a rig you can run, a model you can split, a race you can guess, a crash you can watch,
// 3D results you can drag, and a keep-or-reject quiz. Measured numbers come from the project's evidence files;
// anything simplified is labelled as a toy model on the page.
(()=>{
'use strict';
const K=window.KIT;
const GB=8192; // MiB per card

const QUIZ=[
  {n:'Early compact denoiser',what:'A small custom model trained on a tiny 8-object set.',ev:[['training loss','better','good'],['held-out objects','worse','badv']],keep:false,
    why:"Overfitting. It memorized its 8 training objects: lower training loss, worse results on anything new. It became a lesson, not a model."},
  {n:'Early Mini character adapter',what:'786,432 trainable parameters on top of the frozen Hunyuan3D-2.0 Mini model.',ev:[['surface gap, 3 test characters','4.19% lower','good'],['wizard alone','9.2% lower','good']],keep:true,
    why:"Kept, at strength 0.25. A real improvement, but a narrow one: three characters, with settings picked on those same cases."},
  {n:'Multiview fuser',what:'A trained view-combiner (262,400 parameters) meant to use front and back images together.',ev:[['feature-prediction loss','lower','good'],['one tested generation','26% worse','badv']],keep:false,
    why:"Rejected. Lower loss didn't mean better meshes, and control tests didn't show it really learned to use the extra view."},
  {n:'Nov 18 shape continuation',what:'800 more training updates (about 2.5 hours) on the production adapter.',ev:[['surface-error gain','0.0797%','good'],['my acceptance bar','0.1%','badv']],keep:false,
    why:"Rejected. It improved, but by less than the 0.1% bar I set before running it, so the earlier model stayed."},
  {n:'Native paint output head',what:'11,524 parameters of the texture network, trained on CC0 props.',ev:[['held-out denoising error','0.447% better','good'],['fresh generations (colour error)','0.305% worse','badv']],keep:false,
    why:"Rejected. It passed the training metric and failed the test that matters: making new textures. The original paint weights stayed."},
  {n:'Native 2.1 adapter, step 2500',what:'1,892,352 trainable parameters, frozen backbone, 53 training objects.',ev:[['surface gap on validation meshes','0.178% lower','good'],['generated-mesh checks','passed','good']],keep:true,
    why:"Kept as the production adapter. A small gain, but it cleared every check, including on actual generated geometry."}
];
const TL=[
  ['Oct 28','Hardware investigation and first experiments','The first look at what the donated rig could actually do.'],
  ['Nov 4','A compact model overfits','Lower training loss, worse on new objects. Lesson learned.'],
  ['Nov 5','First adapter beats the baseline','4.19% lower surface gap on three test characters.',1],
  ['Nov 6','The model is split across two GPUs','1,892,352 trainable parameters on 8 GB cards.',1],
  ['Nov 7','8.5-hour training run','It stopped when a storage link dropped. Checkpoints were safe.'],
  ['Nov 12','Multiview experiment','A trained view-combiner, with negative controls. Not promoted.'],
  ['Nov 13','The web studio grows up','Progress, angle labels and clearer failure reasons.'],
  ['Nov 17','Memory crash found and fixed','A full Maximum-quality run finishes under the 10 GB cap.',1],
  ['Nov 18','Two candidates fail promotion','Both looked good on loss. Both were rejected.'],
  ['Nov 19','Dagger study and production gates','Reference-guided artwork gains; a regression rejected.'],
  ['Nov 20','Second memory fix + 293-link chain','A material-copy crash fixed; a chain rebuilt link by link.',1],
  ['Nov 24','PBR material exports','Colour, roughness, metal and normal maps you can download.'],
  ['Nov 26','4K colour and 2K normal exports','Matched comparisons and a bounded shape experiment.'],
  ['Nov 28','Storage recovered and verified','Filesystem and hash checks repeated after a link failure.'],
  ['Nov 29','First full Maximum blade','18.7 minutes, 200,000 triangles, 4K colour.',1],
  ['Dec 2','Cleaner input, better outline','Outline overlap up from 72.6% to 82.5% on one test.']
];
const MINI={ // early-mini-validation.csv: mean surface gap to the reference mesh (lower = closer)
  wizard:{base:.031064,kept:.028197},kimono:{base:.026630,kept:.026336},hero:{base:.031749,kept:.031164}};

window.RICH['octominer']=(root,{BASE})=>{
  const S=K.scope(), A=BASE+'assets/octo/';
  root.classList.add('oct');
  const fan='<svg viewBox="0 0 40 40" aria-hidden="true"><g>'+[0,72,144,216,288].map(r=>`<path transform="rotate(${r} 20 20)" d="M20 20 C 17 12, 18 5, 24 3 C 27 9, 25 15, 20 20Z"/>`).join('')+'</g><circle cx="20" cy="20" r="4"/></svg>';
  root.innerHTML=`
  <section class="rv"><div class="stats">
    <div class="stat"><b data-n="5">0</b><span>donated RTX 3070 Ti cards</span></div>
    <div class="stat"><b data-n="8">0</b><span>GB per card (not shared)</span></div>
    <div class="stat"><b data-n="2">0</b><span>CPU cores driving it all</span></div>
    <div class="stat"><b data-n="1892352">0</b><span>adapter parameters trained</span></div></div></section>

  <section class="rwin rv" id="rig"><div class="rbar"><span>run_job.sh</span><span class="dim">measured memory peaks from a real run · sped up</span></div>
    <div class="rbody">
      <div class="rhead"><h2>Run a job on the rig</h2><p>This is the machine: a crypto-mining board with five 8 GB cards, a 2-core CPU, and PCIe Gen1 ×1 links (each card gets a straw, not a pipe). Press run and watch where the work goes.</p></div>
      <div class="rig">
        <div class="gpus">${[0,1,2,3,4].map(i=>`<div class="gpu" data-g="${i}"><span class="gn">GPU ${i}</span><div class="fan">${fan}</div><div class="vram"><em style="bottom:100%"></em><i></i><b>idle</b></div><span class="gm">3070 Ti · 8 GB</span></div>`).join('')}</div>
        <div class="host"><div><b>CPU · 2 cores</b>Pentium G4400T<div class="bar"><i id="cpu"></i></div></div><div><b>worker memory</b>10 GB budget<div class="bar"><i id="ram"></i></div></div><div><b>links</b>PCIe Gen1 ×1 per card</div></div>
        <div class="pipe"><span>1 · reference</span><span>2 · shape</span><span>3 · paint</span><span>4 · finish</span><span>5 · export</span></div>
        <p class="rigmsg" aria-live="polite">Press run. (A real Maximum-quality job took 18.7 minutes; this plays it in about 12 seconds.)</p>
        <div><button class="tbtn" id="run" style="font-size:24px;padding:4px 22px">▶ run a job</button></div>
      </div>
    </div></section>

  <section class="rwin rv" id="split"><div class="rbar"><span>split_model.py</span><span class="dim">a toy model, calibrated so the real cut matches the measured peaks</span></div>
    <div class="rbody">
      <div class="rhead"><h2>Where do you cut the model?</h2><p>Hunyuan3D's shape network is a stack of 21 transformer blocks, and the whole thing doesn't fit on one 8 GB card. So I cut it in two: the first blocks run on GPU 0 and the rest on GPU 1. Drag the cut.</p></div>
      <div class="split">
        <div class="blocks" aria-hidden="true">${Array.from({length:21},()=>'<i></i>').join('')}</div>
        <div class="ctl"><label>blocks on GPU 0 <b id="cutv"></b></label><input type="range" id="cut" min="0" max="21" step="1" value="10" aria-label="Blocks on GPU 0"></div>
        <div class="duo">
          <div class="gpu"><span class="gn">GPU 0</span><div class="hbar" id="h0"><em style="left:100%"></em><i></i><b></b></div></div>
          <div class="gpu"><span class="gn">GPU 1</span><div class="hbar g1" id="h1"><em style="left:100%"></em><i></i><b></b></div></div>
        </div>
        <p class="oom" id="oom"></p>
        <div class="seg"><button class="tbtn" id="one">try it on one card</button><button class="tbtn" id="real">jump to my real split (17 / 4)</button></div>
        <p class="rnote">Measured on a real Maximum run: 5,224 MiB on GPU 0 and 3,120 MiB on GPU 1. A test on small tensors showed the split model gives exactly the same output as the unsplit one (zero difference).</p>
      </div>
    </div></section>

  <section class="rwin rv" id="race"><div class="rbar"><span>benchmark.py</span><span class="dim">real numbers from an early training benchmark</span></div>
    <div class="rbody">
      <div class="rhead"><h2>Two GPUs, twice as fast?</h2><p>I trained the same model on one card, then on two at once. Guess how much faster two cards were, then race them.</p></div>
      <div class="guess"><div class="ctl"><label>my guess: two cards are <b id="gv"></b></label><input type="range" id="guess" min="0.5" max="2.5" step="0.05" value="1.8" aria-label="Your speed-up guess"></div><button class="tbtn" id="go" style="font-size:22px">▶ race</button></div>
      <div class="race">
        <div class="lane"><span>1 GPU</span><div class="hbar" id="l1"><i style="width:0"></i><b></b></div><span id="r1">—</span></div>
        <div class="lane"><span>2 GPUs</span><div class="hbar g1" id="l2"><i style="width:0"></i><b></b></div><span id="r2">—</span></div>
      </div>
      <p class="verdict" id="verdict" aria-live="polite"></p>
      <p class="rnote" id="why" hidden>Two cards finished 2.82 samples a second against one card's 3.00. Every update, the two cards had to sync their gradients over the thin mining-board links, and that alone took 0.15 s. So I stopped expecting speed from more cards and used them to make big models <i>fit</i> instead.</p>
    </div></section>

  <section class="rwin rv" id="mem"><div class="rbar"><span>memory_watch.log</span><span class="dim">illustration of the bug · the real measurement is one click away</span></div>
    <div class="rbody">
      <div class="rhead"><h2>The crash that wasn't the GPU</h2><p>Jobs kept dying and it looked like the graphics cards ran out of memory. They hadn't. Each stage left its memory behind, so by the last stage the worker hit its 10 GB system-memory limit and Linux killed it. Run both versions:</p></div>
      <div class="seg"><button class="tbtn" data-mem="old">▶ old pipeline</button><button class="tbtn" data-mem="new">▶ fixed pipeline</button><button class="tbtn" id="realmem">show the real measurement</button></div>
      <div class="memsim"><canvas></canvas></div>
      <img id="memimg" src="${BASE}assets/img/octo-memory.jpg" alt="Measured memory during the fixed pipeline: worker memory stays well under the 10 GB cap, zero OOM kills" style="width:100%;border:1px solid var(--line)" hidden loading="lazy">
      <p class="rnote">The fix: run each stage in a fresh process so the AI models' memory is actually released, and stop copying a 4K texture for every one of thousands of mesh patches. The image quality and the 10 GB limit stayed the same.</p>
    </div></section>

  <section class="rwin rv" id="m3d"><div class="rbar"><span>results_viewer</span><span class="dim">drag to spin · scroll to zoom · real outputs from my adapter experiment</span></div>
    <div class="rbody">
      <div class="rhead"><h2>Did training actually help?</h2><p>The same characters generated by the base model and by the model with my first trained adapter, next to the target shape. Flip between them and look for the difference. Then check the numbers.</p></div>
      <div class="oct3d">
        <div class="mvbox" id="mvo"><div class="mvmsg">loading 3D model…</div><div class="mvtag"></div><div class="mvhint">drag to spin</div></div>
        <div style="display:grid;gap:12px;align-content:start">
          <div class="ctl"><label>character</label><div class="seg" id="chars"><button class="tbtn on" data-ch="wizard">wizard</button><button class="tbtn" data-ch="kimono">kimono</button><button class="tbtn" data-ch="hero">hero</button></div></div>
          <div class="ctl"><label>version</label><div class="seg" id="vers"><button class="tbtn" data-v="reference">target</button><button class="tbtn on" data-v="baseline">base model</button><button class="tbtn" data-v="kept">my adapter</button></div></div>
          <button class="tbtn" id="flipab">⇄ auto-flip base ↔ adapter</button>
          <div class="gapbars" id="gaps"></div>
          <p class="rnote">Surface gap: the average distance from the generated surface to the target's (lower is closer). The targets are free CC0 character models, not AI output. Built on Tencent's pretrained Hunyuan3D models.</p>
        </div>
      </div>
    </div></section>

  <section class="rwin rv" id="quiz"><div class="rbar"><span>promote_or_reject?</span><span class="dim">six real training candidates</span></div>
    <div class="rbody">
      <div class="rhead"><h2>Keep it or reject it?</h2><p>Training a model is easy. Knowing whether it got better is the hard part. Here's the evidence I had for six real candidates. You decide, then see what I did.</p></div>
      <div class="quiz"><div class="qprog">${QUIZ.map(()=>'<i></i>').join('')}</div><div id="qbox"></div></div>
    </div></section>

  <section class="rwin rv" id="tl"><div class="rbar"><span>git log --oneline</span><span class="dim">five weeks, click a dot</span></div>
    <div class="rbody"><div class="tl"><div class="tl-track"></div><div class="tl-card" aria-live="polite"></div><div class="tl-nav"><button class="tbtn" id="tlp">‹ earlier</button><button class="tbtn" id="tln">later ›</button></div></div></div></section>`;

  K.reveal(S,root);
  root.querySelectorAll('.stat b').forEach(b=>K.count(S,b,+b.dataset.n,{dur:+b.dataset.n>100?1800:1200}));
  rig(S,root.querySelector('#rig'));
  split(S,root.querySelector('#split'));
  race(S,root.querySelector('#race'));
  memsim(S,root.querySelector('#mem'));
  viewer(S,root.querySelector('#m3d'),A);
  quiz(S,root.querySelector('#quiz'));
  timeline(S,root.querySelector('#tl'));
  return ()=>{S.dispose();K.sfx.stop();};
};

/* ---------- 1. the rig ---------- */
function rig(S,el){
  const cards=[...el.querySelectorAll('.gpu')],steps=[...el.querySelectorAll('.pipe span')],msg=el.querySelector('.rigmsg'),btn=el.querySelector('#run');
  const cpu=el.querySelector('#cpu'),ram=el.querySelector('#ram');
  const setGpu=(i,mib)=>{const c=cards[i],v=c.querySelector('.vram'),f=c.querySelector('.fan svg');
    v.querySelector('i').style.height=(mib/GB*100)+'%'; v.querySelector('b').textContent=mib?K.fmt(mib)+' MiB':'idle';
    c.classList.toggle('busy',mib>0); f.style.animation=mib?`spin ${(1.4-mib/GB).toFixed(2)}s linear infinite`:'spin 6s linear infinite';};
  const PH=[
    {t:0,step:0,gpu:[0,0,0,0,0],cpu:15,ram:10,m:'A reference image goes in. Its settings and seed are recorded so the run can be repeated.'},
    {t:1.4,step:1,gpu:[5224,3120,0,0,0],cpu:35,ram:25,m:'Shape: the 3D network is split across GPU 0 and GPU 1. Measured peaks: 5,224 and 3,120 MiB.'},
    {t:4.6,step:2,gpu:[4142,1760,2189,0,0],cpu:40,ram:30,m:'Paint: textures come from a separate phase spread over three cards (4,142 / 1,760 / 2,189 MiB).'},
    {t:7.8,step:3,gpu:[0,0,0,0,0],cpu:100,ram:47,m:'Finish: upscaling, gap filling and normal baking on the CPU, within the 10 GB budget (up to ~4.8 GB measured).'},
    {t:10.6,step:4,gpu:[0,0,0,0,0],cpu:10,ram:8,m:'Done: a GLB with 200,000 triangles, 4K colour and 2K normal maps. GPUs 3 and 4 sat this one out: not every phase needs every card.'}];
  let t0=0,running=false,ph=-1;
  const apply=k=>{const p=PH[k]; p.gpu.forEach((m,i)=>setGpu(i,m)); cpu.style.width=p.cpu+'%'; ram.style.width=p.ram+'%'; msg.textContent=p.m;
    steps.forEach((s,i)=>{s.classList.toggle('on',i===p.step);s.classList.toggle('done',i<p.step||(k===PH.length-1&&i<=p.step));}); K.sfx.blip(300+k*90,.07,.06,'triangle');};
  cards.forEach((_,i)=>setGpu(i,0));
  btn.onclick=()=>{running=true;t0=performance.now();ph=-1;btn.disabled=true;btn.textContent='running…';};
  S.loop(el,(dt,now)=>{if(!running)return; const t=(now-t0)/1000; let k=PH.length-1; while(k>0&&PH[k].t>t)k--; if(k!==ph){ph=k;apply(k);}
    if(t>12.6){running=false;btn.disabled=false;btn.textContent='↻ run again';}});
}

/* ---------- 2. split the model (toy model calibrated to the measured split) ---------- */
function split(S,el){
  const W=225,B0=1399,B1=2220; // MiB per block and fixed overhead per card: chosen so 17 blocks on GPU 0 gives 5,224 / 3,120
  const rng=el.querySelector('#cut'),blocks=[...el.querySelectorAll('.blocks i')],oom=el.querySelector('#oom');
  const h0=el.querySelector('#h0'),h1=el.querySelector('#h1');
  let one=false;
  const bar=(h,mib)=>{const over=mib>GB; h.classList.toggle('over',over); h.querySelector('i').style.width=Math.min(100,mib/(GB*1.1)*100)+'%'; h.querySelector('em').style.left=(100/1.1)+'%';
    h.querySelector('b').textContent=mib?`${K.fmt(mib)} / 8,192 MiB${over?' · OUT OF MEMORY':''}`:'unused'; return over;};
  const draw=()=>{const k=one?21:+rng.value; el.querySelector('#cutv').textContent=one?'all 21 (one card)':`${k} · GPU 1 gets ${21-k}`;
    blocks.forEach((b,i)=>b.classList.toggle('g1',!one&&i>=k));
    const g0=one?B0+B1+21*W:B0+k*W, g1=one?0:B1+(21-k)*W;
    const o=bar(h0,g0)|bar(h1,g1);
    oom.textContent=o?'💥 CUDA out of memory. One 8 GB card can\'t hold the whole model.':(k===17&&!one?'✓ This is my real split.':'');
    if(o){h0.parentElement.classList.remove('shake');void h0.offsetWidth;h0.parentElement.classList.add('shake');K.sfx.blip(120,.25,.12,'sawtooth');}};
  rng.oninput=()=>{one=false;draw();};
  el.querySelector('#one').onclick=()=>{one=true;draw();};
  el.querySelector('#real').onclick=()=>{one=false;rng.value=17;draw();};
  draw();
}

/* ---------- 3. one vs two GPUs ---------- */
function race(S,el){
  const g=el.querySelector('#guess'),gv=el.querySelector('#gv'),go=el.querySelector('#go'),v=el.querySelector('#verdict');
  const R1=2.9965,R2=2.8238,GOAL=24; // samples per second (early-parallel-benchmark.csv)
  const fill=(id,f,txt)=>{const h=el.querySelector(id);h.querySelector('i').style.width=(f*100)+'%';h.querySelector('b').textContent=txt;};
  const show=()=>gv.textContent=(+g.value).toFixed(2)+'× as fast'; g.oninput=show; show();
  let t0=0,on=false;
  go.onclick=()=>{on=true;t0=performance.now();v.textContent='';el.querySelector('#why').hidden=true;el.querySelector('#r1').textContent=el.querySelector('#r2').textContent='…';};
  S.loop(el,(dt,now)=>{if(!on)return; const t=(now-t0)/1000*3; // 3× speed
    const s1=Math.min(GOAL,t*R1),s2=Math.min(GOAL,t*R2);
    fill('#l1',s1/GOAL,`${s1.toFixed(1)} samples`); fill('#l2',s2/GOAL,`${s2.toFixed(1)} samples`);
    if(s1>=GOAL)el.querySelector('#r1').textContent='3.00 /s';
    if(s2>=GOAL){el.querySelector('#r2').textContent='2.82 /s'; on=false; const real=R2/R1, gs=+g.value;
      v.textContent=`Two cards were ${real.toFixed(2)}× as fast: about 6% slower. ${Math.abs(gs-real)<.1?'You nailed it.':gs>real?`You guessed ${gs.toFixed(2)}×. Most people do.`:`You guessed ${gs.toFixed(2)}×: even more pessimistic than reality!`}`;
      el.querySelector('#why').hidden=false; K.sfx.blip(220,.2,.1,'triangle');}});
}

/* ---------- 4. the memory crash (illustration) ---------- */
function memsim(S,el){
  const cv=el.querySelector('canvas'),W=860,H=280; let c=K.fit(cv,W,H);
  const CAP=10, STAGES=[['shape AI',2.6,'#58c4ff'],['paint AI',3.0,'#c58cff'],['texture finish',2.4,'#ffb000'],['normal bake',2.6,'#5be39a']];
  let mode=null,t=0,t0=0,done=false,dead=false;
  const run=m=>{mode=m;t=0;t0=performance.now();done=false;dead=false;el.querySelectorAll('[data-mem]').forEach(b=>b.classList.toggle('on',b.dataset.mem===m));};
  el.querySelectorAll('[data-mem]').forEach(b=>b.onclick=()=>run(b.dataset.mem));
  const img=el.querySelector('#memimg'),rb=el.querySelector('#realmem');
  rb.onclick=()=>{img.hidden=!img.hidden;rb.textContent=img.hidden?'show the real measurement':'hide the real measurement';};
  S.on(window,'resize',()=>{c=K.fit(cv,W,H);});
  const X0=60,X1=W-20,Y0=24,Y1=H-40,ys=g=>Y1-(g/12)*(Y1-Y0),SD=2.2; // seconds per stage
  const level=(m,tt)=>{ // returns [[stageIndex, GiB], ...] in memory at time tt
    const s=Math.floor(tt/SD), f=(tt%SD)/SD, out=[];
    for(let i=0;i<=Math.min(s,3);i++){const ramp=i===s?Math.min(1,f*2.2):1;
      if(m==='old')out.push([i,STAGES[i][1]*ramp]);
      else if(i===s)out.push([i,(STAGES[i][1]+1.4)*ramp*(f>.88?1-(f-.88)/.12:1)]);} // a fresh process per stage: its memory is freed when it ends
    return out;};
  S.loop(cv,(dt,now)=>{
    if(mode&&!done){t=(now-t0)/1000; if(t>=SD*4){done=true;t=SD*4-.001;}}
    c.fillStyle='#0d0802'; c.fillRect(0,0,W,H);
    c.strokeStyle='rgba(255,255,255,.08)'; c.fillStyle='#8a7a60'; c.font='15px VT323, monospace'; c.textAlign='right';
    for(let g=0;g<=12;g+=2){c.beginPath();c.moveTo(X0,ys(g));c.lineTo(X1,ys(g));c.stroke();c.fillText(g+' GB',X0-6,ys(g)+5);}
    c.textAlign='center'; STAGES.forEach((s,i)=>{c.fillStyle=s[2];c.fillText(s[0],X0+(i+.5)*(X1-X0)/4,H-14);});
    c.strokeStyle='#ff5a4a'; c.setLineDash([6,5]); c.beginPath(); c.moveTo(X0,ys(CAP)); c.lineTo(X1,ys(CAP)); c.stroke(); c.setLineDash([]);
    c.fillStyle='#ff5a4a'; c.textAlign='left'; c.fillText('10 GB worker limit',X0+6,ys(CAP)-6);
    if(!mode){c.fillStyle='#bba'; c.textAlign='center'; c.font='24px VT323, monospace'; c.fillText('pick a pipeline to run',W/2,H/2); return;}
    // draw stacked memory over time
    const N=200, dx=(X1-X0)/N;
    for(let k=0;k<N;k++){const tt=k/N*SD*4; if(tt>t)break; let base=0; const L=level(mode,tt);
      for(const [i,g] of L){const top=base+g; const capHit=mode==='old'&&top>=CAP;
        c.fillStyle=STAGES[i][2]; c.globalAlpha=.85; c.fillRect(X0+k*dx,ys(Math.min(top,CAP+.6)),dx+.6,ys(base)-ys(Math.min(top,CAP+.6))); base=top;
        if(capHit&&!dead){dead=true;done=true;t=tt;K.sfx.blip(90,.4,.15,'sawtooth');}}
      c.globalAlpha=1;}
    const x=X0+Math.min(1,t/(SD*4))*(X1-X0); c.strokeStyle='#fff'; c.beginPath(); c.moveTo(x,Y0); c.lineTo(x,Y1); c.stroke();
    c.textAlign='center'; c.font='34px VT323, monospace';
    if(dead){c.fillStyle='#ff5a4a'; c.fillText('💥 OOM KILLED: the job dies',W/2,ys(11.2));}
    else if(done){c.fillStyle='#5be39a'; c.fillText('✓ finished · zero OOM kills',W/2,ys(11.2));}
  });
}

/* ---------- 5. 3D results ---------- */
function viewer(S,el,A){
  const box=el.querySelector('#mvo'),msg=box.querySelector('.mvmsg'),tag=box.querySelector('.mvtag'),gaps=el.querySelector('#gaps');
  let mv=null,ch='wizard',ver='baseline',flip=null;
  const TINT={reference:[.42,.82,.58,1],baseline:[.5,.58,.78,1],kept:[1,.62,.2,1]};
  const LBL={reference:'target shape (CC0 model)',baseline:'base model output',kept:'output with my adapter'};
  const drawGaps=()=>{const m=MINI[ch],red=(1-m.kept/m.base)*100,mx=m.base*1.08;
    gaps.innerHTML=`<div class="row"><span>base model</span><div class="hbar"><i style="width:${m.base/mx*100}%;background:#9aa3b5"></i></div><b>${m.base.toFixed(4)}</b></div>
      <div class="row"><span>my adapter</span><div class="hbar"><i style="width:${m.kept/mx*100}%;background:#ffb752"></i></div><b>${m.kept.toFixed(4)}</b></div>
      <div class="row"><span></span><span style="color:var(--hi);font-size:20px">${red.toFixed(1)}% closer to the target</span><span></span></div>`;};
  const pick=()=>{el.querySelectorAll('[data-ch]').forEach(b=>b.classList.toggle('on',b.dataset.ch===ch)); el.querySelectorAll('[data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===ver));
    tag.textContent=`${ch} · ${LBL[ver]}`; box.style.setProperty('--c',ver==='kept'?'#ffb000':ver==='reference'?'#5be39a':'#8fa0c0'); drawGaps();
    if(mv){const orbit=mv.getCameraOrbit&&mv.loaded?mv.getCameraOrbit().toString():null; mv.dataset.keep=orbit||''; msg.hidden=false; mv.src=`${A}${ch}_${ver}.glb`;}};
  el.querySelectorAll('[data-ch]').forEach(b=>b.onclick=()=>{ch=b.dataset.ch;pick();});
  el.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{stopFlip();ver=b.dataset.v;pick();});
  const fb=el.querySelector('#flipab');
  const stopFlip=()=>{if(flip){clearInterval(flip);flip=null;fb.classList.remove('on');fb.textContent='⇄ auto-flip base ↔ adapter';}};
  fb.onclick=()=>{if(flip)return stopFlip(); fb.classList.add('on'); fb.textContent='■ stop flipping'; ver='kept'; pick(); flip=setInterval(()=>{ver=ver==='kept'?'baseline':'kept';pick();},1600);};
  S.add(stopFlip);
  drawGaps(); tag.textContent=`${ch} · ${LBL[ver]}`;
  S.seen(box,()=>K.mv().then(()=>{
    mv=document.createElement('model-viewer');
    Object.entries({'camera-controls':'','touch-action':'pan-y','disable-pan':'','auto-rotate':'','auto-rotate-delay':'3000','rotation-per-second':'20deg','interaction-prompt':'none',
      'shadow-intensity':'1','exposure':'1.1','camera-orbit':'30deg 75deg auto','alt':'3D model from the training experiment'}).forEach(([k,v])=>mv.setAttribute(k,v));
    S.on(mv,'load',()=>{msg.hidden=true; try{const m=mv.model&&mv.model.materials[0]; if(m)m.pbrMetallicRoughness.setBaseColorFactor(TINT[ver]); if(m)m.pbrMetallicRoughness.setRoughnessFactor(.7);}catch(e){}
      if(mv.dataset.keep){mv.cameraOrbit=mv.dataset.keep; mv.jumpCameraToGoal();}});
    S.on(mv,'error',()=>{msg.hidden=false;msg.textContent='The 3D model could not load here.';});
    box.prepend(mv); pick();
  }).catch(()=>{msg.textContent='3D viewing needs WebGL, which this browser has turned off.';}),.05);
}

/* ---------- 6. keep or reject ---------- */
function quiz(S,el){
  const box=el.querySelector('#qbox'),prog=[...el.querySelectorAll('.qprog i')];
  let i=0,score=0;
  const render=()=>{prog.forEach((p,k)=>p.classList.toggle('cur',k===i));
    if(i>=QUIZ.length){box.innerHTML=`<div class="qcard"><h3>You agreed with me on ${score} of ${QUIZ.length}.</h3><p class="qres">Four of six candidates were rejected, most of them after their training numbers looked good. Falling loss is a hypothesis to test, not a quality certificate.</p><div class="qbtns"><button class="tbtn" id="qr">↻ try again</button></div></div>`;
      box.querySelector('#qr').onclick=()=>{i=0;score=0;prog.forEach(p=>p.className='');render();}; return;}
    const q=QUIZ[i];
    box.innerHTML=`<div class="qcard"><div class="rnote">candidate ${i+1} of ${QUIZ.length}</div><h3>${q.n}</h3><p style="margin:0">${q.what}</p>
      <div class="ev">${q.ev.map(([k,v,c])=>`<div class="${c}">${k}<b>${v}</b></div>`).join('')}</div>
      <div class="qbtns"><button class="tbtn keep">✓ keep it</button><button class="tbtn rej">✗ reject it</button></div><p class="qres" aria-live="polite"></p></div>`;
    const ans=k=>{const right=k===q.keep; if(right)score++; prog[i].classList.remove('cur'); prog[i].classList.add(right?'y':'n');
      const r=box.querySelector('.qres'); r.className='qres '+(right?'y':'n'); r.textContent=`${right?'Same call as me.':'I made the other call.'} ${q.why}`;
      K.sfx.blip(right?880:200,.12,.08,right?'square':'sawtooth');
      box.querySelector('.qbtns').innerHTML=`<button class="tbtn" id="qn">${i<QUIZ.length-1?'next candidate ›':'see my score ›'}</button>`; box.querySelector('#qn').onclick=()=>{i++;render();}; box.querySelector('#qn').focus();};
    box.querySelector('.keep').onclick=()=>ans(true); box.querySelector('.rej').onclick=()=>ans(false);};
  render();
}

/* ---------- 7. timeline ---------- */
function timeline(S,el){
  const track=el.querySelector('.tl-track'),card=el.querySelector('.tl-card');
  const day=s=>{const [m,d]=s.split(' ');return (m==='Oct'?0:m==='Nov'?31:61)+ +d;}, d0=day('Oct 28'),d1=day('Dec 2');
  track.innerHTML=TL.map(([d,m,,k],i)=>`<button class="tl-dot${k?' k':''}" data-i="${i}" style="left:${(day(d)-d0)/(d1-d0)*100}%" aria-label="${d}: ${m}"></button>`).join('')
    +['Oct 28','Nov 10','Nov 20','Dec 2'].map(d=>`<span class="tl-lbl" style="left:${(day(d)-d0)/(d1-d0)*100}%">${d}</span>`).join('');
  let i=TL.length-1;
  const show=k=>{i=(k+TL.length)%TL.length; const [d,m,p]=TL[i]; card.innerHTML=`<div class="d">${d}, 2026 · ${i+1}/${TL.length}</div><div class="m">${m}</div><p>${p}</p>`;
    track.querySelectorAll('.tl-dot').forEach((b,j)=>b.classList.toggle('on',j===i));};
  track.querySelectorAll('.tl-dot').forEach(b=>b.onclick=()=>show(+b.dataset.i));
  el.querySelector('#tlp').onclick=()=>show(i-1); el.querySelector('#tln').onclick=()=>show(i+1);
  show(0);
}
})();
