// Brain vs Brawn: 3D fighter select, a playable "feel the hit" lab, frame-by-frame move flipbooks and a gallery.
(()=>{
'use strict';
const K=window.KIT;

/* ---------- fighters: every number here comes from the game's own move sheets ---------- */
const FIGHTERS={
  mob:{name:'Mob',sub:'the psychic',c:'#59e8ff',glb:'mob.glb',
    blurb:"Never throws a punch. Every hit is force: bursts on the body, a slab of floor torn up like a laptop lid, grabs from across the arena. Falls at 80% gravity and glides his dashes.",
    groups:[
      ['M1 string',[
        {a:'Strike 1',k:'LMB',n:'Psychic strikes',dmg:'5 each',d:"Force, not fists: every hit is a burst on the victim (a distortion bubble, aura cracks, a ring). Hit 4 yanks them in."},
        {a:'Strike 3',k:'LMB',n:'Strike 3',dmg:'5',d:"The middle of the string. A 7-second combo budget means you can hold someone, but never forever."},
        {a:'Strike 5',k:'5th',n:'Launcher',dmg:'5',d:"The 5th knocks them out to wall distance: one bounce, knocked down for 1.3 s, guard broken."},
        {a:'Downslam',k:'Space',n:'Downslam',dmg:'5',d:"Hold Space during hits 4–5 and the 5th slams them into the floor at his feet instead."}]],
      ['abilities',[
        {a:'Expel',k:'1',n:'Expel',dmg:'15',cd:'8 s',d:"He draws force in, then it explodes out of him in every direction. Two bounces and a long roll out to Pursuit range. A wall in the way? Splat."},
        {a:'Pursuit',k:'2',n:'Pursuit',dmg:'5 + 7 + 3',cd:'12 s',d:"Off the blocks at 42 u/s, grabs them by the head, rockets 16 u straight up, then throws them down along the camera."},
        {a:'Axe Kick',k:'2 again',n:'Axe kick',dmg:'8',d:"Press 2 again while they're flying: he's beside them in a blink and an axe kick slams them into the floor."},
        {a:'Upheaval',k:'3',n:'Upheaval',dmg:'10',cd:'14 s',d:"A 13 × 12 slab of floor tears up toward him in 0.16 s. Anyone standing on it is catapulted sky-high. The wall stays up as terrain for 15 s."},
        {a:'Boulder',k:'3 again',n:'Boulder',dmg:'18 · 24 inside',d:"The wall crushes into a faceted boulder, warps into his hand, and gets hurled wherever he's looking."},
        {a:'Grasp',k:'4',n:'Grasp',dmg:'2 + 4',cd:'13 s',d:"A spinning star closes on whoever's near his crosshair, locks them in a bubble of his aura, then rips them to his hand."},
        {a:'Grasp Fling',k:'click',n:'Grasp fling',dmg:'6',d:"He holds them for 2 s with their head locked to his hand, then flings them wherever you aim."}]],
      ['defense & movement',[
        {a:'Barrier',k:'F',n:'Barrier',d:"Blocking as a refracting pane. Raising it opens a 0.25 s window that bends projectiles around him and sends them back."},
        {a:'Dash Strike',k:'Q',n:'Dash strike',dmg:'6',cd:'4 s',d:"A burst forward that glides into the stop and always ends in a palm strike. A combo starter."},
        {a:'Jump',k:'Space',n:'Jump',d:"Floaty on purpose: he falls at 80% gravity."},
        {a:'Walk',k:'WASD',n:'Walk',d:"His walk cycle."}]],
      ['getting hit',[
        {a:'Heavy Hit',k:'—',n:'Heavy hit',d:"His flinch when something big lands."},
        {a:'Knocked Out',k:'—',n:'Knocked out',d:"Round over."}]]]},
  esc:{name:'Escanor',sub:'the sun',c:'#ffab3d',glb:'escanor.glb',
    blurb:"1.15× Mob's size and slower, but every hit is huge. Meteor landings, a charge you steer, and a sky that walks through the day as the match goes on.",
    groups:[
      ['M1 string',[
        {a:'Fist 1',k:'LMB',n:'Sunforged fists',dmg:'5 each',d:"Same damage and reach as Mob's strikes, on a heavier 0.55 s cadence. His hitbox grows with him."},
        {a:'Fist 3',k:'LMB',n:'Fist 3',dmg:'5',d:"Hits 1–4 shove the target, and both fighters step in to keep the string together."},
        {a:'Uppercut',k:'5th',n:'Uppercut',dmg:'2 + 6',d:"The 5th is an uppercut into an ankle grab: thrown down in front of him, or slammed at his feet with Space held."}]],
      ['abilities',[
        {a:"Lion's Toss",k:'1',n:"Lion's Toss",dmg:'4 + 16',d:"Hold 1 and his sun sigil burns onto the ground where you aim. Let go: it charges for 1 s (Mob's chance to escape), then he comes down out of it like a meteor."},
        {a:'Toss Throw',k:'—',n:'Toss throw',dmg:'+6 on a wall',d:"Still inside the sigil? Lifted, spun, and thrown 21 u."},
        {a:'Power Bomb',k:'Space',n:'Power bomb',dmg:'4 + 4 + 20',d:"Heaves Mob overhead, launches him into the sky, chases him up, catches him by the torso and slams straight back down."},
        {a:'Judgement March',k:'2',n:'Judgement March',dmg:'45 raw · 20 in combo',d:"A 1.25 s gear-up, then a 44-unit charge you steer with the camera. The haymaker comes out at the end: 45 if they weren't already stunned."},
        {a:'Doom Dive',k:'3',n:'Doom Dive',dmg:'16 + 18',d:"A leap 40 u high and back, then two meteor slams. The first pops Mob right into the path of the second."},
        {a:'Kneel',k:'4',n:'Kneel',dmg:'8',d:"\"Kneel.\" A huge stomp cracks the floor open with molten sunlight and blasts Mob up to eye level…"},
        {a:'Kneel Punch',k:'—',n:'Kneel punch',dmg:'22',d:"…then a slow, huge punch with a sun swelling in his fist, for a ton of knockback."}]],
      ['defense & ultimate',[
        {a:'Pride Guard',k:'F',n:'Pride Guard',d:"Blocking, planted. Raise it while the gold pip is lit for a 0.2 s catch: the first strike does nothing and the attacker staggers."},
        {a:'The One',k:'G',n:'The One',d:"Needs a full bar. The sun swells to three times its size, he ignites, and a comet delivers Rhitta, his axe. 28 s of a whole second moveset."},
        {a:'Walk',k:'WASD',n:'Walk',d:"His walk cycle."}]],
      ['cut from v1',[
        {a:'Zenith',k:'old 3',n:'Zenith',dmg:'30',d:"Replaced by Doom Dive in v2: a 2 s planted charge with no cancel, then a leap to the target and a punch."},
        {a:'Solar Point',k:'old 4',n:'Solar Point',dmg:'20',d:"Cut in v2: hop, hang in the air, aim with the mouse, release a tiny 150 u/s shot that marks the target."},
        {a:'Heavy Hit',k:'—',n:'Heavy hit',d:"His flinch when something big lands."}]]]}
};

/* ---------- frame-by-frame sequences captured from the game ---------- */
const PROM={launch:"He leaves: a crater and a pillar of fire, straight up at the blood sun",climb:"Chasing him up into the burning sky",grab:"His hands land on the sun. \"Who decided the sun belongs in the sky?\"",drag:"He drags it down out of the black, crushing it smaller and hotter",melt:"He lands under it, and the arena melts",barrier:"Mob's barrier comes up",press:"He brings the sun down on it. It holds…",crack:"…cracks, shatters. 100 damage",far:"From a thousand units away: a dome of fire and a ring of light",prominence:"Back down: the floor still molten. Night."};
const PROM_TAGS=['launch','launch','launch','launch','climb','climb','climb','climb','grab','grab','grab','grab','drag','drag','drag','drag','melt','melt','barrier','barrier','press','press','press','crack','crack','far','far','far','far','far','prominence','prominence','prominence','prominence','prominence'];
const by=(n,parts)=>i=>{const k=Math.min(parts.length-1,Math.floor(i/n*parts.length));return parts[k];};
const CINE=[
  {id:'prominence',who:'e',name:'Final Prominence',n:35,fps:4,cap:i=>PROM[PROM_TAGS[i]],note:"Escanor's world-ender: an 11-second film that plays on both players' screens."},
  {id:'superslash',who:'e',name:'Super Slash',n:8,fps:3,cap:by(8,["The One: he ignites, a lion flaring behind him","The tell: a hair-thin line of light across the whole world","Two frames of negative. The world cuts.","30 damage, and a guard does nothing"]),note:"During The One, a tiny hand gesture cuts the world in two at chest height."},
  {id:'lionstoss',who:'e',name:"Lion's Toss",n:14,fps:4,cap:by(14,["Hold 1: his sun sigil burns onto the ground where the camera aims","Let go: it locks and charges for 1 second. Mob's only chance to get out.","A shaft of light rises. Then he comes down out of it like a meteor."]),note:"The sigil follows your aim for up to 4 seconds before it locks."},
  {id:'dismantle',who:'m',name:'Dismantle',n:22,fps:5,cap:by(22,["Seized in a cone and launched straight up","Six towering pillars erupt in a ring ~80 u across","18 ping-pong hits, pillar to pillar, faster and faster","The ring squeezes in and the pillars slam together on him"]),note:"Mob's 100% cutscene, filmed from above and outside the ring."},
  {id:'grasp',who:'m',name:'Grasp → Tempest',n:13,fps:4,cap:i=>i<1?"Grasp: a spinning star closes on Escanor":i<6?"Locked solid in a bubble of Mob's aura":i<10?"Tempest: caught by the pull wave, spun and thrown up":i<12?"Mob gets 2 seconds of free flight to reach him":"…and slams him into a crater",note:"Two of Mob's moves chained together."}
];
const GALLERY=[['bvb-1.jpg','Mob squares up to Escanor in the ruined courtyard','img'],['g1.jpg','The arena floor still molten after Final Prominence'],['g2.jpg',"Lion's Toss: the sun sigil burning onto the ground"],['g3.jpg','Grasp: Escanor locked in a bubble of Mob\'s aura'],['g4.jpg','Tempest: the four-point star catches Escanor'],['g5.jpg','Final Prominence: the barrier shatters for 100'],['g6.jpg','Escanor ignites during a Super Slash'],['bvb-2.jpg','Mob in the arena, with his four abilities on the hotbar','img'],['bvb-3.jpg','A cinematic moment between the two fighters','img']];

window.RICH['brain-vs-brawn']=(root,{BASE})=>{
  const S=K.scope(), A=BASE+'assets/bvb/', IMG=BASE+'assets/img/';
  const src=g=>(g[2]==='img'?IMG:A)+g[0];
  root.classList.add('bvb');
  root.innerHTML=`
  <section class="rwin rv" id="sel"><div class="rbar"><span>select_fighter.exe</span><span class="dim">drag to spin · scroll or pinch to zoom · click a move to watch it</span></div>
    <div class="rbody">
      <div class="bvb-tabs"><button class="bvb-tab mob on" data-c="mob"><b>MOB</b><small>the psychic</small></button><div class="bvb-vs" aria-hidden="true">VS</div><button class="bvb-tab esc" data-c="esc"><b>ESCANOR</b><small>the sun</small></button></div>
      <div class="bvb-stage">
        <div class="mvbox" id="mvb"><div class="mvmsg">loading 3D model…</div><div class="mvtag">▶ Idle</div><div class="mvhint">my own low-poly models + animations</div></div>
        <div class="bvb-side">
          <p class="bvb-blurb"></p>
          <div class="bvb-list"></div>
          <div class="bvb-card" aria-live="polite"></div>
          <div class="bvb-anim">
            <button class="tbtn" id="mvpause">❚❚ pause</button>
            <div class="ctl"><label>speed <b id="spdv">1.0×</b></label><input type="range" id="spd" min="0.1" max="1.5" step="0.05" value="1" aria-label="Animation speed"></div>
            <div class="ctl"><label>frame <b id="scrv">0%</b></label><input type="range" id="scr" min="0" max="1" step="0.001" value="0" aria-label="Scrub the animation"></div>
          </div>
        </div>
      </div>
    </div></section>

  <section class="rwin rv" id="lab"><div class="rbar"><span>hit_feel_lab.exe</span><span class="dim">a playable toy model of the fixes in my combat notes</span></div>
    <div class="rbody">
      <div class="rhead"><h2>Feel the hit</h2><p>Hits used to feel like nothing: no pause on contact, attacks that blurred into each other, and a punch sound that waited on the network. Hit <b>STRIKE</b> (or press J / Space with the arena selected) and flip between my old settings and the fixed ones.</p></div>
      <div class="lab">
        <div style="display:grid;gap:8px;min-width:0">
          <div class="lab-cv" tabindex="0" aria-label="Combat arena: press J or Space to strike"><canvas></canvas><div class="lab-tip">click here, then J / Space · or tap</div></div>
          <div class="lab-act"><button class="tbtn strike">STRIKE</button><button class="tbtn" id="auto">▶ mash for me</button><button class="tbtn" id="mute">🔊 sound on</button></div>
          <div class="lab-read" id="read"></div>
        </div>
        <div class="lab-side">
          <div class="seg"><button class="tbtn" data-pre="old">⟲ Before (October)</button><button class="tbtn on" data-pre="new">✓ After the fix</button></div>
          <div class="ctl"><label>hit stop (jab) <b id="hsv"></b></label><input type="range" id="hs" min="0" max="150" step="5" aria-label="Hit stop"></div>
          <div class="ctl"><label>attack blend <b id="blv"></b></label><input type="range" id="bl" min="0.02" max="0.3" step="0.01" aria-label="Attack blend time"></div>
          <div class="ctl"><label>hit sound</label><div class="seg"><button class="tbtn" data-snd="instant">instant</button><button class="tbtn" data-snd="server">wait for server</button></div></div>
          <div class="ctl" id="pingc"><label>your ping <b id="pgv"></b></label><input type="range" id="pg" min="0" max="150" step="5" aria-label="Ping"></div>
          <div class="ctl"><label>input buffer</label><div class="seg"><button class="tbtn" data-buf="1">on (0.25 s)</button><button class="tbtn" data-buf="0">off</button></div></div>
          <div class="ctl"><label>screen shake</label><div class="seg"><button class="tbtn" data-shk="1">on</button><button class="tbtn" data-shk="0">off</button></div></div>
        </div>
      </div>
    </div></section>

  <section class="rwin rv" id="cine"><div class="rbar"><span>frame_by_frame.exe</span><span class="dim">real captures from the game · drag the slider to scrub</span></div>
    <div class="rbody">
      <div class="rhead"><h2>The big moves, frame by frame</h2><p class="cine-note"></p></div>
      <div class="cine-tabs">${CINE.map((c,i)=>`<button class="tbtn${i?'':' on'}" data-cine="${i}"><i class="${c.who}">${c.who==='m'?'MOB':'ESC'}</i>${c.name}</button>`).join('')}</div>
      <div id="flip"></div>
    </div></section>

  <section class="rv"><div class="stats">
    <div class="stat"><b data-n="90">0</b><span>animation clips I made</span></div>
    <div class="stat"><b data-n="18">0</b><span>special moves</span></div>
    <div class="stat"><b data-n="170">0</b><span>courtyard chunks in Mob's City Ball</span></div>
    <div class="stat"><b data-n="5">0</b><span>finisher films</span></div></div></section>

  <section class="rwin rv"><div class="rbar"><span>screenshots/</span><span class="dim">click to enlarge · arrow keys to browse</span></div>
    <div class="rbody"><div class="rgal">${GALLERY.map((g,i)=>`<button data-g="${i}" aria-label="Open screenshot: ${g[1]}"><img src="${src(g)}" alt="${g[1]}" loading="lazy"></button>`).join('')}</div></div></section>`;

  K.reveal(S,root);
  root.querySelectorAll('.stat b').forEach(b=>K.count(S,b,+b.dataset.n));
  let closeLb=null;
  root.querySelectorAll('.rgal button').forEach(b=>b.onclick=()=>{closeLb=K.lightbox(GALLERY.map(g=>[src(g),g[1]]),+b.dataset.g);});
  S.add(()=>closeLb&&closeLb());

  fighterSelect(S,root.querySelector('#sel'),A);
  hitLab(S,root.querySelector('#lab'));

  // flipbooks
  let fb=null; const flipEl=root.querySelector('#flip'), note=root.querySelector('.cine-note');
  const openCine=i=>{const c=CINE[i]; if(fb)fb.destroy(); note.textContent=c.note;
    root.querySelectorAll('[data-cine]').forEach(b=>b.classList.toggle('on',+b.dataset.cine===i));
    fb=K.flip(S,flipEl,{frames:Array.from({length:c.n},(_,k)=>`${A}flip/${c.id}/${String(k).padStart(2,'0')}.jpg`),caption:c.cap,fps:c.fps,label:c.name});};
  root.querySelectorAll('[data-cine]').forEach(b=>b.onclick=()=>{openCine(+b.dataset.cine);fb.play();});
  S.seen(root.querySelector('#cine'),()=>openCine(0),.01);
  S.add(()=>fb&&fb.destroy());

  return ()=>{S.dispose();K.sfx.stop();};
};

/* ---------- 3D fighter select ---------- */
function fighterSelect(S,el,A){
  const box=el.querySelector('#mvb'),msg=box.querySelector('.mvmsg'),tag=box.querySelector('.mvtag');
  const list=el.querySelector('.bvb-list'),card=el.querySelector('.bvb-card'),blurb=el.querySelector('.bvb-blurb');
  const spd=el.querySelector('#spd'),scr=el.querySelector('#scr'),pauseB=el.querySelector('#mvpause');
  let mv=null,cur='mob',move=null,paused=false;
  const showCard=m=>{card.innerHTML=`<div class="nm">${m.n}</div><div class="nums"><span>key: ${m.k}</span>${m.dmg?`<span>damage: ${m.dmg}</span>`:''}${m.cd?`<span>cooldown: ${m.cd}</span>`:''}</div><p>${m.d}</p>`;};
  const play=m=>{move=m; showCard(m); tag.textContent='▶ '+m.n;
    list.querySelectorAll('.bvb-move').forEach(b=>b.classList.toggle('on',b.dataset.a===m.a&&b.dataset.n===m.n));
    if(mv&&mv.loaded){mv.animationName=m.a; mv.currentTime=0; if(!paused)mv.play();}};
  const build=()=>{const F=FIGHTERS[cur]; el.style.setProperty('--c',F.c); box.style.setProperty('--c',F.c); blurb.textContent=F.blurb;
    list.innerHTML=F.groups.map(([g,ms])=>`<div class="bvb-group"><h3>${g}</h3><div class="bvb-moves">${ms.map(m=>`<button class="bvb-move" data-a="${m.a}" data-n="${m.n}"><kbd>${m.k}</kbd>${m.n}</button>`).join('')}</div></div>`).join('');
    const all=F.groups.flatMap(g=>g[1]);
    list.querySelectorAll('.bvb-move').forEach((b,i)=>b.onclick=()=>play(all[i]));
    showCard({n:F.name,k:'—',d:'Pick a move on the list to watch its animation. Drag the model to look around it, or slow it down to see every frame.'});
    move=null; tag.textContent='▶ Idle';};
  const load=()=>{if(!mv)return; msg.hidden=false; msg.textContent='loading 3D model…'; mv.src=A+FIGHTERS[cur].glb;};
  el.querySelectorAll('.bvb-tab').forEach(t=>t.onclick=()=>{if(t.dataset.c===cur)return; cur=t.dataset.c;
    el.querySelectorAll('.bvb-tab').forEach(x=>x.classList.toggle('on',x===t)); build(); load(); K.sfx.blip(cur==='mob'?520:330,.1,.08);});
  build();
  spd.oninput=()=>{el.querySelector('#spdv').textContent=(+spd.value).toFixed(1)+'×'; if(mv)mv.timeScale=+spd.value;};
  pauseB.onclick=()=>{paused=!paused; pauseB.textContent=paused?'▶ play':'❚❚ pause'; if(mv){paused?mv.pause():mv.play();}};
  scr.oninput=()=>{if(!mv||!mv.duration)return; if(!paused){paused=true;pauseB.textContent='▶ play';mv.pause();} mv.currentTime=+scr.value*mv.duration;};
  S.loop(el,()=>{if(mv&&mv.duration&&!paused){const f=(mv.currentTime%mv.duration)/mv.duration; scr.value=f; el.querySelector('#scrv').textContent=Math.round(f*100)+'%';}
    else if(mv&&mv.duration)el.querySelector('#scrv').textContent=Math.round(+scr.value*100)+'%';});
  S.seen(box,()=>K.mv().then(()=>{
    mv=document.createElement('model-viewer');
    Object.entries({'camera-controls':'','touch-action':'pan-y','disable-pan':'','auto-rotate':'','auto-rotate-delay':'4000','rotation-per-second':'18deg','interaction-prompt':'none',
      'shadow-intensity':'1.1','shadow-softness':'.8','exposure':'1.05','camera-orbit':'205deg 80deg auto','animation-crossfade-duration':'180','alt':'3D model of the selected fighter'}).forEach(([k,v])=>mv.setAttribute(k,v));
    S.on(mv,'load',()=>{msg.hidden=true; mv.timeScale=+spd.value; const names=mv.availableAnimations||[];
      const want=move&&names.includes(move.a)?move.a:(names.find(n=>n==='Idle')||names[0]); if(want){mv.animationName=want; paused?mv.pause():mv.play();}});
    S.on(mv,'error',()=>{msg.hidden=false;msg.textContent='The 3D model could not load here.';});
    box.prepend(mv); load();
  }).catch(()=>{msg.textContent='3D viewing needs WebGL, which this browser has turned off.';}),.05);
}

/* ---------- the hit-feel lab ---------- */
function hitLab(S,el){
  const W=860,H=330,G=250; // canvas size and ground line
  const cv=el.querySelector('canvas'),cw=el.querySelector('.lab-cv'),read=el.querySelector('#read');
  let c=K.fit(cv,W,H);
  const OLD={stop:0,blend:.25,snd:'server',ping:40,buf:0,shk:0}, NEW={stop:70,blend:.04,snd:'instant',ping:40,buf:1,shk:1};
  const P={...NEW};
  const STUN=.55, STARTUP=.10, ACTIVE=.06, RECOVER=.22, DMG=[5,5,6,6,8];
  const chainAt=()=>STARTUP+ACTIVE+.17+P.blend*1.2; // time before the next strike can start
  const mob={x:330,str:-1,t:-1,from:0,arm:0,hit:false,lastEnd:-9,armAtHit:1};
  const esc={x:520,vx:0,y:0,vy:0,stun:0,flash:0,lean:0};
  let freeze=0,shake=0,shakeT=0,combo=0,comboT=0,lastHitAt=-9,queued=false,clock=0,cam=0,auto=0,autoT=0,autoN=0;
  const sparks=[],pops=[],msgs=[],marks=[];
  const say=(t,col='#fff',big=false)=>{const old=msgs.find(m=>m.t===t);if(old){old.life=1.3;return;}msgs.push({t,col,big,life:1.3});if(msgs.length>2)msgs.shift();};
  // controls
  const $=s=>el.querySelector(s);
  const sync=()=>{
    $('#hs').value=P.stop; $('#hsv').textContent=P.stop?`${P.stop} ms → ${Math.round(Math.min(180,P.stop*8/5))} ms on the 5th`:'off';
    $('#bl').value=P.blend; $('#blv').textContent=P.blend.toFixed(2)+' s';
    $('#pg').value=P.ping; $('#pgv').textContent=P.ping+' ms'; $('#pingc').style.opacity=P.snd==='server'?1:.4;
    el.querySelectorAll('[data-snd]').forEach(b=>b.classList.toggle('on',b.dataset.snd===P.snd));
    el.querySelectorAll('[data-buf]').forEach(b=>b.classList.toggle('on',+b.dataset.buf===P.buf));
    el.querySelectorAll('[data-shk]').forEach(b=>b.classList.toggle('on',+b.dataset.shk===P.shk));
    const isOld=JSON.stringify(P)===JSON.stringify(OLD),isNew=JSON.stringify(P)===JSON.stringify(NEW);
    el.querySelectorAll('[data-pre]').forEach(b=>b.classList.toggle('on',(b.dataset.pre==='old'&&isOld)||(b.dataset.pre==='new'&&isNew)));
    const gap=chainAt(),ok=gap<STUN,delay=P.snd==='server'?Math.round(2000/30+P.ping):0;
    read.innerHTML=`<div>fastest time between hits <b>${gap.toFixed(2)} s</b> vs hitstun <b>${STUN} s</b> → ${ok?'<b style="color:#5be39a">hits chain into combos</b>':'<b style="color:#ff6a5a">they recover between every hit</b>'}</div>
      <div>you hear your hit <b>${delay} ms</b> after contact${delay?` (a server round trip at a 30 Hz tick ≈ 67 ms, plus ${P.ping} ms ping)`:' (played locally the frame the hitbox touches)'}</div>
      <div>last hit landed with the swing <b id="armv">${Math.round(mob.armAtHit*100)}%</b> of the way out${P.blend>.1?' (the long blend smears it)':''}</div>`;
  };
  $('#hs').oninput=e=>{P.stop=+e.target.value;sync();};
  $('#bl').oninput=e=>{P.blend=+e.target.value;sync();};
  $('#pg').oninput=e=>{P.ping=+e.target.value;sync();};
  el.querySelectorAll('[data-snd]').forEach(b=>b.onclick=()=>{P.snd=b.dataset.snd;sync();});
  el.querySelectorAll('[data-buf]').forEach(b=>b.onclick=()=>{P.buf=+b.dataset.buf;sync();});
  el.querySelectorAll('[data-shk]').forEach(b=>b.onclick=()=>{P.shk=+b.dataset.shk;sync();});
  el.querySelectorAll('[data-pre]').forEach(b=>b.onclick=()=>{Object.assign(P,b.dataset.pre==='old'?OLD:NEW);sync();say(b.dataset.pre==='old'?'OCTOBER BUILD':'FIXED BUILD',b.dataset.pre==='old'?'#ff9a6a':'#5be39a',true);});
  const muteB=$('#mute'); muteB.onclick=()=>{K.sfx.muted=!K.sfx.muted;muteB.textContent=K.sfx.muted?'🔇 sound off':'🔊 sound on';};
  const autoB=$('#auto'); autoB.onclick=()=>{auto=!auto;autoB.textContent=auto?'❚❚ stop mashing':'▶ mash for me';autoT=0;autoN=0;};
  sync();

  const armTarget=t=>t<STARTUP?t/STARTUP:t<STARTUP+ACTIVE?1:Math.max(0,1-(t-STARTUP-ACTIVE)/RECOVER);
  const start=()=>{mob.str=(clock-mob.lastEnd>.9||mob.str>=4)?0:mob.str+1; mob.from=mob.arm; mob.t=0; mob.hit=false; queued=false;};
  const input=()=>{
    K.sfx.get();
    if(mob.t<0||mob.t>=chainAt()){start();return;}
    if(P.buf&&(freeze>0||chainAt()-mob.t<=.25)){queued=true;return;} // presses during hit stop wait too
    say('INPUT DROPPED','#ff6a5a');
  };
  const doHit=()=>{
    const d=DMG[mob.str],fifth=mob.str===4; mob.armAtHit=mob.arm;
    const stillStunned=esc.stun>0;
    if(stillStunned)combo++; else{ if(combo>=2)say(`${combo}-HIT COMBO`,'#59e8ff',true); else if(clock-lastHitAt<1.2)say('DROPPED: they recovered first','#ff9a6a'); combo=1;}
    comboT=1.2; lastHitAt=clock;
    freeze=P.stop?Math.min(.18,P.stop/1000*d/5):0;
    esc.stun=fifth?1.3:STUN; esc.flash=1; esc.vx=fifth?430:150; if(fifth){esc.vy=-330;} esc.lean=1;
    const hx=esc.x-30,hy=G-86-esc.y;
    sparks.push({x:hx,y:hy,r:0,d,life:.32});
    pops.push({x:hx+10,y:hy-20,t:String(d),life:.9});
    if(P.shk){shake=4+d*.8;shakeT=.2;}
    const delay=P.snd==='server'?2000/30+P.ping:0;
    K.sfx.thump(.7+d/10,delay);
    const now=performance.now(); marks.push({t:now,k:'hit'},{t:now+delay,k:'snd'});
    const a=el.querySelector('#armv'); if(a)a.textContent=Math.round(mob.armAtHit*100)+'%';
  };
  S.on(cw,'pointerdown',e=>{e.preventDefault();cw.focus();input();});
  S.on(el.querySelector('.strike'),'click',input);
  S.on(cw,'keydown',e=>{if(e.key===' '||e.key==='j'||e.key==='J'||e.key==='f'||e.key==='F'||e.key==='Enter'){e.preventDefault();if(!e.repeat)input();}});
  S.on(window,'resize',()=>{c=K.fit(cv,W,H);});

  const step=dt=>{
    clock+=dt;
    for(const s of sparks){s.r+=dt*220;s.life-=dt;} for(const p of pops){p.y-=dt*50;p.life-=dt;} for(const m of msgs)m.life-=dt*.8;
    [sparks,pops,msgs].forEach(a=>{for(let i=a.length-1;i>=0;i--)if(a[i].life<=0)a.splice(i,1);});
    shakeT-=dt; if(comboT>0)comboT-=dt;
    if(freeze>0){freeze-=dt; return;}
    if(auto){autoT-=dt; if(autoT<=0&&esc.x-mob.x<180){input(); autoN++; autoT=autoN%5===0?1.2:.36;}}
    if(mob.t>=0){
      mob.t+=dt; const w=P.blend>0?Math.min(1,mob.t/P.blend):1; mob.arm=K.lerp(mob.from,armTarget(mob.t),w);
      if(!mob.hit&&mob.t>=STARTUP){mob.hit=true; if(esc.x-mob.x<175)doHit(); else say('WHIFF','#999');}
      if(queued&&mob.t>=chainAt())start();
      else if(mob.t>=STARTUP+ACTIVE+RECOVER+P.blend){mob.t=-1;mob.lastEnd=clock;}
    }else mob.arm=Math.max(0,mob.arm-dt*4);
    if(esc.x-mob.x>150)mob.x+=Math.min((mob.t<0?320:200)*dt,esc.x-mob.x-150); // he steps in after them
    esc.stun-=dt; esc.flash=Math.max(0,esc.flash-dt*5); esc.lean=Math.max(0,esc.lean-dt*(esc.stun>0?.6:3));
    esc.x+=esc.vx*dt; esc.vx*=Math.exp(-dt*(esc.y>0?1:7));
    if(esc.y>0||esc.vy<0){esc.vy+=900*dt; esc.y-=esc.vy*dt; if(esc.y<=0){esc.y=0; esc.vy=esc.vy>200?-esc.vy*.35:0; if(esc.vy<0)esc.vx*=.6;}}
    if(esc.stun<=0&&combo>0&&comboT<=0){if(combo>=2)say(`${combo}-HIT COMBO`,'#59e8ff',true);combo=0;}
    if(esc.stun<-.4&&esc.x-mob.x>230)esc.x-=dt*90;
  };

  const draw=()=>{
    cam=K.lerp(cam,(mob.x+esc.x)/2-W/2,.12);
    c.setTransform(c.getTransform().a,0,0,c.getTransform().d,0,0);
    const sx=shakeT>0?(Math.random()*2-1)*shake*(shakeT/.2):0, sy=shakeT>0?(Math.random()*2-1)*shake*.6*(shakeT/.2):0;
    // sky + arena
    const g=c.createLinearGradient(0,0,0,G); g.addColorStop(0,'#1b0d0a'); g.addColorStop(1,'#3a1a10'); c.fillStyle=g; c.fillRect(0,0,W,H);
    c.save(); c.translate(sx,sy);
    c.fillStyle='#2a140d'; for(let i=-2;i<12;i++){const x=((i*140-cam*.4)%1680+1680)%1680-200; c.fillRect(x,G-120,60,120); c.fillRect(x-8,G-128,76,12);} // ruined pillars (parallax)
    c.fillStyle='#24180f'; c.fillRect(0,G,W,H-G);
    c.strokeStyle='#3b2a1c'; c.lineWidth=1; for(let i=0;i<20;i++){const x=((i*60-cam)%1200+1200)%1200-120; c.beginPath(); c.moveTo(x,G); c.lineTo(x-40,H-48); c.stroke();}
    c.save(); c.translate(-cam,0);
    drawEsc(c,esc.x,G-esc.y,esc.lean,esc.flash,freeze>0);
    drawMob(c,mob.x,G,mob.arm,mob.t>=0&&mob.t>=STARTUP&&mob.t<STARTUP+ACTIVE+.08);
    for(const s of sparks){const a=s.life/.32; c.strokeStyle=`rgba(89,232,255,${a})`; c.lineWidth=3; c.beginPath(); c.arc(s.x,s.y,s.r*.5+6,0,7); c.stroke();
      c.strokeStyle=`rgba(255,143,210,${a})`; c.lineWidth=2; c.beginPath(); c.arc(s.x,s.y,s.r*.8+4,0,7); c.stroke();
      c.strokeStyle=`rgba(255,255,255,${a})`; c.lineWidth=2; for(let k=0;k<8;k++){const an=k*Math.PI/4+s.d; c.beginPath(); c.moveTo(s.x+Math.cos(an)*(8+s.r*.3),s.y+Math.sin(an)*(8+s.r*.3)); c.lineTo(s.x+Math.cos(an)*(14+s.r*(.5+s.d/20)),s.y+Math.sin(an)*(14+s.r*(.5+s.d/20))); c.stroke();}}
    c.textAlign='center'; for(const p of pops){c.fillStyle=`rgba(255,240,180,${Math.min(1,p.life*2)})`; c.font='28px VT323, monospace'; c.fillText(p.t,p.x,p.y);}
    c.restore(); c.restore();
    // HUD
    c.textAlign='left'; c.font='18px VT323, monospace';
    if(freeze>0){c.fillStyle='#fff'; c.fillText('HIT STOP',12,52);}
    if(combo>=2){c.textAlign='right'; c.fillStyle='#59e8ff'; c.font='46px VT323, monospace'; c.fillText(combo+' HITS',W-14,46); c.font='18px VT323, monospace'; c.fillStyle='#bff'; c.fillText('combo',W-14,64);}
    c.textAlign='center'; msgs.forEach((m,i)=>{c.globalAlpha=Math.min(1,m.life); c.fillStyle=m.col; c.font=(m.big?'40px':'26px')+' VT323, monospace'; c.fillText(m.t,W/2,92+i*42);}); c.globalAlpha=1;
    // contact vs sound timeline (last 1.2 s)
    const now=performance.now(),span=1200,ty=H-34;
    c.fillStyle='rgba(0,0,0,.55)'; c.fillRect(0,ty-12,W,46); c.fillStyle='#8a8a8a'; c.font='15px VT323, monospace'; c.textAlign='left'; c.fillText('▲ contact   ♪ you hear it   (last 1.2 s)',10,ty+28);
    c.strokeStyle='#444'; c.beginPath(); c.moveTo(0,ty+6); c.lineTo(W,ty+6); c.stroke();
    for(let i=marks.length-1;i>=0;i--){const m=marks[i],age=now-m.t; if(age>span){marks.splice(i,1);continue;} if(age<0)continue; const x=W-12-age/span*(W-24);
      c.textAlign='center'; c.font='20px VT323, monospace'; c.fillStyle=m.k==='hit'?'#fff':'#ffd23a'; c.fillText(m.k==='hit'?'▲':'♪',x,m.k==='hit'?ty+4:ty+22);}
  };
  S.loop(cw,dt=>{step(dt);draw();});
}

/* low-poly-ish 2D stand-ins drawn to match the game's characters */
function drawMob(c,x,gy,arm,burst){
  c.save(); c.translate(x,gy);
  if(arm>.3){c.shadowColor='#59e8ff'; c.shadowBlur=14*arm;}
  c.fillStyle='#0d0d12'; c.fillRect(-12,-36,10,36); c.fillRect(2,-36,10,36); // legs
  c.fillRect(-15,-80,30,46); // jacket
  c.fillStyle='#f2d4b0'; c.fillRect(-11,-104,24,24); // face
  c.fillStyle='#0d0d12'; c.fillRect(-13,-110,28,10); c.fillRect(-13,-104,7,14); // bowl cut
  c.fillStyle='#fff'; c.fillRect(-6,-82,12,4); // collar
  c.fillStyle='#e8c900'; for(let i=0;i<3;i++)c.fillRect(-1,-72+i*10,3,3); // buttons
  c.shadowBlur=0;
  const ex=10+arm*46, ey=-70-arm*6; // arm reaches out, palm open
  c.strokeStyle='#0d0d12'; c.lineWidth=10; c.lineCap='square'; c.beginPath(); c.moveTo(6,-74); c.lineTo(ex,ey); c.stroke();
  c.fillStyle='#f2d4b0'; c.fillRect(ex-2,ey-7,9,12);
  if(burst){c.strokeStyle='rgba(89,232,255,.8)'; c.lineWidth=2; c.beginPath(); c.arc(ex+8,ey-1,12+Math.random()*4,0,7); c.stroke();}
  c.restore();
}
function drawEsc(c,x,gy,lean,flash,frozen){
  const f=flash>.35, k=v=>f?'#fff':v; // a white silhouette on the frame he's hit
  c.save(); c.translate(x,gy); c.rotate(lean*.22);
  if(f){c.shadowColor='#fff'; c.shadowBlur=18;}
  c.fillStyle=k('#3f5a2c'); c.fillRect(-20,-48,17,48); c.fillRect(3,-48,17,48); // trousers
  c.fillStyle=k('#7a2a1a'); c.fillRect(-22,-54,44,7); // belt
  c.fillStyle=k('#d9a27a'); c.beginPath(); c.moveTo(-30,-118); c.lineTo(30,-118); c.lineTo(24,-54); c.lineTo(-24,-54); c.closePath(); c.fill(); // torso
  c.fillRect(-46,-118,16,52); c.fillRect(30,-118,16,52); c.fillRect(-14,-146,28,28); // arms, head
  c.shadowBlur=0;
  if(!f){
    c.strokeStyle='#a8714f'; c.lineWidth=2; c.beginPath(); c.moveTo(0,-112); c.lineTo(0,-60); for(let i=0;i<3;i++){c.moveTo(-14,-96+i*12); c.lineTo(14,-96+i*12);} c.stroke(); // abs
    c.fillStyle='#b22'; c.beginPath(); c.arc(-12,-104,4,0,7); c.fill(); // sigil
    c.fillStyle='#222'; c.fillRect(-10,-136,5,3); // eye
  }
  c.fillStyle=k('#6b4423'); c.fillRect(-16,-152,32,10); c.fillRect(8,-148,8,16); // hair
  c.restore();
}
})();
