// Octominer: a rig you can run (or step through), a model you can split, a race you can guess, a crash you can watch,
// 3D results you can compare side by side, and a keep-or-reject quiz. Measured numbers come from the project's
// evidence files; anything simplified is labelled as a toy model on the page.
(()=>{
'use strict';
const K=window.KIT;
const GB=8192; // MiB per card

// plain words first; the measured numbers are unchanged
const QUIZ=[
  {n:'Early small model',what:'A small model of my own, trained on just 8 objects.',ev:[['score on its 8 training objects','better','good'],['score on objects it had never seen','worse','badv']],keep:false,
    why:"Rejected. It memorized its 8 training objects (that's called overfitting): better on what it had seen, worse on anything new. It became a lesson, not a model."},
  {n:'First character add-on',what:'A small add-on (786,432 adjustable numbers) trained on top of Hunyuan3D-2.0 Mini, which itself stayed frozen.',ev:[['shape error on 3 test characters','4.19% lower','good'],['shape error on the wizard alone','9.2% lower','good']],keep:true,
    why:"Kept, at 25% strength. A real improvement, but a narrow one: only three characters, and I picked its settings using those same three."},
  {n:'Front + back combiner',what:'A trained part (262,400 numbers) meant to use a front picture and a back picture together.',ev:[['its training score','better','good'],['the one 3D model I tested it on','26% worse','badv']],keep:false,
    why:"Rejected. A better training score didn't give better 3D models, and when I fed it a wrong or blank back picture on purpose, the results barely changed: it wasn't really using the extra view."},
  {n:'More training (Nov 18)',what:'800 more training steps (about 2.5 hours) on top of the add-on I was already using.',ev:[['how much the shape error improved','0.0797%','good'],['the bar I set before running it','0.1%','badv']],keep:false,
    why:"Rejected. It did improve, but by less than the 0.1% bar I'd set in advance, so the earlier version stayed."},
  {n:'Texture-painting tweak',what:'Retrained the last layer of the texture network (11,524 numbers) on free-to-use 3D props.',ev:[['its training test','0.447% better','good'],['colour error on brand-new textures','0.305% worse','badv']],keep:false,
    why:"Rejected. It passed its training test and failed the test that matters: painting new textures. The original version stayed."},
  {n:'Final add-on (training step 2,500)',what:'1,892,352 adjustable numbers on top of the frozen Hunyuan3D 2.1 model, trained on 53 objects.',ev:[['shape error on test meshes it never trained on','0.178% lower','good'],['checks on real generated 3D models','passed','good']],keep:true,
    why:"Kept, and it's the one Octominer uses. A small gain, but it passed every check, including on real generated 3D models."}
];
const TL=[
  ['Oct 28','Hardware investigation and first experiments','The first look at what the donated rig could actually do.'],
  ['Nov 4','A small model overfits','Better on its training objects, worse on new ones. Lesson learned.'],
  ['Nov 5','First add-on beats the base model','4.19% lower shape error on three test characters.',1],
  ['Nov 6','The model is split across two GPUs','1,892,352 trainable numbers on 8 GB cards.',1],
  ['Nov 7','8.5-hour training run','It stopped when a storage link dropped. The saved checkpoints were safe.'],
  ['Nov 12','Front + back experiment','A trained view-combiner, tested with deliberately wrong inputs. Not used.'],
  ['Nov 13','The web studio grows up','Progress, camera-angle labels and clearer failure reasons.'],
  ['Nov 17','Memory crash found and fixed','A full Maximum-quality run finishes under the 10 GB memory limit.',1],
  ['Nov 18','Two candidates fail review','Both looked good on training scores. Both were rejected.'],
  ['Nov 19','Dagger study and quality gates','Better results from reference artwork; a step backwards rejected.'],
  ['Nov 20','Second memory fix + a 293-link chain','A crash from copying textures fixed; a chain model rebuilt link by link.',1],
  ['Nov 24','Realistic material exports','Colour, roughness, metal and surface-detail maps you can download.'],
  ['Nov 26','4K colour and 2K surface-detail exports','Matched comparisons and a careful shape experiment.'],
  ['Nov 28','Storage recovered and verified','Disk checks and file fingerprints repeated after a link failure.'],
  ['Nov 29','First full Maximum blade','18.7 minutes, 200,000 triangles, 4K colour.',1],
  ['Dec 2','Cleaner input, better outline','Outline match up from 72.6% to 82.5% on one test.']
];
// results sets.
// kind 'full': one of Odin's own images, made by stock Hunyuan3D and by the whole Octominer pipeline (same image, same seeds).
//   No target shape exists, so there's no score. closed: [stock, Octominer] raw shape is watertight (from the run's metrics).
//   diff: how far apart the stock and add-on raw shapes are (mean sampled surface distance / model height, measured on the web copies).
//   iou: Octominer's outline match with the image before and after its cleanup step (null: nothing to remove). Stock gets no cleanup.
//   tris: triangles in the full-size files [stock, Octominer, earlier finish] (detail capacity, not a score). From comparison.json.
//   'prev' is the earlier finish (the version this page showed until Dec 4), on the same add-on shape.
const SETS=[
  {id:'harborsteel',label:'Harborsteel',kind:'full',title:'the Harborsteel Longsword',v:['stock','final','prev','stockraw','raw'],closed:[0,1],diff:'0.07% of its height apart, on average',
    iou:[.5396,.9266],tris:[100852,74292,105172],extra:'Both versions grew a flat slab beside the blade that isn\'t in the image. The cleanup removed it from mine; stock keeps it, because it gets no cleanup here. The corrected finish also brings back the metal reflections. These are finishing repairs, not a training gain.'},
  {id:'embercleaver',label:'Embercleaver',kind:'full',title:'Embercleaver',v:['stock','final','prev','stockraw','raw','maskraw'],closed:[0,1],diff:'0.02% of its height apart with the same cut-out (3% with the automatic one)',
    iou:[.9180,null],tris:[114328,114592,114592],extra:'Both finished versions now start from the same hand-checked cut-out of the image. Given that cut-out, stock makes practically the same shape as my add-on ("shape only, same cut-out"). The corrected finish makes the red and gold ornament clearer; the blade edges are still soft.'},
  {id:'copperwind',label:'Copperwind',kind:'full',title:'the Copperwind Courier',v:['stock','final','prev','stockraw','raw'],closed:[1,1],diff:'0.7% of its height apart, on average',
    iou:[.8949,.8953],tris:[303506,304078,200000],extra:'The corrected finish keeps the whole generated surface through painting instead of capping it. Fine speckling in the texture and the character\'s small details still need work.'},
  {id:'aster',label:'Aster Weaver',kind:'full',title:'the Aster Weaver bust',v:['stock','final','prev','stockraw','raw'],closed:[0,1],diff:'0.3% of its height apart, on average',
    iou:[.9246,.9258],tris:[1485834,1485336,200000],extra:'Stock and the corrected finish look very alike here. The corrected finish keeps the dense surface and the native materials, but there are still small gaps at the hair and neck, and some speckling. More triangles don\'t make it look better on their own.'},
  {id:'ranger',label:'Ranger Hand',kind:'full',title:'the Ranger Hand study',v:['stock','final','prev','stockraw','raw'],closed:[1,1],diff:'0.05% of its height apart, on average',
    iou:[.3454,.9557],tris:[649164,364144,200000],extra:'Both versions put the hand on a flat backing board that isn\'t in the image. The cleanup removed it from mine; stock keeps it. The thumb edge and the finger surfaces still have artifacts, and the anatomy hasn\'t been checked.'},
  {id:'wizard',label:'wizard',kind:'target',v:['reference','baseline','kept'],gap:{base:.031064,kept:.028197}},
  {id:'kimono',label:'kimono',kind:'target',v:['reference','baseline','kept'],gap:{base:.026630,kept:.026336}},
  {id:'hero',label:'hero',kind:'target',v:['reference','baseline','kept'],gap:{base:.031749,kept:.031164}}];
const TINT={reference:[.42,.82,.58,1],baseline:[.5,.58,.78,1],kept:[1,.62,.2,1],stock:[.5,.58,.78,1],final:[1,.62,.2,1],prev:[.78,.62,.95,1],stockraw:[.5,.58,.78,1],raw:[1,.62,.2,1],maskraw:[.5,.58,.78,1]};
const NAME={reference:'target shape',baseline:'base model',kept:'my add-on',stock:'stock',final:'Octominer',prev:'my earlier finish',stockraw:'stock shape',raw:'my add-on shape',maskraw:'stock shape, same cut-out'};
const TEXTURED=new Set(['stock','final','prev']); // shown with their own textures; everything else is tinted
const NOTE={full:'Same image and the same random seeds for every version. Stock is Tencent\'s pretrained Hunyuan3D 2.1 with its own full-quality finish and native materials. Octominer is my trained add-on plus my corrected finishing, which includes a cleanup step that removes parts the image doesn\'t support. Stock gets no cleanup here, so this compares whole pipelines, not training alone. On these images the add-on barely changes the raw shape (compare "shape only"), so most of what you see comes from finishing. "Before ↔ after the repairs" puts my earlier finish next to the corrected one, on the same shape. There\'s no "correct" 3D shape to measure against, so there\'s no score: judge by eye. Triangle counts show how much detail a file can hold, not how good it is. The finished models are shown as made, with every triangle and full-size textures: shrinking them smeared some textures far more than others, which made the comparison unfair. The shape-only models are capped at 200,000 triangles.',
  target:'Shape error here is the surface gap: the average distance from the generated surface to the target\'s (lower is closer). The targets are free-to-use (CC0) character models, not AI output. Built on Tencent\'s pretrained Hunyuan3D models.'};

// The simple version of this page (Simple Mode, app.js): the same data with nothing to operate.
// still: what the stills in assets/octo/still/ show. Both versions are rendered with one camera and one set of lights.
const STILL={
  harborsteel:s=>`Both versions grew a flat slab beside the blade that isn't in the image. My cleanup step removed it, which took the outline's match with the image from ${pct(s.iou[0])} to ${pct(s.iou[1])}.`,
  embercleaver:()=>"Both versions start from the same hand-checked cut-out of the image, and the shapes come out practically the same. The blade edges are still soft.",
  copperwind:()=>"The two are very close. Stock leaves a small piece floating beside him, and mine doesn't. The small details still need work in both.",
  aster:()=>"The two look very alike. Mine still has small gaps at the hair and neck, and some speckling.",
  ranger:s=>`Both versions put the hand on a flat backing board that isn't in the image. My cleanup step removed nearly all of it (the outline's match went from ${pct(s.iou[0])} to ${pct(s.iou[1])}), but a pale edge is still there along the thumb side.`};
const pct=v=>Math.round(v*100)+'%';
const octSimple=({BASE})=>{
  const A=BASE+'assets/octo/', fig=(src,cap,alt)=>`<figure><img src="${src}" alt="${alt}" loading="lazy"><figcaption>${cap}</figcaption></figure>`;
  return `<h4>What it makes</h4>
    <p>I made five images and turned each one into a 3D model twice: once with stock Hunyuan3D 2.1, Tencent's pretrained model with its own full-quality finish, and once with my whole Octominer pipeline, which is my trained add-on plus my finishing and cleanup steps.</p>
    ${SETS.filter(s=>s.kind==='full').map(s=>`<div class="s-cmp"><h5>${s.label}</h5><div class="s-tri">
      ${fig(`${A}${s.id}_ref.jpg`,'My image',`The image given to both versions: ${s.title}`)}
      ${fig(`${A}still/${s.id}_stock.webp`,'Stock Hunyuan3D',`3D model of ${s.title} made by stock Hunyuan3D`)}
      ${fig(`${A}still/${s.id}_final.webp`,'Octominer',`3D model of ${s.title} made by Octominer`)}</div><p>${STILL[s.id](s)}</p></div>`).join('')}
    <p class="note">Both versions got the same image and the same random seeds. Stock gets no cleanup step here, so this compares whole pipelines, not training alone. The add-on barely changes the raw shape on these images, so most of the difference comes from finishing.</p>
    <h4>What I measured</h4>
    <ul>
      <li><b>A full job:</b> 18.7 minutes at Maximum quality, for a model with 200,000 triangles and 4K color.</li>
      <li><b>Fitting the model:</b> the shape network has 21 layers and doesn't fit on one 8 GB card. I put 17 layers on one card (5,224 MiB) and 4 on another (3,120 MiB). The split model gives exactly the same output as the unsplit one.</li>
      <li><b>One card or two:</b> training on two cards was slightly slower than on one, 2.82 examples a second against 3.00, because the mining board's links between the cards are so thin.</li>
      <li><b>System memory:</b> a Maximum-quality job now finishes under the 10 GB limit with zero out-of-memory kills.</li>
    </ul>
    <div class="s-two">${fig(BASE+'assets/img/octo-gpus.jpg','Peak GPU memory during one run. Every phase fits on 8 GB cards.','Chart of peak GPU memory for each phase of one run')}
      ${fig(BASE+'assets/img/octo-memory.jpg','System memory during a full job with the fixed pipeline.','Chart of system memory staying under the 10 GB limit')}</div>
    <h4>How a job runs</h4>
    ${fig(BASE+'assets/img/octo-arch.svg','From a picture to a finished 3D model, and the safety checks around it.','Diagram: references, shape phase, paint phase, finish and refine, export, and the review studio, with supervision around every stage')}
    <details><summary>Six training experiments: ${QUIZ.filter(q=>q.keep).length} kept, ${QUIZ.filter(q=>!q.keep).length} rejected</summary>
      <ul>${QUIZ.map(q=>`<li><b>${q.n}.</b> ${q.what} ${q.why}</li>`).join('')}</ul></details>
    <details><summary>Timeline: ${TL[0][0]} to ${TL[TL.length-1][0]}, 2026</summary>
      <ul>${TL.map(([d,m,p])=>`<li><b>${d}.</b> ${m}. ${p}</li>`).join('')}</ul></details>
    <p class="note">Built on Tencent's pretrained Hunyuan3D models.</p>`;
};

window.RICH['octominer']=(root,{BASE})=>{
  const S=K.scope(), A=BASE+'assets/octo/';
  root.classList.add('oct');
  const fan='<svg viewBox="0 0 40 40" aria-hidden="true"><g>'+[0,72,144,216,288].map(r=>`<path transform="rotate(${r} 20 20)" d="M20 20 C 17 12, 18 5, 24 3 C 27 9, 25 15, 20 20Z"/>`).join('')+'</g><circle cx="20" cy="20" r="4"/></svg>';
  root.innerHTML=`
  <section class="rv"><div class="stats">
    <div class="stat"><b data-n="5">0</b><span>donated RTX 3070 Ti graphics cards</span></div>
    <div class="stat"><b data-n="8">0</b><span>GB of memory per card (not shared)</span></div>
    <div class="stat"><b data-n="2">0</b><span>CPU cores driving it all</span></div>
    <div class="stat"><b data-n="1892352">0</b><span>numbers my add-on learned</span></div></div></section>

  <section class="rwin rv" id="rig"><div class="rbar"><span>run_job.sh</span><span class="dim">memory numbers measured on a real run · sped up</span></div>
    <div class="rbody">
      <div class="rhead"><h2>Run a job on the rig</h2><p>This is the machine: an old crypto-mining board with five 8 GB graphics cards (GPUs), a 2-core CPU, and the slowest possible connection to each card (PCIe Gen1 ×1: each card gets a straw, not a pipe). Run the whole job, or step through it one stage at a time.</p></div>
      <div class="rig">
        <div class="gpus">${[0,1,2,3,4].map(i=>`<div class="gpu" data-g="${i}"><span class="gn">GPU ${i}</span><div class="fan">${fan}</div><div class="vram"><em style="bottom:100%"></em><i></i><b>idle</b></div><span class="gm">3070 Ti · 8 GB</span></div>`).join('')}</div>
        <div class="host"><div><b>CPU · 2 cores</b>Pentium G4400T<div class="bar"><i id="cpu"></i></div></div><div><b>system memory for the job</b>10 GB limit<div class="bar"><i id="ram"></i></div></div><div><b>links to the cards</b>PCIe Gen1 ×1 each</div></div>
        <div class="pipe" role="group" aria-label="Job stages">${['reference','shape','paint','finish','export'].map((s,i)=>`<button data-st="${i}">${i+1} · ${s}</button>`).join('')}</div>
        <p class="rigmsg" aria-live="polite">A real Maximum-quality job took 18.7 minutes. Press run to watch it in about 20 seconds, or use next step to go stage by stage. (Memory is shown in MiB, which is about the same as megabytes.)</p>
        <div class="rigctl"><button class="tbtn big" id="run">▶ run the whole job</button><button class="tbtn" id="prev" aria-label="Previous stage">‹ back</button><span class="stepn" id="stepn">stage 0 / 5</span><button class="tbtn" id="next">next stage ›</button><button class="tbtn" id="snd">🔊 fan sound on</button></div>
      </div>
    </div></section>

  <section class="rwin rv" id="split"><div class="rbar"><span>split_model.py</span><span class="dim">a toy model, calibrated so the real cut matches the measured memory</span></div>
    <div class="rbody">
      <div class="rhead"><h2>Where do you cut the model?</h2><p>Hunyuan3D's shape network is a stack of 21 layers (transformer blocks), and the whole thing doesn't fit in one 8 GB card's memory. So I cut it in two: the first layers run on GPU 0 and the rest on GPU 1. Drag the cut.</p>
        <p>Each card's memory goes to two things: its <b>layers</b>, about 225 MiB each, and a <b>fixed cost</b> it pays to run any layers at all (the rest of the network and room to work in).</p></div>
      <div class="split">
        <div class="blocks" aria-hidden="true">${Array.from({length:21},()=>'<i></i>').join('')}</div>
        <div class="ctl"><label>layers on GPU 0 <b id="cutv"></b></label><input type="range" id="cut" min="0" max="21" step="1" value="10" aria-label="Layers on GPU 0"></div>
        <div class="duo">
          <div class="gpu"><span class="gn">GPU 0</span><div><div class="hbar" id="h0"><em style="left:100%"></em><i></i><u></u><b></b></div><small class="parts" id="p0"></small></div></div>
          <div class="gpu"><span class="gn">GPU 1</span><div><div class="hbar g1" id="h1"><em style="left:100%"></em><i></i><u></u><b></b></div><small class="parts" id="p1"></small></div></div>
        </div>
        <p class="oom" id="oom"></p>
        <p class="why" id="cutwhy"></p>
        <div class="seg"><button class="tbtn" id="one">try it on one card</button><button class="tbtn" id="real">jump to my real split (17 / 4)</button></div>
        <p class="rnote">Only the 17 / 4 split was measured, on a real Maximum run: 5,224 MiB on GPU 0 and 3,120 MiB on GPU 1. Every other number here is my estimate, worked out from those two. A test showed the split model gives exactly the same output as the unsplit one.</p>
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
      <p class="rnote" id="why" hidden>Two cards got through 2.82 training examples a second, against one card's 3.00. After every training step the two cards had to share what they'd learned over the thin mining-board links, and that alone took 0.15 s. So I stopped expecting speed from more cards and used them to make big models <i>fit</i> instead.</p>
    </div></section>

  <section class="rwin rv" id="mem"><div class="rbar"><span>memory_watch.log</span><span class="dim">illustration of the bug · the real measurement is one click away</span></div>
    <div class="rbody">
      <div class="rhead"><h2>The crash that wasn't the GPU</h2><p>Jobs kept dying, and it looked like the graphics cards had run out of memory. They hadn't. Each stage left its memory behind, so by the last stage the job hit its 10 GB system-memory limit and Linux killed it (an "out of memory" or OOM kill). Run both versions:</p></div>
      <div class="seg"><button class="tbtn" data-mem="old">▶ old pipeline</button><button class="tbtn" data-mem="new">▶ fixed pipeline</button><button class="tbtn" id="realmem">show the real measurement</button></div>
      <div class="memsim"><canvas></canvas></div>
      <img id="memimg" src="${BASE}assets/img/octo-memory.jpg" alt="Measured memory during the fixed pipeline: it stays well under the 10 GB limit, with zero out-of-memory kills" style="width:100%;border:1px solid var(--line)" hidden loading="lazy">
      <p class="rnote">The fix: run each stage as its own fresh program, so the AI models' memory is really handed back when the stage ends, and stop making a copy of a 4K texture for every one of thousands of little mesh pieces. Same image quality, same 10 GB limit.</p>
    </div></section>

  <section class="rwin rv" id="m3d"><div class="rbar"><span>results_viewer</span><span class="dim">drag the divider to compare · drag the model to spin · real outputs</span></div>
    <div class="rbody">
      <div class="rhead"><h2>Did it actually help?</h2><p>Two tests. First, five images I made, each turned into 3D by stock Hunyuan3D and by my whole Octominer pipeline: my trained add-on (a small set of extra numbers trained on top of the frozen model) plus my finishing and cleanup steps. Then three characters with a known target shape, where the add-on alone can be measured. Drag the divider across the model to compare.</p></div>
      <div class="oct3d">
        <div class="mvbox cmp" id="mvo"><div class="mvmsg">loading 3D models…</div>
          <div class="cmp-l"></div><div class="cmp-r"></div>
          <div class="cmp-h" role="slider" tabindex="0" aria-label="Comparison divider" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50"><i></i><b>⇆</b></div>
          <div class="mvhint">drag the model to spin</div></div>
        <div style="display:grid;gap:12px;align-content:start">
          <div class="ctl"><label>my images: stock vs Octominer</label><div class="seg" id="chars">${SETS.filter(s=>s.kind==='full').map((s,i)=>`<button class="tbtn${i?'':' on'}" data-ch="${s.id}">${s.label}</button>`).join('')}</div></div>
          <div class="ctl"><label>with a target shape: base vs add-on</label><div class="seg">${SETS.filter(s=>s.kind==='target').map(s=>`<button class="tbtn" data-ch="${s.id}">${s.label}</button>`).join('')}</div></div>
          <div class="ctl"><label>compare</label><div class="seg" id="pairs"></div></div>
          <button class="tbtn" id="sweep">⇄ sweep the divider</button>
          <div class="gapbars" id="gaps"></div>
          <p class="rnote" id="m3dnote"></p>
        </div>
      </div>
    </div></section>

  <section class="rwin rv" id="quiz"><div class="rbar"><span>promote_or_reject?</span><span class="dim">six real training candidates</span></div>
    <div class="rbody">
      <div class="rhead"><h2>Keep it or reject it?</h2><p>Training a model is easy. Knowing whether it actually got better is the hard part. Here's the evidence I had for six real candidates. You decide, then see what I did.</p>
        <p class="rnote"><b class="qkey good">green</b> = evidence that looks good · <b class="qkey badv">red</b> = evidence that looks bad · "shape error" = how far a generated 3D surface is from the real one (lower is better)</p></div>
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

/* ---------- 1. the rig: run it, or step through it ---------- */
function rig(S,el){
  const cards=[...el.querySelectorAll('.gpu')],steps=[...el.querySelectorAll('.pipe button')],msg=el.querySelector('.rigmsg'),btn=el.querySelector('#run');
  const cpu=el.querySelector('#cpu'),ram=el.querySelector('#ram'),stepn=el.querySelector('#stepn'),sndB=el.querySelector('#snd');
  const PH=[
    {t:0,step:0,gpu:[0,0,0,0,0],cpu:15,ram:10,m:'1 · Reference: your image goes in. Its settings and random seed are saved so the exact same run can be repeated later.'},
    {t:3,step:1,gpu:[5224,3120,0,0,0],cpu:35,ram:25,m:'2 · Shape: the 3D network is too big for one card, so it runs split across GPU 0 and GPU 1. Their fans spin up. Measured peaks: 5,224 and 3,120 MiB.'},
    {t:8.4,step:2,gpu:[4142,1760,2189,0,0],cpu:40,ram:30,m:'3 · Paint: the textures come from a separate network, spread over three cards (4,142 / 1,760 / 2,189 MiB).'},
    {t:13.8,step:3,gpu:[0,0,0,0,0],cpu:100,ram:47,m:'4 · Finish: the GPUs go quiet and the little 2-core CPU does the rest: sharpening the texture, filling gaps and baking in surface detail, inside the 10 GB limit (up to about 4.8 GB measured).'},
    {t:18.6,step:4,gpu:[0,0,0,0,0],cpu:10,ram:8,m:'5 · Done: a 3D model file (GLB) with 200,000 triangles, a 4K colour texture and a 2K surface-detail map. GPUs 3 and 4 sat this one out: not every stage needs every card.'}];
  const END=22;
  let t0=0,running=false,ph=-1,booting=0,fanS=null,soundOn=true;
  const fanSound=()=>{if(!soundOn)return null; if(!fanS)fanS=K.sfx.fan(); return fanS;};
  const fanOff=()=>{if(fanS){fanS.stop(); fanS=null;}};
  const setGpu=(i,mib,boot)=>{const c=cards[i],v=c.querySelector('.vram'),f=c.querySelector('.fan svg');
    v.querySelector('i').style.height=(mib/GB*100)+'%'; v.querySelector('b').textContent=boot?'booting':mib?K.fmt(mib)+' MiB':'idle';
    c.classList.toggle('busy',mib>0||boot); f.style.animation=boot?'spin .25s linear infinite':mib?`spin ${(1.2-mib/GB*.9).toFixed(2)}s linear infinite`:'spin 6s linear infinite';};
  const load=p=>p.gpu.reduce((a,m)=>a+m,0)/(GB*2.2); // how hard the fans are working, 0..1
  const apply=(k,quiet)=>{ph=k; const p=PH[k]; p.gpu.forEach((m,i)=>setGpu(i,m)); cpu.style.width=p.cpu+'%'; ram.style.width=p.ram+'%'; msg.textContent=p.m;
    stepn.textContent=`stage ${k+1} / ${PH.length}`;
    steps.forEach((s,i)=>{s.classList.toggle('on',i===p.step);s.classList.toggle('done',i<p.step);});
    if(k===PH.length-1)fanOff(); // done: the rig goes quiet
    else{const f=fanSound(); if(f)f.set(Math.min(1,.12+load(p)),1.4);}
    if(!quiet)K.sfx.blip(300+k*90,.07,.06,'triangle');};
  // the cards boot: every fan spins flat out for a moment, then settles (like a real rig powering on)
  const boot=()=>{booting=1.3; cards.forEach((_,i)=>setGpu(i,0,true)); const f=fanSound(); if(f)f.set(1,.5); msg.textContent='Powering on: every fan spins flat out for a moment, then settles.';};
  const reset=()=>{running=false;ph=-1;cards.forEach((_,i)=>setGpu(i,0));steps.forEach(s=>s.className='');cpu.style.width=ram.style.width='0';stepn.textContent=`stage 0 / ${PH.length}`;if(fanS){fanS.stop();fanS=null;}};
  const stopRun=()=>{running=false;btn.textContent='▶ run the whole job';};
  reset();
  btn.onclick=()=>{if(running){stopRun(); fanOff(); return;} running=true;ph=-1;btn.textContent='❚❚ stop';boot();t0=performance.now()+booting*1000;};
  const go=k=>{stopRun(); if(ph<0&&k>=0&&!booting){boot(); S.timeout(()=>{booting=0;apply(Math.max(0,Math.min(PH.length-1,k)));},1300); return;} if(k<0){reset();msg.textContent='Back to the start. Press next stage or run.';return;} apply(Math.min(PH.length-1,k));};
  el.querySelector('#next').onclick=()=>go(ph+1);
  el.querySelector('#prev').onclick=()=>go(ph-1);
  steps.forEach(s=>s.onclick=()=>go(+s.dataset.st));
  sndB.onclick=()=>{soundOn=!soundOn; sndB.textContent=soundOn?'🔊 fan sound on':'🔇 fan sound off'; if(!soundOn&&fanS){fanS.stop();fanS=null;} else if(soundOn&&ph>=0&&ph<PH.length-1){const f=fanSound(); if(f)f.set(Math.min(1,.12+load(PH[ph])),.8);}};
  S.add(()=>{if(fanS)fanS.stop();});
  S.loop(el,(dt,now)=>{
    if(booting>0){booting-=dt; if(booting<=0&&!running&&ph<0){booting=0;} if(booting>0)return; booting=0;}
    if(!running)return; const t=(now-t0)/1000; if(t<0)return;
    let k=PH.length-1; while(k>0&&PH[k].t>t)k--; if(k!==ph)apply(k);
    if(t>END){stopRun(); btn.textContent='↻ run it again'; if(fanS){fanS.stop();fanS=null;}}});
}

window.RICH['octominer'].simple=octSimple;

/* ---------- 2. split the model (toy model calibrated to the measured split) ---------- */
function split(S,el){
  const W=225,B0=1399,B1=2220; // MiB per layer and fixed overhead per card: chosen so 17 layers on GPU 0 gives 5,224 / 3,120
  const rng=el.querySelector('#cut'),blocks=[...el.querySelectorAll('.blocks i')],oom=el.querySelector('#oom');
  const h0=el.querySelector('#h0'),h1=el.querySelector('#h1');
  let one=false;
  const p0=el.querySelector('#p0'),p1=el.querySelector('#p1'),why=el.querySelector('#cutwhy'),duo=el.querySelector('.duo'),FULL=B0+B1+21*W;
  // each bar is drawn in two parts: the striped fixed cost, then n layers on top of it
  const bar=(h,p,fix,n)=>{const mib=fix+n*W,over=mib>GB,pc=x=>Math.min(100,x/(GB*1.1)*100)+'%'; h.classList.toggle('over',over);
    h.querySelector('i').style.width=pc(mib); h.querySelector('u').style.width=pc(fix); h.querySelector('em').style.left=pc(GB);
    h.querySelector('b').textContent=mib?`${K.fmt(mib)} / 8,192 MiB${over?' · OUT OF MEMORY':''}`:'unused';
    p.textContent=mib?`${K.fmt(fix)} fixed + ${n} layer${n===1?'':'s'} × ${W}`:'no layers, so no fixed cost either'; return over;};
  // a card with no layers isn't used at all, so its fixed cost moves to the other card along with its last layer
  const draw=()=>{const k=one?21:+rng.value, end=k===0||k===21;
    el.querySelector('#cutv').textContent=k===21?'all 21 · GPU 1 unused':k===0?'none · all 21 on GPU 1':`${k} · GPU 1 gets ${21-k}`;
    blocks.forEach((b,i)=>b.classList.toggle('g1',i>=k));
    const o=bar(h0,p0,k===0?0:k===21?B0+B1:B0,k)|bar(h1,p1,k===21?0:k===0?B0+B1:B1,21-k);
    oom.textContent=o?`💥 Out of memory (an "OOM" error): the whole network needs ${K.fmt(FULL)} MiB, more than one 8 GB card holds.`:k===17?'✓ This is my real split.':''; oom.classList.toggle('ok',!o);
    const [off,on,fix]=k===0?['GPU 0','GPU 1',B0]:['GPU 1','GPU 0',B1];
    why.innerHTML=end?`<b>Why the big jump from ${k?'20 / 1 to 21 / 0':'1 / 20 to 0 / 21'}?</b> With no layers, ${off} isn't used at all, so its fixed cost moves to ${on} along with its last layer: ${K.fmt(fix)} + ${W} = <b>${K.fmt(fix+W)} MiB</b> in one step. The total is still ${K.fmt(FULL)} MiB.`
      :`Each step moves one layer, so ${W} MiB leaves one card and lands on the other. The total is always ${K.fmt(FULL)} MiB.`;
    if(o){duo.classList.remove('shake');void duo.offsetWidth;duo.classList.add('shake');K.sfx.blip(120,.25,.12,'sawtooth');}};
  rng.oninput=()=>{one=false;draw();};
  el.querySelector('#one').onclick=()=>{one=true;rng.value=21;draw();};
  el.querySelector('#real').onclick=()=>{one=false;rng.value=17;draw();};
  draw();
}

/* ---------- 3. one vs two GPUs ---------- */
function race(S,el){
  const g=el.querySelector('#guess'),gv=el.querySelector('#gv'),go=el.querySelector('#go'),v=el.querySelector('#verdict');
  const R1=2.9965,R2=2.8238,GOAL=24; // training examples per second (early-parallel-benchmark.csv)
  const fill=(id,f,txt)=>{const h=el.querySelector(id);h.querySelector('i').style.width=(f*100)+'%';h.querySelector('b').textContent=txt;};
  const show=()=>gv.textContent=(+g.value).toFixed(2)+'× as fast'; g.oninput=show; show();
  let t0=0,on=false;
  go.onclick=()=>{on=true;t0=performance.now();v.textContent='';el.querySelector('#why').hidden=true;el.querySelector('#r1').textContent=el.querySelector('#r2').textContent='…';};
  S.loop(el,(dt,now)=>{if(!on)return; const t=(now-t0)/1000*3; // 3× speed
    const s1=Math.min(GOAL,t*R1),s2=Math.min(GOAL,t*R2);
    fill('#l1',s1/GOAL,`${s1.toFixed(1)} examples`); fill('#l2',s2/GOAL,`${s2.toFixed(1)} examples`);
    if(s1>=GOAL)el.querySelector('#r1').textContent='3.00 /s';
    if(s2>=GOAL){el.querySelector('#r2').textContent='2.82 /s'; on=false; const real=R2/R1, gs=+g.value;
      v.textContent=`Two cards were ${real.toFixed(2)}× as fast: about 6% slower. ${Math.abs(gs-real)<.1?'You nailed it.':gs>real?`You guessed ${gs.toFixed(2)}×. Most people guess higher too.`:`You guessed ${gs.toFixed(2)}×: even more pessimistic than reality!`}`;
      el.querySelector('#why').hidden=false; K.sfx.blip(220,.2,.1,'triangle');}});
}

/* ---------- 4. the memory crash (illustration) ---------- */
function memsim(S,el){
  const cv=el.querySelector('canvas'),W=860,H=280; let c=K.fit(cv,W,H);
  const CAP=10, STAGES=[['shape AI',2.6,'#58c4ff'],['paint AI',3.0,'#c58cff'],['texture finish',2.4,'#ffb000'],['surface detail',2.6,'#5be39a']];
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
      else if(i===s)out.push([i,(STAGES[i][1]+1.4)*ramp*(f>.88?1-(f-.88)/.12:1)]);} // a fresh program per stage: its memory is freed when it ends
    return out;};
  S.loop(cv,(dt,now)=>{
    if(mode&&!done){t=(now-t0)/1000; if(t>=SD*4){done=true;t=SD*4-.001;}}
    c.fillStyle='#0d0802'; c.fillRect(0,0,W,H);
    c.strokeStyle='rgba(255,255,255,.08)'; c.fillStyle='#8a7a60'; c.font='15px VT323, monospace'; c.textAlign='right';
    for(let g=0;g<=12;g+=2){c.beginPath();c.moveTo(X0,ys(g));c.lineTo(X1,ys(g));c.stroke();c.fillText(g+' GB',X0-6,ys(g)+5);}
    c.textAlign='center'; STAGES.forEach((s,i)=>{c.fillStyle=s[2];c.fillText(s[0],X0+(i+.5)*(X1-X0)/4,H-14);});
    c.strokeStyle='#ff5a4a'; c.setLineDash([6,5]); c.beginPath(); c.moveTo(X0,ys(CAP)); c.lineTo(X1,ys(CAP)); c.stroke(); c.setLineDash([]);
    c.fillStyle='#ff5a4a'; c.textAlign='left'; c.fillText('10 GB memory limit for the job',X0+6,ys(CAP)-6);
    if(!mode){c.fillStyle='#bba'; c.textAlign='center'; c.font='24px VT323, monospace'; c.fillText('pick a pipeline to run',W/2,H/2); return;}
    const N=200, dx=(X1-X0)/N;
    for(let k=0;k<N;k++){const tt=k/N*SD*4; if(tt>t)break; let base=0; const L=level(mode,tt);
      for(const [i,g] of L){const top=base+g; const capHit=mode==='old'&&top>=CAP;
        c.fillStyle=STAGES[i][2]; c.globalAlpha=.85; c.fillRect(X0+k*dx,ys(Math.min(top,CAP+.6)),dx+.6,ys(base)-ys(Math.min(top,CAP+.6))); base=top;
        if(capHit&&!dead){dead=true;done=true;t=tt;K.sfx.blip(90,.4,.15,'sawtooth');}}
      c.globalAlpha=1;}
    const x=X0+Math.min(1,t/(SD*4))*(X1-X0); c.strokeStyle='#fff'; c.beginPath(); c.moveTo(x,Y0); c.lineTo(x,Y1); c.stroke();
    c.textAlign='center'; c.font='32px VT323, monospace';
    if(dead){c.fillStyle='#ff5a4a'; c.fillText('💥 OUT OF MEMORY: Linux kills the job',W/2,ys(11.2));}
    else if(done){c.fillStyle='#5be39a'; c.fillText('✓ finished · zero out-of-memory kills',W/2,ys(11.2));}
  });
}

/* ---------- 5. 3D results, compared side by side ---------- */
// GV: bumped when model files are replaced under the same name (Dec 4: corrected finishes), so caches fetch the new ones
const GV='?v=3';
function viewer(S,el,A){
  const box=el.querySelector('#mvo'),msg=box.querySelector('.mvmsg'),gaps=el.querySelector('#gaps'),pairsEl=el.querySelector('#pairs');
  const lL=box.querySelector('.cmp-l'),lR=box.querySelector('.cmp-r'),hd=box.querySelector('.cmp-h'),sweepB=el.querySelector('#sweep');
  let set=SETS[0],pair=['stock','final'],mvA=null,mvB=null,lead=null,split=50,sweeping=false,sweepT=0,syncing=false,need=2,got=0;
  const noteEl=el.querySelector('#m3dnote');
  const pairs=s=>{const p=[];
    if(s.kind==='full'){p.push(['stock','final'],['prev','final'],['stockraw','raw']); if(s.v.includes('maskraw'))p.push(['maskraw','raw']); return p;}
    if(s.v.includes('baseline')&&s.v.includes('kept'))p.push(['baseline','kept']); if(s.v.includes('reference')){if(s.v.includes('baseline'))p.push(['baseline','reference']); if(s.v.includes('kept'))p.push(['kept','reference']);} return p;};
  const pairName=p=>p[0]==='stock'?'finished: stock ↔ Octominer':p[0]==='prev'?'my finish: before ↔ after the repairs':p[0]==='stockraw'?'shape only: stock ↔ my add-on':p[0]==='maskraw'?'shape only, same cut-out':`${NAME[p[0]]} ↔ ${NAME[p[1]]}`;
  const drawPairs=()=>{const ps=pairs(set); if(!ps.some(p=>p[0]===pair[0]&&p[1]===pair[1]))pair=ps[0];
    pairsEl.innerHTML=ps.map(p=>`<button class="tbtn${p[0]===pair[0]&&p[1]===pair[1]?' on':''}" data-p="${p.join(',')}">${pairName(p)}</button>`).join('');
    pairsEl.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{pair=b.dataset.p.split(',');drawPairs();load();});};
  // my own images have no target shape to measure, so the panel shows the input image and what the run did instead
  const drawFull=()=>{const s=set,ok=v=>v?'<b class="yes">yes</b>':'<b class="no">no</b>',pc=v=>(v*100).toFixed(1)+'%',t=K.fmt;
    gaps.innerHTML=`<figure class="oref"><img src="${A}${s.id}_ref.jpg" alt="The input image for ${s.title}" loading="lazy"><figcaption>the input image (mine). Every version started from this.</figcaption></figure>
      <div class="ofacts"><div><span>raw shapes, stock vs add-on</span><span>${s.diff}</span></div>
      <div><span>closed surface (no holes), raw shape</span><span>stock ${ok(s.closed[0])} · Octominer ${ok(s.closed[1])}</span></div>
      <div><span>outline match with the image, Octominer's cleanup</span><span>${s.iou[1]==null?`${pc(s.iou[0])}, nothing to remove`:`${pc(s.iou[0])} → ${pc(s.iou[1])}`}</span></div>
      <div><span>triangles in the full-size files</span><span>stock ${t(s.tris[0])} · Octominer ${t(s.tris[1])} · earlier finish ${t(s.tris[2])}</span></div>${s.extra?`<p>${s.extra}</p>`:''}</div>`;};
  const drawGaps=()=>{noteEl.textContent=NOTE[set.kind]; if(set.kind==='full')return drawFull(); const m=set.gap; if(!m){gaps.innerHTML='';return;} const red=(1-m.kept/m.base)*100,mx=m.base*1.08;
    gaps.innerHTML=`<div class="row"><span>base model</span><div class="hbar"><i style="width:${m.base/mx*100}%;background:#9aa3b5"></i></div><b>${m.base.toFixed(4)}</b></div>
      <div class="row"><span>my add-on</span><div class="hbar"><i style="width:${m.kept/mx*100}%;background:#ffb752"></i></div><b>${m.kept.toFixed(4)}</b></div>
      <div class="row"><span></span><span style="color:var(--hi);font-size:20px">${red.toFixed(1)}% closer to the target</span><span></span></div>`;};
  // each model only shows on its own side of the divider, so you never see one through the other
  const setSplit=v=>{split=K.clamp(v,0,100); box.style.setProperty('--x',split+'%'); if(mvA)mvA.style.clipPath=`inset(0 ${100-split}% 0 0)`; if(mvB)mvB.style.clipPath=`inset(0 0 0 ${split}%)`; hd.setAttribute('aria-valuenow',Math.round(split));};
  const labels=()=>{lL.textContent='◀ '+NAME[pair[0]]; lR.textContent=NAME[pair[1]]+' ▶'; lL.style.setProperty('--t',`rgb(${TINT[pair[0]].slice(0,3).map(v=>v*255|0)})`); lR.style.setProperty('--t',`rgb(${TINT[pair[1]].slice(0,3).map(v=>v*255|0)})`);};
  const tint=(mv,v)=>{if(TEXTURED.has(v))return; try{const m=mv.model&&mv.model.materials[0]; if(m){m.pbrMetallicRoughness.setBaseColorFactor(TINT[v]); m.pbrMetallicRoughness.setMetallicFactor(1); m.pbrMetallicRoughness.setRoughnessFactor(.7);}}catch(e){}};
  // whichever half you drag, the other copies its camera exactly, so both halves always line up
  const sync=(from=mvA,to=mvB)=>{if(!mvA||!mvB||!mvA.loaded||!mvB.loaded||syncing)return; syncing=true;
    try{to.cameraOrbit=from.getCameraOrbit().toString(); to.cameraTarget=from.getCameraTarget().toString(); to.fieldOfView=from.getFieldOfView()+'deg'; to.jumpCameraToGoal();}catch(e){} syncing=false;};
  // keepCam: switching what's compared keeps your camera; switching to another model reframes it
  const load=(keepCam=true)=>{labels(); drawGaps(); if(!mvA)return; msg.hidden=false; msg.textContent='loading 3D models…';
    const keep=keepCam&&mvA.loaded?{o:mvA.getCameraOrbit().toString(),t:mvA.getCameraTarget().toString(),f:mvA.getFieldOfView()}:null;
    // only a changed src fires 'load', so wait for just those (re-picking what's shown, or a pair that keeps one side, used to hang here)
    const a=`${A}${set.id}_${pair[0]}.glb${GV}`,b=`${A}${set.id}_${pair[1]}.glb${GV}`; need=(mvA.src!==a)+(mvB.src!==b);
    got=0; if(!need){msg.hidden=true; return;}
    mvA.dataset.keep=keep?JSON.stringify(keep):''; mvA.src=a; mvB.src=b;};
  el.querySelectorAll('[data-ch]').forEach(b=>b.onclick=()=>{set=SETS.find(s=>s.id===b.dataset.ch); el.querySelectorAll('[data-ch]').forEach(x=>x.classList.toggle('on',x===b)); drawPairs(); load(false);});
  // dragging the divider
  let drag=false;
  const at=e=>{const r=box.getBoundingClientRect(); setSplit((e.clientX-r.left)/r.width*100);};
  S.on(hd,'pointerdown',e=>{drag=true;sweeping=false;sweepB.classList.remove('on');hd.setPointerCapture(e.pointerId);e.preventDefault();});
  S.on(hd,'pointermove',e=>{if(drag)at(e);});
  S.on(hd,'pointerup',()=>{drag=false;});
  S.on(hd,'keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();e.stopPropagation();setSplit(split+(e.key==='ArrowLeft'?-5:5));}});
  sweepB.onclick=()=>{sweeping=!sweeping; sweepB.classList.toggle('on',sweeping); sweepB.textContent=sweeping?'■ stop sweeping':'⇄ sweep the divider'; sweepT=Math.asin(K.clamp((split-50)/42,-1,1));};
  S.loop(box,dt=>{if(sweeping){sweepT+=dt*1.1; setSplit(50+42*Math.sin(sweepT));}});
  drawPairs(); labels(); drawGaps(); setSplit(50);
  S.seen(box,()=>K.mv().then(()=>{
    // no auto-rotate: it spins each model on its own, which is what pulled the two halves apart
    const make=(main)=>{const mv=document.createElement('model-viewer');
      Object.entries({'camera-controls':'','touch-action':'pan-y','disable-pan':'','interaction-prompt':'none','camera-orbit':'30deg 75deg auto'}).forEach(([k,v])=>mv.setAttribute(k,v));
      if(!main){mv.setAttribute('aria-hidden','true'); mv.style.pointerEvents='auto';}
      mv.setAttribute('shadow-intensity','1'); mv.setAttribute('exposure','1.1'); mv.setAttribute('alt','3D model from the training experiment'); return mv;};
    mvA=make(true); mvB=make(false); mvB.classList.add('cmp-top');
    const ready=()=>{if(++got<need)return; got=0; msg.hidden=true;
      if(mvA.dataset.keep){const k=JSON.parse(mvA.dataset.keep); mvA.cameraOrbit=k.o; mvA.cameraTarget=k.t; mvA.fieldOfView=k.f+'deg'; mvA.jumpCameraToGoal();}
      requestAnimationFrame(sync);};
    S.on(mvA,'load',()=>{tint(mvA,pair[0]);ready();}); S.on(mvB,'load',()=>{tint(mvB,pair[1]);ready();});
    // whichever half you last grabbed leads; the other copies its camera every frame (each model also
    // frames itself on load, so a one-off copy isn't enough)
    S.on(box,'pointerdown',e=>{if(e.target===mvA||e.target===mvB)lead=e.target;},true);
    S.loop(box,()=>{if(!mvA.loaded||!mvB.loaded||!msg.hidden)return; const L=lead||mvA,O=L===mvA?mvB:mvA;
      const a=L.getCameraOrbit(),b=O.getCameraOrbit(),ta=L.getCameraTarget(),tb=O.getCameraTarget();
      if(Math.abs(a.theta-b.theta)+Math.abs(a.phi-b.phi)+Math.abs(a.radius-b.radius)+Math.abs(ta.x-tb.x)+Math.abs(ta.y-tb.y)+Math.abs(ta.z-tb.z)+Math.abs(L.getFieldOfView()-O.getFieldOfView())>1e-4)sync(L,O);});
    const err=()=>{msg.hidden=false;msg.textContent='The 3D model could not load here.';};
    S.on(mvA,'error',err); S.on(mvB,'error',err);
    box.prepend(mvB); box.prepend(mvA); setSplit(split); load();
  }).catch(()=>{msg.textContent='3D viewing needs WebGL, which this browser has turned off.';}),.05);
}

/* ---------- 6. keep or reject ---------- */
function quiz(S,el){
  const box=el.querySelector('#qbox'),prog=[...el.querySelectorAll('.qprog i')];
  let i=0,score=0;
  const render=()=>{prog.forEach((p,k)=>p.classList.toggle('cur',k===i));
    if(i>=QUIZ.length){box.innerHTML=`<div class="qcard"><h3>You agreed with me on ${score} of ${QUIZ.length}.</h3><p class="qres">I rejected four of the six, most of them after their training scores looked good. A better training score is a hunch to test, not proof that the model got better.</p><div class="qbtns"><button class="tbtn" id="qr">↻ try again</button></div></div>`;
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
