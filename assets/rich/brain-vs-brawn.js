// Brain vs Brawn: 3D fighter select (full combos, keyboard control, the game's own animator speeds), a playable
// "feel the hit" lab, the big moves (60 fps recordings you can step through frame by frame) and a gallery.
(()=>{
'use strict';
const K=window.KIT;

/* ---------- animator speeds, read from the game's controllers (anything not listed plays at 1×) ---------- */
const SPD={
  mob:{Idle:1.5,Walk:1.5,'Strike 1':1.9167,'Strike 2':1.9167,'Strike 3':1.9167,'Strike 4':1.9167,'Strike 5':1.9167,Downslam:1.9167,
    Expel:.5,Pursuit:1/3,Upheaval:2/3,Boulder:2/3,'Light Hit 1':1.5,'Light Hit 2':1.5,'Rock Hurl':.4,'Crescent Throw':.5},
  esc:{Idle:1.5,Walk:1.5,'Fist 1':1.4744,'Fist 2':1.4744,'Fist 3':1.4744,'Fist 4':1.4103,Uppercut:1.4744,'Fifth Throw':1.5,'Fifth Slam':1.5,
    'Doom Leap':1.5,'Doom Dive':1.5,'Doom Bounce':1.5,'Doom Stomp':1.5,'Dash Strike':1.5,'The One':1.46,'Pride Flare':.75}};
const BLOCK={mob:['Barrier','Barrier Moving'],esc:['Block','Block Moving']};
// the only clips the game loops; everything else plays once and holds its last frame, like a Unity state with no exit
const LOOPS=new Set(['Idle','Walk','Barrier','Barrier Moving','Block','Block Moving']);

/* ---------- fighters: numbers come from the game's own animators and move scripts ----------
   a move plays `seq`, a list of steps:
     a        the clip
     t        seconds after it starts that the next punch can come out (the m1 cadence: 0.4 s Mob, 0.55 s Escanor)
     x        how far into the clip (0–1) the next step takes over
     exit     on the last step: how far into the clip it starts fading back to idle (default 0.94, punches 0.9)
     hold     a key held to stay on this step · holdFor: how long it's held when it plays on its own
     alt      the clip used instead when Space is held
     f        the crossfade into this step, in seconds (default: the fighter's own, from the game)
   parts are the same clips laid out one at a time: [label, clip, optional note] */
const MOB_M1=[{a:'Strike 1',t:.4,exit:.9},{a:'Strike 2',t:.4,exit:.9},{a:'Strike 3',t:.4,exit:.9},{a:'Strike 4',t:.4,exit:.9},{a:'Strike 5',alt:'Downslam',exit:.9}];
const ESC_M1=[{a:'Fist 1',t:.55,exit:.9},{a:'Fist 2',t:.55,exit:.9},{a:'Fist 3',t:.55,exit:.9},{a:'Fist 4',t:.55,exit:.9},{a:'Uppercut',x:.62},{a:'Fifth Throw',alt:'Fifth Slam',f:.08}];
const FIGHTERS={
  // fades from the game: m1 = into each punch, mv = into a move, blockIn / blockOut = raising and dropping the guard
  mob:{name:'Mob',sub:'the psychic',c:'#59e8ff',glb:'mob.glb?v=2',head:.27,fade:{m1:.05,mv:.05,blockIn:.075,blockOut:.25},
    blurb:"Never throws a punch. Every hit is force: bursts on the body, a slab of floor torn up like a laptop lid, grabs from across the arena. Falls at 80% gravity and glides his dashes.",
    keys:`<kbd>W A S D</kbd> walk <kbd>click</kbd> or <kbd>J</kbd> strike (keep pressing for the full string) <kbd>Space</kbd> jump, or hold it during hits 4–5 for the downslam <kbd>1</kbd> Expel <kbd>2</kbd> Pursuit, press again for the axe kick <kbd>3</kbd> Upheaval, press again for the boulder <kbd>4</kbd> Grasp <kbd>F</kbd> hold to raise the barrier <kbd>Q</kbd> dash strike`,
    groups:[
      ['M1 string',[
        {id:'m1',a:'Strike 1',k:'LMB / J',n:'Psychic strikes',dmg:'5 each',seq:MOB_M1,sp:'the downslam',
          parts:[['1','Strike 1'],['2','Strike 2'],['3','Strike 3'],['4','Strike 4',"Hit 4 yanks them in toward him."],['5','Strike 5',"The launcher: knocked out to wall distance, one bounce, down for 1.3 s, guard broken."],['5↓','Downslam',"Hold Space during hits 4–5 and the 5th slams them into the floor at his feet instead."]],
          d:"Force, not fists: every hit is a burst on the victim (a distortion bubble, aura cracks, a ring). The 5th launches them to wall distance, or, with Space held, slams them into the floor. A 7-second combo budget means you can hold someone, but never forever."}]],
      ['abilities',[
        {id:'expel',k:'1',n:'Expel',dmg:'15',cd:'8 s',seq:[{a:'Expel'}],d:"He draws force in, then it explodes out of him in every direction. Two bounces and a long roll out to Pursuit range. A wall in the way? Splat."},
        {id:'pursuit',k:'2',n:'Pursuit',dmg:'5 + 7 + 3',cd:'12 s',seq:[{a:'Pursuit'},{a:'Pursuit Pick Up'},{a:'Pursuit Throw'}],
          parts:[['flight','Pursuit'],['pick up','Pursuit Pick Up'],['throw','Pursuit Throw']],
          d:"Off the blocks at 42 u/s, grabs them by the head, rockets 16 u straight up, then throws them down along the camera."},
        {id:'axe',k:'2 again',n:'Axe kick',dmg:'8',seq:[{a:'Axe Kick'}],d:"Press 2 again while they're flying: he's beside them in a blink and an axe kick slams them into the floor."},
        {id:'upheaval',k:'3',n:'Upheaval',dmg:'10',cd:'14 s',seq:[{a:'Upheaval'}],d:"A 13 × 12 slab of floor tears up toward him in 0.16 s. Anyone standing on it is catapulted sky-high. The wall stays up as terrain for 15 s."},
        {id:'boulder',k:'3 again',n:'Boulder',dmg:'18 · 24 inside',seq:[{a:'Boulder'}],d:"The wall crushes into a faceted boulder, warps into his hand, and gets hurled wherever he's looking."},
        {id:'grasp',k:'4',n:'Grasp',dmg:'2 + 4 + 6',cd:'13 s',seq:[{a:'Grasp',holdFor:1.5},{a:'Grasp Fling'}],parts:[['grasp','Grasp'],['fling','Grasp Fling',"He holds them for 2 s with their head locked to his hand, then flings them wherever you aim."]],
          d:"A spinning star closes on whoever's near his crosshair, locks them in a bubble of his aura, rips them to his hand, then flings them wherever you aim."}]],
      ['defense & movement',[
        {id:'barrier',k:'F (hold)',n:'Barrier',seq:[{a:'Barrier'}],parts:[['standing','Barrier'],['moving','Barrier Moving']],d:"Blocking as a refracting pane. Raising it opens a 0.25 s window that bends projectiles around him and sends them back."},
        {id:'dash',k:'Q',n:'Dash strike',dmg:'6',cd:'4 s',seq:[{a:'Dash Strike'}],d:"A burst forward that glides into the stop and always ends in a palm strike. A combo starter."},
        {id:'jump',k:'Space',n:'Jump',seq:[{a:'Jump'}],d:"Floaty on purpose: he falls at 80% gravity."},
        {id:'walk',k:'WASD',n:'Walk',seq:[{a:'Walk'}],d:"His walk cycle."}]],
      ['getting hit',[
        {id:'lh1',k:'—',n:'Light hit 1',seq:[{a:'Light Hit 1'}],d:"M1s alternate between his two light flinches."},
        {id:'lh2',k:'—',n:'Light hit 2',seq:[{a:'Light Hit 2'}],d:"The other light flinch."},
        {id:'hh',k:'—',n:'Heavy hit',seq:[{a:'Heavy Hit'}],d:"For the dash strike and anything that does 8 or more."}]]]},
  esc:{name:'Escanor',sub:'the sun',c:'#ffab3d',glb:'escanor.glb?v=3',head:.1,fade:{m1:.06,mv:.06,blockIn:.05,blockOut:.08},
    blurb:"1.15× Mob's size and slower, but every hit is huge. Meteor landings, a charge you steer, and a sky that walks through the day as the match goes on.",
    keys:`<kbd>W A S D</kbd> walk <kbd>click</kbd> or <kbd>J</kbd> strike (keep pressing for the full string) <kbd>Space</kbd> jump, or hold it for the 5th-hit slam <kbd>1</kbd> hold to aim Lion's Toss, let go to land it (hold Space for the power bomb) <kbd>2</kbd> Judgement March <kbd>3</kbd> Doom Dive (all three slams) <kbd>4</kbd> Kneel <kbd>F</kbd> hold for Pride Guard <kbd>Q</kbd> dash strike <kbd>G</kbd> The One`,
    // CC BY 4.0: credit the author, link the source and license, and say what changed
    credit:`Rhitta, the axe: <a href="https://sketchfab.com/3d-models/escanor-axe-rhitta-cf3aa691439a46e98066d9a8e2aac7d6" target="_blank" rel="noopener">"Escanor Axe 'Rhitta'"</a> by <a href="https://sketchfab.com/yelcomaromsa" target="_blank" rel="noopener">Yelcom</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. I simplified it for the web and attached it to his hand.`,
    groups:[
      ['M1 string',[
        {id:'m1',k:'LMB / J',n:'Sunforged fists',dmg:'5 × 4, then 2 + 6',seq:ESC_M1,sp:'the slam',
          parts:[['1','Fist 1'],['2','Fist 2'],['3','Fist 3',"The third hit: Rhitta appears in his hand for a downward slash, then it's gone again."],['4','Fist 4'],['up','Uppercut',"The 5th starts with an uppercut (2, breaks guard)…"],['5','Fifth Throw',"…into an ankle grab, thrown down in front of him (+6)."],['5↓','Fifth Slam',"With Space held: both ankles, slammed straight down at his feet (+6)."]],
          d:"Same damage and reach as Mob's strikes, on a heavier 0.55 s cadence. The 5th is an uppercut into an ankle grab: thrown down in front of him, or slammed at his feet with Space held."}]],
      ['abilities',[
        {id:'toss',k:'1 (hold)',n:"Lion's Toss",dmg:'4 + 16',seq:[{a:'Toss Aim',hold:'1',holdFor:1.6},{a:'Toss Grab',x:.66,f:.05},{a:'Toss Throw',alt:'Power Bomb',f:.05,exit:.9}],sp:'the power bomb',
          parts:[['aim','Toss Aim',"Hold 1: his sun sigil burns onto the ground where you aim, and follows your aim for up to 4 s."],['grab','Toss Grab',"Let go: it charges for 1 s (Mob's chance to escape), then he comes down out of it like a meteor and grabs whoever's inside."],['throw','Toss Throw',"Lifted, spun and thrown 21 u (+6 into a wall)."],['power bomb','Power Bomb',"With Space held: heaves Mob overhead, launches him into the sky, chases him up, catches him by the torso and slams straight back down."]],
          d:"Hold 1 to aim his sun sigil, let go to land it. Whoever's still inside gets grabbed, then thrown 21 u, or, with Space held, power-bombed."},
        {id:'march',k:'2',n:'Judgement March',dmg:'45 raw · 20 in combo',seq:[{a:'Judgement March',x:.92},{a:'Power Bomb',f:.12}],parts:[['march','Judgement March'],['power bomb','Power Bomb',"The finish: the haymaker pops Mob up, holds him a beat, and the second impact sends him far. Then the power bomb."]],
          d:"A 1.25 s gear-up, then a 44-unit charge you steer with the camera. The haymaker comes out at the end (45 if they weren't already stunned), and it finishes in a power bomb."},
        {id:'doom',k:'3',n:'Doom Dive',dmg:'16 + 18',seq:[{a:'Doom Leap',x:.72},{a:'Doom Dive',x:.25},{a:'Doom Bounce',x:.55},{a:'Doom Stomp'}],
          parts:[['leap','Doom Leap',"A crouch, then a leap 40 u high and back."],['dive','Doom Dive',"Press again: a meteor slam back down (16)."],['bounce','Doom Bounce',"The first slam pops Mob up, right into the path of the second."],['stomp','Doom Stomp',"Press a third time: the second slam carries Mob into the floor (18)."]],
          d:"Three presses: a leap 40 u high and back, a meteor slam that pops Mob up, then a second slam that carries him into the floor."},
        {id:'kneel',k:'4',n:'Kneel',dmg:'8 + 22',seq:[{a:'Kneel',x:.85},{a:'Kneel Punch'}],parts:[['stomp','Kneel',"\"Kneel.\" A huge stomp cracks the floor open with molten sunlight and blasts Mob up to eye level…"],['punch','Kneel Punch',"…then a slow, huge punch with a sun swelling in his fist, for a ton of knockback."]],
          d:"\"Kneel.\" A huge stomp cracks the floor open with molten sunlight and blasts Mob up to eye level, then a slow, huge punch with a sun in his fist sends him flying."}]],
      ['defense & ultimate',[
        {id:'guard',k:'F (hold)',n:'Pride Guard',seq:[{a:'Block'}],parts:[['standing','Block'],['moving','Block Moving']],d:"His block, planted: blocked hits never move him. Time it right and it becomes Pride Catch."},
        {id:'catch',k:'F, timed',n:'Pride Catch',seq:[{a:'Pride Catch'}],d:"The counter. Raise the guard while the gold pip is lit and he catches the first strike: it does nothing, and the attacker staggers for 0.8 s. (Mob isn't in this viewer, so he's catching thin air.)"},
        {id:'dash',k:'Q',n:'Dash strike',seq:[{a:'Dash Strike',exit:.99}],d:"A burst forward that always ends in a strike. A combo starter."},
        {id:'one',k:'G',n:'The One',seq:[{a:'The One'}],d:"Needs a full bar. The sun swells to three times its size, he ignites, and a comet delivers Rhitta, his axe. 28 s of a whole second moveset."},
        {id:'jump',k:'Space',n:'Jump',seq:[{a:'Jump'}],d:"His jump."},
        {id:'walk',k:'WASD',n:'Walk',seq:[{a:'Walk'}],d:"His walk cycle, with Rhitta in hand."}]],
      ['getting hit',[
        {id:'lh1',k:'—',n:'Light hit 1',seq:[{a:'Light Hit 1'}],d:"M1s alternate between his two light flinches."},
        {id:'lh2',k:'—',n:'Light hit 2',seq:[{a:'Light Hit 2'}],d:"The other light flinch."},
        {id:'hh',k:'—',n:'Heavy hit',seq:[{a:'Heavy Hit'}],d:"His flinch when something big lands."},
        {id:'gb',k:'—',n:'Guard broken',seq:[{a:'Blocked'}],d:"When a guard-breaking hit smashes through Pride Guard."}]]]}
};
// keyboard: which move each key starts, and follow-ups (press the key again during or just after a move)
const KEYS={mob:{'1':'expel','2':'pursuit','3':'upheaval','4':'grasp',q:'dash',' ':'jump'},esc:{'1':'toss','2':'march','3':'doom','4':'kneel',q:'dash',g:'one',' ':'jump'}};
const FOLLOW={mob:{'2':['pursuit','axe'],'3':['upheaval','boulder']},esc:{}};
const LIVEKEYS=new Set(['w','a','s','d','j','f','q','g',' ','1','2','3','4']);
// animations that were made but didn't make the cut
const GRAVE={
  mob:[
    {n:'Psychic Sweep',seq:[{a:'Psychic Sweep'}],d:"v1's 1, the Clap: an up-and-forward fling. Expel replaced it."},
    {n:'Psychic Anchor',seq:[{a:'Psychic Anchor'}],d:"v1's R: slammed an airborne target down, harder the higher they were."},
    {n:'Self Anchor',seq:[{a:'Self Anchor'}],d:"R twice: he plunged himself out of the air instead."},
    {n:'Rock Hurl',seq:[{a:'Rock Hurl'}],d:"v1's 3: one thrown rock. Upheaval and its boulder took over."},
    {n:'Crescent Throw',seq:[{a:'Crescent Throw'}],d:"v1's 4: a disk that flew straight for 2 s, then homed in."},
    {n:'Old Kick Up',seq:[{a:'Old Kick Up'}],d:"From v1's 2, Kinetic Rush: dash, kick up, kick down."},
    {n:'Old Pursuit Throw',seq:[{a:'Old Pursuit Throw'}],d:"The first take on Pursuit's throw."},
    {n:'Knocked Out',seq:[{a:'Knocked Out'}],d:"Made, never used."}],
  esc:[
    {n:'Zenith',seq:[{a:'Zenith'}],d:"v1's 3: a 2 s planted charge, a leap to the target, a punch. Doom Dive replaced it."},
    {n:'Solar Point',seq:[{a:'Solar Point Hold',holdFor:1.4},{a:'Solar Point Fire',exit:.9}],d:"v1's 4: hop, hang in the air, aim, then fire a tiny shot that marked the target."},
    {n:'Cruel Sun → Pride Flare',seq:[{a:'Cruel Sun',holdFor:1.6},{a:'Pride Flare'}],d:"A sun held palm-up, then thrown. Retired in v2; the sun lives on in his finishers."},
    {n:'Old Toss Slam',seq:[{a:'Old Toss Slam'}],d:"Lion's Toss's first slam, the stand-in until the power bomb existed."},
    {n:'Old Judgement March',seq:[{a:'Old Judgement March'}],d:"The first version of the charge and haymaker."},
    {n:'Old Uppercut',seq:[{a:'Old Uppercut'}],d:"An earlier 5th hit."},
    {n:'Knocked Out',seq:[{a:'Knocked Out'}],d:"Made, never used."}]};

/* ---------- the big moves: 60 fps recordings of every ultimate move ---------- */
// k: the key that starts it. beats: [seconds into the recording, what's happening]. The game's own subtitles are burned into the video.
const CINE=[
  {vid:'mob-dismantle',who:'m',k:'1',name:'Dismantle',note:"He throws Escanor into the sky and grows a ring of stone pillars around him.",beats:[
    [0,"100% is already on: loose stones hang in the air around Mob."],
    [1.02,"Press 1. A cone on the floor shows what he's about to grab."],
    [1.4,"Escanor is launched straight up."],
    [1.75,"Six stone pillars, veined with violet light, burst out of the ground in a ring about 80 units across."],
    [2.3,"He's knocked from pillar to pillar 18 times, faster and faster. Every hit leaves a streak of light."],
    [5,"The ring has been closing in on him the whole time."],
    [6.97,"The pillars slam together on him…"],
    [7.29,"…and explode: 14 damage, on top of 1.4 for every pillar he hit."],
    [7.68,"He's blasted out of the sky and crashes down far away."],
    [8.2,"Back behind Mob, with Escanor in a heap ahead of him."]]},
  {vid:'mob-spikes',who:'m',k:'2',name:'Spikes',note:"A line of rock spikes you steer along the ground, and a second press that drops him onto one.",beats:[
    [0,"100% is on, and Escanor is straight ahead."],
    [1,"Press 2. Mob's palm hits the floor."],
    [1.4,"A glowing crack races out first, so there's a moment to get off the line. The player steers it with the mouse."],
    [1.8,"A spike comes up under Escanor. There can be five, each bigger than the last, from 6 damage up to 18."],
    [1.97,"It launches him high. While he's up there, pressing 2 again starts the follow-up."],
    [2.3,"Escanor is yanked back over the spike, and Mob blinks up beside him for an axe kick."],
    [2.72,"Impaled and pinned for 1.8 seconds. He takes the spike's damage again, plus 10."],
    [4.47,"He slides down off it and gets back up."]]},
  {vid:'mob-tempest',who:'m',k:'3',name:'Tempest',note:"Pull him in, kick him up, catch him in the air, then leave him in a tornado.",beats:[
    [0,"100% is on, and Escanor is straight ahead."],
    [1,"Press 3. A spinning star of light lands on the spot where Escanor stands. That's his warning."],
    [1.3,"A pull wave catches him and drags him over to Mob."],
    [1.57,"Mob kicks him. Impact frames…"],
    [1.8,"…and the kick wraps Escanor in a ball of spinning light…"],
    [2.5,"…that sends him spiraling straight up."],
    [2.75,"Now the player has control: 2 seconds of free flight to reach him."],
    [3.15,"Reached him. Mob slams him down into the floor, with impact frames as he lands."],
    [3.7,"A huge grey tornado comes up out of the crater, wrapped in ribbons of light."],
    [5.95,"Escanor is stuck in it for 5 seconds, taking 1.2 damage every quarter second."],
    [7.22,"The ??? over his head means ???% will hit him wherever he goes. Mob is free the whole time, which is long enough to charge it."],
    [8.7,"It bursts and flings him out."],
    [10.5,"He comes crashing down well away from Mob."]]},
  {vid:'mob-qqq',who:'m',k:'4',name:'100% → ???%',note:"Mob's whole ultimate: 100% switching on, then ???%, the finisher that ends it.",beats:[
    [0,"Before the ultimate, from behind Mob."],
    [1.6,"Mob starts going 100%. Close on his face while a counter climbs from 97%…"],
    [2.35,"…while a column of light comes down on him, with Escanor looking on."],
    [3.18,"The 100% card…"],
    [3.4,"…and it goes off. A dome of light throws Escanor back."],
    [4,"Control returns, with the floor cracked open around him. In 100%, all of his keys change, and 4 becomes ???%."],
    [5.75,"The recording cuts to the side and puts Escanor back in reach, since the shockwave threw him clear."],
    [6.6,"???%: three seconds of charging, rooted and easy to punish, while the world drains to black and white."],
    [9.15,"It lands, and the film starts."],
    [10.2,"He walks at Escanor out of the dark, a step closer every blink."],
    [12.24,"His white eyes fill the frame."],
    [12.97,"Escanor swings. Mob is gone."],
    [13.62,"Escanor's face, close. \"Forget it.\" comes from nowhere."],
    [15.82,"A bell, a white flash, and Escanor goes pale."],
    [17.22,"\"Enough of this.\" The camera drifts left, and there's Mob, right behind him."],
    [19.32,"The ???% card, glitching black and white."],
    [20.37,"Escanor turns to face him."],
    [21.52,"Mob alone in the frame for his speech. The subtitles are the game's own."],
    [32.97,"Escanor is bound…"],
    [33.65,"…and shot up past everything in the map."],
    [35.87,"The city rises after him and piles up into a ball of stone."],
    [38.05,"Control returns to Mob: aim at the floor and click."],
    [39.2,"The ball comes down on that spot, filmed from above and then from underneath."],
    [41.87,"It bursts with Escanor inside: 100 damage."],
    [44.1,"The color comes back. Mob collapses, spent, because ???% ends his 100%."]]},
  {vid:'mob-mindlock',who:'m',k:'R',name:'Mind Lock',note:"A counter: catch Escanor in the middle of a move and the move never happens.",beats:[
    [0,"100% is on. This one is filmed from the side, with Mob on the left."],
    [1.05,"Press R. Mob raises a hand, and a violet clock face spreads under Escanor. That's a 0.45 second warning."],
    [1.28,"Escanor is already starting a swing."],
    [1.47,"Caught in the middle of it. Impact frames…"],
    [1.6,"…and he's frozen solid inside a violet crystal."],
    [1.8,"Frozen copies of him slide out behind him, one by one."],
    [2.43,"He's held for 2 seconds. Landing it gives Mob 20% of his ultimate bar. If it gets blocked or he's hit first, it costs him 30%."],
    [3.35,"The copies fold back into him…"],
    [3.5,"…the crystal shatters…"],
    [3.9,"…and he finishes the swing, for nothing."]]},
  {vid:'escanor-superslash',who:'e',k:'1',name:'Super Slash',note:"A tiny hand gesture that cuts the whole world in two at chest height.",beats:[
    [0,"The One is already on, so he's alight. Mob is in front of him."],
    [1.03,"Press 1. A hair-thin line of light grows out from him, level, across the whole world."],
    [1.4,"Close on the hand that's doing it. This is the warning: jump the line, drop under it, or get behind him."],
    [1.91,"The cut. The picture goes flat, with his lion sigil behind Mob, then flips to negative."],
    [2.22,"Everything above the line slides and lifts, with a molten seam in the gap. 30 damage, and a guard does nothing."],
    [2.88,"Mob is thrown back through it."],
    [3.57,"The top half drops back into place, and a second impact runs out along the line."],
    [4,"Back behind Escanor while the last of the cut fades off the walls."]]},
  {vid:'escanor-eclipse',who:'e',k:'2',name:'Eclipse',note:"He jumps in front of the sun, and you pick where he lands.",beats:[
    [0,"The One is on. Mob is a long way off, on the right."],
    [1.05,"Press 2. He crouches…"],
    [1.33,"…and leaps 60 units straight up on a column of fire, into the sun."],
    [2.03,"The eclipse: he stops right in front of the sun, and the arena drops into shadow."],
    [2.5,"Looking straight down past him. The ring is where he'll land, and the player has up to 2.6 seconds to steer it."],
    [5.12,"The drop takes 0.28 seconds."],
    [5.42,"Impact frames, with his lion sigil behind him."],
    [5.62,"34 damage. It breaks a guard, and the crater is 24 units across."],
    [5.93,"The light comes back, and he's standing in the rubble."]]},
  {vid:'escanor-coronation',who:'e',k:'3',name:'Cruel Sun: Coronation',note:"He calls a second sun down out of the sky.",beats:[
    [0,"The One is on. Mob is a long way off, on the right."],
    [1.03,"Press 3. A gold ring on the floor shows where it's going to land, and only Escanor's player can see it."],
    [1.35,"He rises 40 units with one arm up, while a Cruel Sun forms far above him."],
    [2.45,"At the top he points at the spot. Fire whirls around him and the world goes dark."],
    [3.5,"The aim locks. The camera finds him high in the dark, beside the Cruel Sun."],
    [4.4,"Down on the floor, the ring has turned red. Now both players can see it."],
    [4.7,"The sun comes down on it. It's 32 units across."],
    [4.92,"Impact frames, with Mob in the lion's mouth."],
    [5.08,"40 damage to anyone within 22 units."],
    [5.4,"Mob goes up with the rubble, and Escanor drops back down on the left."],
    [5.9,"Back behind him, with the crater still burning."]]},
  {vid:'escanor-prominence',who:'e',k:'4',name:'The One → Final Prominence',note:"Escanor's whole ultimate: The One switching on, then the finisher, an 11 second film that plays on both players' screens.",beats:[
    [0,"Before the ultimate, from behind Escanor."],
    [1.65,"The One: a column of light, one arm up, and the sun swings overhead and swells."],
    [2.15,"He ignites. The card: 天上天下唯我独尊 / THE ONE."],
    [3.08,"Impact frames with his lion sigil, and the shockwave throws Mob back."],
    [3.57,"The sigil is burned into the floor, and Rhitta, his axe, is with him."],
    [4.35,"Control returns. He's The One for 28 seconds."],
    [6.1,"Final Prominence: 2.6 seconds of charging, rooted to the spot. Mob's specials could still stop it."],
    [8.87,"It's confirmed, and the film opens behind Mob."],
    [9.15,"Escanor leaves: a pillar of fire, straight up at the sun."],
    [9.95,"He reaches it, and it fills the frame."],
    [11.47,"He closes his hands on it. The sky goes black."],
    [12.25,"Seen from the floor, he drags it down out of the dark."],
    [13.45,"He lands holding it overhead, and the arena melts."],
    [14.28,"Mob's barrier comes up."],
    [14.87,"He brings the sun down on it. \"Who decided that?\""],
    [15.97,"The barrier shatters, and the white-out does 100 damage."],
    [16.55,"From far away: a dome of fire, a ring of light across the world, and a column into the dark."],
    [18.45,"A glowing glass crater where the courtyard was, with Escanor on its rim."],
    [20.45,"Control returns, at night. The One is over, and his fire burns out."]]},
  {vid:'escanor-ultimate',who:'e',k:'R',name:'The One: Ultimate',note:"He trades half of his own health for more time as The One.",beats:[
    [0,"The One is on, seen from behind."],
    [0.15,"The camera cuts round to watch him from the front."],
    [1.2,"Press R. He burns half of the health he has left, and flickers pale."],
    [1.6,"A pillar of fire, and a ring of it races out across the arena."],
    [2.2,"It refills 50% of the bar, and for the rest of The One he hits 15% harder."],
    [4,"He does it again. Each one gives half as much as the last."],
    [4.28,"Impact frames this time, with his lion sigil behind him."],
    [4.45,"Another pillar of fire lifts the stones around him."],
    [5.6,"It can never kill him. It can leave him one hit from dying with a full bar."]]}
];
// screenshots, full size in assets/bvb/shots/ and small copies for the grids in shots/t/
const GALLERY=[['01-final-prominence',"Final Prominence: Escanor brings the sun down on Mob's barrier"],['13-mob-100-rising','100%: a column of light comes down on Mob while Escanor looks on'],['15-the-one-ultimate',"The One: Ultimate: molten cracks across Escanor's skin"],['02-psychic-grasp','Grasp: the star closes on Escanor'],
  ['17-dismantle','Dismantle: Escanor knocked between the glowing pillars'],['16-coronation','Cruel Sun: Coronation: Escanor high in the sky beside the second sun'],['05-mind-lock','Mind Lock: the crystal shatters around Escanor on its clock face'],['06-eclipse','Eclipse: Escanor stops right in front of the sun'],
  ['20-tempest','Tempest: the tornado, wrapped in ribbons of light'],['19-super-slash','Super Slash: the cut runs across the whole arena, and Mob takes the hit'],['18-dismantle-burst','Dismantle: the pillars explode around Escanor'],['03-kneel',"Kneel: Escanor's stomp cracks the floor open with sunlight"],
  ['14-mob-100-burst','100%: the dome of light that goes off as it switches on'],['04-upside-down-mob','Mob, upside down in front of Escanor as the floor splits'],['07-mob-loses-control','Mob loses control'],['08-power-bomb','Power bomb: Escanor with Mob held overhead'],
  ['09-the-one','The One: Escanor alight, holding Rhitta, his axe'],['10-gameplay-impact-frame','Gameplay: an impact frame as a hit lands'],['11-title-screen','The title screen'],['12-character-select',"Choosing a fighter. Art by Ripley O'Neil"]];
const ART="Character select art by Ripley O'Neil.";

// The simple version of this page (Simple Mode, app.js): the same data with nothing to operate.
const bvbSimple=({BASE})=>{
  const A=BASE+'assets/bvb/';
  // the full ultimate (key 4) comes first and large, then the other four
  const vids=w=>`<div class="s-two">${CINE.filter(c=>c.who===w).sort((a,b)=>(b.k==='4')-(a.k==='4')).map(c=>`<figure${c.k==='4'?' class="big"':''}><video controls muted playsinline preload="none" poster="${A}vid/${c.vid}.jpg" src="${A}vid/${c.vid}.mp4" aria-label="${c.name}"></video><figcaption><b>${c.name}.</b> ${c.note}</figcaption></figure>`).join('')}</div>`;
  const val=(v,x)=>v.opts?v.opts.find(o=>o[0]===x)[1]:v.k==='shk'?(x?'on':'off'):v.fmt(x);
  const rows=VARS.filter(v=>!v.tog&&v.k!=='ping').map(v=>[v.n,v.tip||'',val(v,BEFORE[v.k]),val(v,AFTER[v.k])]);
  rows.push([VARS.filter(v=>v.tog).map(v=>v.n.replace('his ','')).join(', '),'','off','on']);
  const cap=s=>s[0].toUpperCase()+s.slice(1);
  const moves=f=>f.groups.filter(g=>g[0]==='M1 string'||g[0]==='abilities').flatMap(g=>g[1]).map(m=>`<li><b>${m.n}</b> (${m.k}). ${m.d}</li>`).join('');
  return `<h4>The ultimate moves</h4>
    <p>A full ultimate bar turns on a second set of moves: Mob's 100% or Escanor's The One. Here is every one of them, recorded in the game at 60 fps against a stand-in who doesn't fight back. The recordings have no sound.</p>
    <h5>Mob, at 100%</h5>${vids('m')}
    <h5>Escanor, as The One</h5>${vids('e')}
    <h4>The fighters</h4>
    ${['mob','esc'].map(k=>`<p><b>${FIGHTERS[k].name}, ${FIGHTERS[k].sub}.</b> ${FIGHTERS[k].blurb}</p>`).join('')}
    ${['mob','esc'].map(k=>`<details><summary>${FIGHTERS[k].name}'s regular moves</summary><ul>${moves(FIGHTERS[k])}</ul></details>`).join('')}
    <p>I made 90 animation clips for the game. ${GRAVE.mob.length+GRAVE.esc.length} of my animations were cut, replaced or never used.</p>
    <h4>Making hits feel solid</h4>
    <p>Hits used to feel like nothing. This is what I changed:</p>
    <table><thead><tr><th scope="col">Setting</th><th scope="col">Before</th><th scope="col">After</th></tr></thead>
      <tbody>${rows.map(([n,t,b,a])=>`<tr><th scope="row">${cap(n)}${t?`<small>${cap(t)}</small>`:''}</th><td>${b}</td><td>${a}</td></tr>`).join('')}</tbody></table>
    <h4>Screenshots</h4>
    <div class="s-gal">${GALLERY.map(([f,c])=>`<figure><a href="${A}shots/${f}.jpg" target="_blank" rel="noopener"><img src="${A}shots/t/${f}.jpg" alt="${c}" loading="lazy"></a><figcaption>${c}</figcaption></figure>`).join('')}</div>
    <p class="note">The low-poly models and animations are my own. ${ART} ${FIGHTERS.esc.credit}</p>`;
};

window.RICH['brain-vs-brawn']=(root,{BASE,p})=>{
  const S=K.scope(), A=BASE+'assets/bvb/';
  root.classList.add('bvb');
  const graveCol=c=>`<div class="grave-col ${c}"><h3>${FIGHTERS[c].name}</h3>${GRAVE[c].map((g,i)=>`<button class="grave-btn" data-gc="${c}" data-gi="${i}"><b>${g.n}</b><small>${g.d}</small></button>`).join('')}</div>`;
  root.innerHTML=`
  <section class="rwin rv" id="play"><div class="rbar"><span>brain_vs_brawn.exe</span><span class="dim">the real game, right here on the page</span></div>
    <div class="rbody">
      <div class="rhead"><h2>Play the game</h2><p>Fight the computer on Easy, Normal or Hard, or send a friend a join code and fight them online.</p></div>
      <div class="game"></div>
      <div class="game-foot"><p class="rnote"></p><button class="tbtn" hidden>■ stop the game</button><a class="tbtn" href="${p.play.url}" target="_blank" rel="noopener">open it on itch.io ↗</a></div>
    </div></section>

  <section class="rwin rv" id="sel"><div class="rbar"><span>select_fighter.exe</span><span class="dim">drag to spin · click a move to watch it · click the model to play with your keyboard</span></div>
    <div class="rbody">
      <div class="bvb-tabs"><button class="bvb-tab mob on" data-c="mob"><b>MOB</b><small>the psychic</small></button><div class="bvb-vs" aria-hidden="true">VS</div><button class="bvb-tab esc" data-c="esc"><b>ESCANOR</b><small>the sun</small></button></div>
      <div class="bvb-stage">
        <div class="bvb-view">
          <div class="mvbox" id="mvb" tabindex="0" aria-label="3D fighter. Click it, then use your keyboard to control him."><div class="mvmsg">loading 3D model…</div><div class="mvtag">▶ Idle</div>
            <div class="bvb-recent" aria-hidden="true"></div>
            <button class="bvb-space" hidden aria-pressed="false"></button>
            <div class="bvb-live">⌨ click the model to use your keyboard</div></div>
          <div class="bvb-keys"></div>
        </div>
        <div class="bvb-side">
          <p class="bvb-blurb"></p>
          <div class="bvb-list"></div>
          <div class="bvb-card" aria-live="polite"></div>
          <div class="bvb-anim">
            <button class="tbtn" id="mvpause">❚❚ pause</button>
            <div class="ctl"><label>slow it down <b id="spdv">1.0×</b></label><input type="range" id="spd" min="0.1" max="1.5" step="0.05" value="1" aria-label="Playback speed, on top of the game's own speed"></div>
            <div class="ctl"><label>frame <b id="scrv">0%</b></label><input type="range" id="frm" min="0" max="1" step="0.001" value="0" aria-label="Scrub the animation"></div>
          </div>
          <p class="bvb-credit"></p>
        </div>
      </div>
      <details class="bvb-grave"><summary>⚰ the animation graveyard: ${GRAVE.mob.length+GRAVE.esc.length} animations that didn't make the cut</summary>
        <p class="rnote">Animations I made that were cut, replaced in the v2 rework, or never used. Click one to raise it from the dead.</p>
        <div class="grave-cols">${graveCol('mob')}${graveCol('esc')}</div></details>
    </div></section>

  <section class="rwin rv" id="lab"><div class="rbar"><span>hit_feel_lab.exe</span><span class="dim">a playable toy model of the fixes in my combat notes</span></div>
    <div class="rbody">
      <div class="rhead"><h2>Feel the hit</h2><p>Hits used to feel like nothing. Hit <b>STRIKE</b> (or click the arena and press J or Space) and feel the old version first. Then switch to my fix and feel the difference.</p></div>
      <div class="lab-mode" role="group" aria-label="Which version to play">
        <button data-mode="before"><b>⟲ Before</b><small>how hits first felt</small></button>
        <button data-mode="after"><b>✓ After the fix</b><small>my changes, which you can tweak</small></button>
      </div>
      <div class="lab">
        <div style="display:grid;gap:8px;min-width:0">
          <div class="lab-cv" tabindex="0" aria-label="Combat arena: press J or Space to strike"><canvas></canvas><div class="lab-tip">click here, then J / Space · or tap</div></div>
          <div class="lab-act"><button class="tbtn strike">STRIKE</button><button class="tbtn" id="auto">▶ mash for me</button><button class="tbtn" id="mute">🔊 sound on</button></div>
          <div class="lab-read" id="read"></div>
          <dl class="lab-defs">
            <dt>INPUT DROPPED</dt><dd>You pressed while the last attack was still finishing, and the game threw the press away, so nothing came out.</dd>
            <dt>BUFFERED</dt><dd>You pressed a little early, but the game remembered it and started the next attack the moment it could.</dd>
            <dt>COMBO DROPPED</dt><dd>After every hit, Escanor is stunned for a moment (hitstun). It ran out before your next hit landed, so he recovered and the combo started over.</dd>
            <dt>HIT STOP</dt><dd>Both fighters freeze for a split second on contact (longer for bigger hits), so the hit reads as solid.</dd>
          </dl>
        </div>
        <div class="lab-side"><div class="lab-vars" id="vars"></div></div>
      </div>
    </div></section>

  <section class="rwin rv" id="cine"><div class="rbar"><span>frame_by_frame.exe</span><span class="dim">recorded in the game at 60 fps · drag to scrub · ‹ › steps one frame</span></div>
    <div class="rbody">
      <div class="rhead"><h2>The big moves, frame by frame</h2><p>A full ultimate bar turns on a second moveset: Mob's 100% or Escanor's The One. These are all ten of those moves, recorded in the game against a stand-in who doesn't fight back.</p></div>
      <div class="cine-tabs">${[['m','MOB','100%'],['e','ESCANOR','The One']].map(([w,n,u])=>`<div class="cine-row ${w}" role="group" aria-label="${n}, ${u}"><span><b>${n}</b> ${u}</span>${CINE.map((c,i)=>c.who===w?`<button class="tbtn" data-cine="${i}"><kbd>${c.k}</kbd>${c.name}</button>`:'').join('')}</div>`).join('')}</div>
      <p class="cine-note" aria-live="polite"></p>
      <div id="flip"></div>
    </div></section>

  <section class="rv"><div class="stats">
    <div class="stat"><b data-n="90">0</b><span>animation clips I made</span></div>
    <div class="stat"><b data-n="18">0</b><span>special moves</span></div>
    <div class="stat"><b data-n="170">0</b><span>chunks of courtyard in ???%'s ball of stone</span></div>
    <div class="stat"><b data-n="${CINE.length}">0</b><span>big moves to step through</span></div></div></section>

  <section class="rwin rv"><div class="rbar"><span>screenshots/</span><span class="dim">click to enlarge · arrow keys to browse</span></div>
    <div class="rbody"><div class="rgal">${GALLERY.map((g,i)=>`<button data-g="${i}" aria-label="Open screenshot: ${g[1]}"><img src="${A}shots/t/${g[0]}.jpg" alt="${g[1]}" loading="lazy"></button>`).join('')}</div><p class="bvb-credit" style="margin-top:8px">${ART}</p></div></section>`;

  K.reveal(S,root);
  root.querySelectorAll('.stat b').forEach(b=>K.count(S,b,+b.dataset.n));
  let closeLb=null;
  root.querySelectorAll('.rgal button').forEach(b=>b.onclick=()=>{closeLb=K.lightbox(GALLERY.map(g=>[`${A}shots/${g[0]}.jpg`,g[1]]),+b.dataset.g);});
  S.add(()=>closeLb&&closeLb());

  playGame(S,root.querySelector('#play'),A,p.play);
  fighterSelect(S,root.querySelector('#sel'),A);
  hitLab(S,root.querySelector('#lab'));

  // the big moves: one video scrubber, loaded with whichever move you pick
  let fb=null; const flipEl=root.querySelector('#flip'), note=root.querySelector('.cine-note');
  const openCine=i=>{const c=CINE[i]; if(fb)fb.destroy(); note.innerHTML=`<b>${c.name}.</b> ${c.note}`;
    root.querySelectorAll('[data-cine]').forEach(b=>{const on=+b.dataset.cine===i; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on);});
    fb=K.vid(S,flipEl,{src:`${A}vid/${c.vid}.mp4`,poster:`${A}vid/${c.vid}.jpg`,beats:c.beats,label:c.name});};
  root.querySelectorAll('[data-cine]').forEach(b=>b.onclick=()=>{openCine(+b.dataset.cine);fb.play();});
  S.seen(root.querySelector('#cine'),()=>openCine(0),.01);
  S.add(()=>fb&&fb.destroy());

  return ()=>{S.dispose();K.sfx.stop();};
};

window.RICH['brain-vs-brawn'].simple=bvbSimple;

/* ---------- the game itself ---------- */
// itch.io's own player for the game. It's a big download, so nothing loads until you press play.
function playGame(S,el,A,play){
  const box=el.querySelector('.game'), note=el.querySelector('.rnote'), stop=el.querySelector('.game-foot button');
  const touch=matchMedia('(pointer:coarse)').matches&&!matchMedia('(any-pointer:fine)').matches;
  const poster=()=>{
    box.innerHTML=`<img src="${A}shots/01-final-prominence.jpg" alt="Escanor brings the sun down on Mob's barrier">${touch?'<p>This one needs a keyboard and a mouse. Come back on a computer to play!</p>':'<button>▶ PLAY</button>'}`;
    box.classList.remove('on'); stop.hidden=true;
    note.textContent=touch?'':'You need a keyboard and a mouse, and Chrome or Edge works best. The first time, it downloads about 160 MB.';
    if(!touch)box.querySelector('button').onclick=start;
  };
  const start=()=>{
    const f=document.createElement('iframe');
    f.title='Brain vs Brawn, the game'; f.allow='autoplay; fullscreen; gamepad'; f.allowFullscreen=true; // the old attribute too, for older Safari (Chrome notes in the console that allow wins)
    f.src=`https://itch.io/embed-upload/${play.embed}?color=08060c`;
    box.replaceChildren(f); box.classList.add('on'); stop.hidden=false; f.focus();
    note.textContent="If it doesn't load here, open it on itch.io instead.";
    box.scrollIntoView({block:'center',behavior:K.reduce?'auto':'smooth'});
  };
  stop.onclick=()=>{poster(); box.querySelector('button').focus({preventScroll:true});};
  S.add(()=>box.replaceChildren()); // closing the page has to end the game too, or it keeps running with its sound on
  poster();
}

/* ---------- 3D fighter select ---------- */
const fx=v=>String(Math.round(v*100)/100);
// "Strike 1, Strike 2, Strike 3" -> "Strike 1–3"
const compress=ns=>{const out=[];for(const n of ns){const m=n.match(/^(.*) (\d)$/),l=out[out.length-1];
  if(m&&l&&l.p===m[1]&&+m[2]===l.b+1)l.b=+m[2]; else out.push(m?{p:m[1],a:+m[2],b:+m[2]}:{n});}
  return out.map(o=>o.n||(o.a===o.b?`${o.p} ${o.a}`:`${o.p} ${o.a}–${o.b}`)).join(', ');};

/* ---------- the animator ----------
   model-viewer only switches one clip at a time, and restarting a clip through it resets every clip's clock: the
   outgoing move snapped back to its first frame and the blend stuck, so the old move kept showing. So this drives
   model-viewer's own three.js mixer directly, the way Unity's animator works: each clip at its own speed, crossfades
   that start from whatever is blended right now (no pops), and one-shot clips that hold their last frame. */
const LOOP_ONCE=2200, LOOP_REPEAT=2201; // three.js loop modes
function rigOf(mv){
  const sym=Object.getOwnPropertySymbols(mv).find(s=>s.description==='scene'), sc=sym&&mv[sym];
  if(!sc||!sc.mixer||!sc.animationsByName)return null;
  const mixer=sc.mixer, clips=sc.animationsByName, pool=new Map(); let layers=[], main=null;
  // the mixer outlives each model and caches its bone links by name. Both fighters have bones called "Bone",
  // "Clavicle_L" and so on, so after a switch those tracks kept driving the previous fighter's (now invisible)
  // skeleton. Forget every cached link so this model's tracks bind to its own bones.
  mixer.stopAllAction(); mixer.uncacheRoot(mixer.getRoot());
  // model-viewer pauses its whole clock when any one-shot clip finishes (it expects to be playing just one);
  // here a finished clip simply holds its last frame, so the clock keeps running
  const ps=Object.getOwnPropertySymbols(mv).find(s=>s.description==='paused');
  if(ps&&!mixer.__bvbKeepTicking){mixer.__bvbKeepTicking=true; mixer.addEventListener('finished',()=>{mv[ps]=false;});}
  // two actions per clip, so a clip can restart while its previous copy is still fading out
  const actionFor=n=>{let p=pool.get(n); if(!p){const c=clips.get(n); if(!c)return null; p=[mixer.clipAction(c),mixer.clipAction(c.clone())]; pool.set(n,p);}
    return p.find(a=>!layers.some(l=>l.a===a))||p[0];};
  const R={
    has:n=>clips.has(n),
    get now(){return mixer.time;}, // game seconds: stops when paused, slows with the speed slider
    play(n,{fade=.1,loop=false,speed=1}={}){const a=actionFor(n); if(!a)return false; const t=mixer.time;
      layers=layers.filter(l=>l.a!==a);
      layers.forEach(l=>{l.w0=l.a.getEffectiveWeight(); l.w1=0; l.t0=t; l.d=fade;}); // everything else fades out from where it is
      a.reset(); a.setLoop(loop?LOOP_REPEAT:LOOP_ONCE,Infinity); a.clampWhenFinished=true; a.timeScale=speed;
      a.setEffectiveWeight(fade>0?0:1); a.play();
      layers.push({a,w0:fade>0?0:1,w1:1,t0:t,d:fade}); main={n,a,loop}; R.tick(); return true;},
    tick(){const t=mixer.time; layers=layers.filter(l=>{const k=l.d>0?K.clamp((t-l.t0)/l.d,0,1):1; l.a.setEffectiveWeight(l.w0+(l.w1-l.w0)*k);
      if(k>=1&&l.w1===0){l.a.stop(); return false;} return true;});},
    frac(){if(!main)return 0; const d=main.a.getClip().duration; return d?K.clamp(main.a.time/d,0,1):0;},
    seek(f){if(!main)return; layers.forEach(l=>{if(l.a!==main.a)l.a.stop();}); layers=layers.filter(l=>l.a===main.a);
      if(layers[0])layers[0].w0=layers[0].w1=1; main.a.setEffectiveWeight(1); main.a.paused=false; main.a.time=f*main.a.getClip().duration*(main.loop?.999:1);},
    rate(r){mixer.timeScale=r;},
    // where the body is across the clip playing now (sampled over its whole loop, since idles sway), from its
    // bones (skipping any named in `skip`), in the model's own coordinates, which is what camera-target uses.
    // Measured in the target's local space: auto-rotate spins the whole scene, so world positions depend on
    // how far it has turned (measuring in world space made the framing drift further with every swap).
    body(skip){if(!main)return null; const T=sc.target, V=T.position.constructor, lo=new V(1e9,1e9,1e9), hi=new V(-1e9,-1e9,-1e9), sum=new V(), p=new V(), a=main.a, d=a.getClip().duration, t0=a.time; let n=0;
      for(let k=0;k<8;k++){a.time=d*k/8; mixer.update(0); T.updateWorldMatrix(true,false);
        sc.traverse(o=>{if(o.isBone&&!skip.has(o.name)){o.getWorldPosition(p); T.worldToLocal(p); lo.min(p); hi.max(p); sum.add(p); n++;}});}
      a.time=t0; mixer.update(0);
      if(!n)return null; sum.multiplyScalar(1/n); return {x:sum.x,y:(lo.y+hi.y)/2,z:sum.z,h:hi.y-lo.y};},
    clear(){mixer.stopAllAction(); layers=[]; main=null;}
  };
  return R;
}

function fighterSelect(S,el,A){
  const box=el.querySelector('#mvb'),msg=box.querySelector('.mvmsg'),tag=box.querySelector('.mvtag'),pill=box.querySelector('.bvb-space');
  const recentEl=box.querySelector('.bvb-recent'),liveEl=box.querySelector('.bvb-live');
  const list=el.querySelector('.bvb-list'),card=el.querySelector('.bvb-card'),blurb=el.querySelector('.bvb-blurb'),legend=el.querySelector('.bvb-keys'),credit=el.querySelector('.bvb-credit');
  const spd=el.querySelector('#spd'),scr=el.querySelector('#frm'),pauseB=el.querySelector('#mvpause');
  let mv=null,rig=null,cur='mob',paused=false,user=1,act=null,base=null,live=false,spaceLatch=false,pending=null,recent=[],clock=0;
  let m1Next=0,chainEnd=-9,lastMove=null,lastEnd=-9; // the m1 chain's memory, and the window for follow-ups
  const keys=new Set();
  const F=()=>FIGHTERS[cur], all=()=>F().groups.flatMap(g=>g[1]);
  const moveById=id=>all().find(m=>m.id===id);
  const sp=a=>SPD[cur][a]||1;
  const now=()=>rig?rig.now:0;
  const spaceOn=()=>keys.has(' ')||spaceLatch;
  const clipsOf=m=>[...new Set(m.seq.flatMap(s=>s.alt?[s.a,s.alt]:[s.a]).concat((m.parts||[]).map(p=>p[1])))];
  const speedList=clips=>{const g=new Map(); clips.forEach(c=>{const v=fx(sp(c)); g.set(v,[...(g.get(v)||[]),c]);});
    return 'speed in the game: '+[...g].map(([v,cs])=>`${compress(cs)} <b>${v}×</b>`).join(' · ');};
  const clip=(a,fade)=>rig&&rig.play(a,{fade,loop:LOOPS.has(a),speed:sp(a)});

  /* the sequence engine. act.mode: 'demo' (picked from the list: repeats after a beat of idle) or 'key' (your keyboard) */
  const startStep=()=>{const s=act.seq[act.i]; act.clip=s.alt&&spaceOn()?s.alt:s.a; act.t0=now(); act.go=false; act.stopped=false;
    clip(act.clip,s.f??(act.move.id==='m1'?F().fade.m1:F().fade.mv)); paint();};
  const run=(move,seq,mode,i=0,part=null)=>{if(!rig){act=null;return;}
    act={move,seq,mode,i,part,phase:'step',next:null,forever:seq.length===1&&LOOPS.has(seq[0].a)}; startStep();};
  const finish=()=>{lastMove=act.move.id; lastEnd=now(); if(act.move.id==='m1'&&act.i===act.seq.length-1)m1Next=act.seq.length;
    if(act.next){const n=act.next; act.next=null; act.move=n; act.seq=n.seq; act.i=0; startStep(); return;} // a follow-up you pressed during the move
    clip('Idle',.12); base='Idle'; // the game: every move fades back to idle over 0.12 s
    if(act.mode==='demo'){act.phase='rest'; act.t0=now(); act.clip=null;} else act=null;
    paint();};
  const advance=()=>{if(act.i<act.seq.length-1){act.i++; startStep();} else finish();};
  const step=()=>{const el=now()-act.t0;
    if(act.phase==='rest'){if(el>=.8){act.phase='step'; act.i=0; startStep();} return;}
    if(act.forever)return;
    const s=act.seq[act.i], more=act.i<act.seq.length-1;
    if(s.hold&&act.mode==='key'){if((!keys.has(s.hold)&&el>=.3)||el>=4)advance(); return;}
    if(s.holdFor!=null){if(el>=s.holdFor)advance(); return;}
    if(s.t!=null&&!act.stopped&&el>=s.t){
      // the chain point: from the list it always continues; on your keyboard it continues if J is held or you pressed during this swing
      chainEnd=now(); m1Next=act.i+1;
      if(more&&(act.mode==='demo'||keys.has('j')||act.go)){advance(); return;}
      act.stopped=true;}
    const f=rig.frac();
    if(s.t!=null&&!act.stopped)return; // a punch waits for its chain point
    if(more&&!act.stopped){if(f>=(s.x??.94))advance(); return;} // the next step takes over
    if(f>=(s.exit??.94))finish();}; // the last step (or a punch you stopped on) fades back to idle

  /* what's on screen */
  const paint=()=>{
    const a=act&&act.clip||(!act||act.phase==='rest'?base:null)||'Idle';
    tag.textContent=act&&act.phase==='rest'?`▶ ${act.part||act.move.n} · again in a moment`:`▶ ${a} · ${fx(sp(a))}× game speed${user!==1?` · ${fx(sp(a)*user)}× here`:''}`;
    const showSp=act&&act.seq.some(s=>s.alt);
    pill.hidden=!showSp;
    if(showSp){pill.innerHTML=`${spaceOn()?'✓ holding':'hold'} <kbd>Space</kbd> for ${act.move.sp}`; pill.classList.toggle('on',spaceOn()); pill.setAttribute('aria-pressed',String(spaceLatch));}
    const ms=all();
    list.querySelectorAll('.bvb-move').forEach(b=>{const m=ms[+b.dataset.i]; b.classList.toggle('on',!!act&&act.move===m&&!act.part);});
    list.querySelectorAll('.bvb-chip').forEach(b=>{const m=ms[+b.dataset.i],p=m.parts[+b.dataset.p]; b.classList.toggle('on',!!act&&act.move===m&&act.part===p[1]);});
    el.querySelectorAll('.grave-btn').forEach(b=>b.classList.toggle('on',!!act&&act.move===GRAVE[b.dataset.gc][+b.dataset.gi]));};
  const showCard=(m,j)=>{const p=j!=null&&m.parts[j];
    card.innerHTML=`<div class="nm">${m.n}${p?` <small>· ${p[0]}</small>`:''}</div><div class="nums">${m.k?`<span>key: ${m.k}</span>`:''}${m.dmg?`<span>damage: ${m.dmg}</span>`:''}${m.cd?`<span>cooldown: ${m.cd}</span>`:''}${m.grave?'<span>cut from the game</span>':''}</div><p>${p&&p[2]?p[2]:m.d}</p><div class="spdl">${speedList(p?[p[1]]:clipsOf(m))}</div>`;};

  const build=()=>{const f=F(); el.style.setProperty('--c',f.c); box.style.setProperty('--c',f.c); blurb.textContent=f.blurb; legend.innerHTML=f.keys;
    credit.innerHTML='My own low-poly models and animations.'+(f.credit?' '+f.credit:'');
    const ms=all();
    list.innerHTML=f.groups.map(([g,gm])=>`<div class="bvb-group"><h3>${g}</h3><div class="bvb-moves">${gm.map(m=>{const i=ms.indexOf(m);
      return `<div class="bvb-mrow"><button class="bvb-move" data-i="${i}"><kbd>${m.k}</kbd>${m.n}</button>${m.parts?`<span class="bvb-chips" role="group" aria-label="${m.n}, one part at a time">${m.parts.map((p,j)=>`<button class="bvb-chip" data-i="${i}" data-p="${j}" aria-label="${p[1]}">${p[0]}</button>`).join('')}</span>`:''}</div>`;}).join('')}</div></div>`).join('');
    list.querySelectorAll('.bvb-move').forEach(b=>b.onclick=()=>{const m=ms[+b.dataset.i]; showCard(m); run(m,m.seq,'demo');});
    list.querySelectorAll('.bvb-chip').forEach(b=>b.onclick=()=>{const m=ms[+b.dataset.i],j=+b.dataset.p,p=m.parts[j],st=m.seq.find(s=>s.a===p[1]||s.alt===p[1]);
      showCard(m,j); run(m,[{a:p[1],exit:st&&st.exit}],'demo',0,p[1]);});
    card.innerHTML=`<div class="nm">${f.name}</div><p>Pick a move to watch it. Moves with parts play the whole thing, and the small buttons next to them show each part on its own. Or click the model and play him with your keyboard.</p>`;
    act=null; base=null; paint();};
  // the viewer stays hidden from here until the new fighter is posed and framed: model-viewer draws a new model
  // for a moment with the old camera, and Mob's camera is so close that Escanor flashed up huge
  const load=()=>{if(!mv)return; rig=null; mv.classList.add('swap'); msg.hidden=false; msg.textContent='loading 3D model…'; mv.src=A+F().glb;};
  const reveal=r=>mv.updateComplete.then(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{if(rig===r){mv.classList.remove('swap'); msg.hidden=true;}})));
  const pick=c=>{if(c===cur)return; cur=c; el.querySelectorAll('.bvb-tab').forEach(x=>x.classList.toggle('on',x.dataset.c===c)); build(); load(); K.sfx.blip(cur==='mob'?520:330,.1,.08);};
  el.querySelectorAll('.bvb-tab').forEach(t=>t.onclick=()=>pick(t.dataset.c));
  // the graveyard can switch fighters, so the move waits for the model
  el.querySelectorAll('.grave-btn').forEach(b=>b.onclick=()=>{const c=b.dataset.gc,g=GRAVE[c][+b.dataset.gi];
    const go=()=>{showCard({...g,grave:true}); run(g,g.seq,'demo');};
    if(c!==cur||!rig){pick(c); pending=go;} else go();});
  build();

  /* controls */
  spd.oninput=()=>{user=+spd.value; el.querySelector('#spdv').textContent=user.toFixed(2).replace(/0$/,'')+'×'; if(rig&&!paused)rig.rate(user); paint();};
  pauseB.onclick=()=>{paused=!paused; pauseB.textContent=paused?'▶ play':'❚❚ pause'; if(rig)rig.rate(paused?0:user);};
  scr.oninput=()=>{if(!rig)return; if(!paused){paused=true; pauseB.textContent='▶ play'; rig.rate(0);} rig.seek(+scr.value);};
  pill.onclick=e=>{e.stopPropagation(); spaceLatch=!spaceLatch; paint();};

  /* keyboard + click control while the viewer has focus */
  const showKey=k=>{recent.push({k:k===' '?'Space':k==='click'?'click':k.toUpperCase(),t:clock}); if(recent.length>6)recent.shift();
    recentEl.innerHTML=recent.map(r=>`<kbd>${r.k}</kbd>`).join('');};
  const setLive=v=>{if(live===v)return; live=v; box.classList.toggle('live',v); if(!v){keys.clear(); spaceLatch=false;}
    liveEl.textContent=v?'● LIVE · your keys drive him':'⌨ click the model to use your keyboard';
    if(mv){if(v)mv.removeAttribute('auto-rotate'); else mv.setAttribute('auto-rotate','');} paint();};
  S.on(box,'focusin',()=>setLive(true));
  S.on(box,'focusout',e=>{if(!box.contains(e.relatedTarget))setLive(false);});
  S.on(window,'blur',()=>{keys.clear(); paint();});
  // the game's m1: a press during a swing continues the chain at its chain point; a press after it stopped
  // throws the next punch right away; within 0.75 s of stopping it picks up where it left off, later it restarts
  const m1=()=>{const m=moveById('m1');
    if(act&&act.move.id==='m1'){if(!act.stopped){act.go=true; return;} if(act.i<act.seq.length-1){act.i++; startStep();} return;}
    if(act)return; // a move owns the body until it's finished
    run(m,m.seq,'key',now()-chainEnd<=.75&&m1Next<m.seq.length?m1Next:0);};
  const altPlaying=()=>!!act&&act.seq.some(s=>s.alt);
  // Space pressed while a move on repeat is early in the step that has a Space version: switch to it now, not next time round
  const swapToAlt=()=>{if(!act||act.mode!=='demo'||act.phase!=='step'||!rig)return; const s=act.seq[act.i];
    if(s.alt&&act.clip===s.a&&rig.frac()<.5)startStep();};
  const press=k=>{
    if(k===' '&&act&&(act.mode==='key'||altPlaying())){swapToAlt(); return;} // Space is the modifier while a move plays
    if(act&&act.mode==='demo'){act=null; base=null;} // your keys take over from the move on repeat
    if(k==='j'){m1(); return;}
    const fol=FOLLOW[cur][k];
    if(fol){const [from,to]=fol, m=moveById(to);
      if(act&&act.move.id===from){act.next=m; return;}
      if(!act&&lastMove===from&&now()-lastEnd<3){run(m,m.seq,'key'); return;}}
    const id=KEYS[cur][k]; if(!id)return;
    if(act&&act.move.id!=='m1')return; // one move at a time; a move can cut a punch short, like the game
    const m=moveById(id); run(m,m.seq,'key');};
  S.on(box,'keydown',e=>{if(!live||e.ctrlKey||e.metaKey||e.altKey)return; const k=e.key.toLowerCase(); if(!LIVEKEYS.has(k))return;
    e.preventDefault(); if(e.repeat)return; keys.add(k); showKey(k); if(rig)press(k); paint();});
  S.on(box,'keyup',e=>{keys.delete(e.key.toLowerCase()); paint();});
  // the Space version works without clicking into the viewer: while a move that has one is playing and the viewer is
  // on screen, holding Space anywhere on the page (outside a text box) holds it, instead of scrolling the page
  const typing=t=>!!t&&(t.isContentEditable||t.tagName==='TEXTAREA'||t.tagName==='SELECT'||(t.tagName==='INPUT'&&!/^(range|button)$/.test(t.type)));
  const onScreen=()=>{const r=box.getBoundingClientRect(); return r.bottom>40&&r.top<innerHeight-40;};
  S.on(window,'keydown',e=>{if(e.key!==' '||live||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||typing(e.target)||!altPlaying()||!onScreen())return;
    e.preventDefault(); if(e.repeat)return; keys.add(' '); showKey(' '); swapToAlt(); paint();});
  // preventing the keyup too stops a focused button (the move you just clicked) from being pressed again by Space
  S.on(window,'keyup',e=>{if(e.key!==' '||live||!keys.has(' '))return; e.preventDefault(); keys.delete(' '); paint();});
  // a click on the model (not a drag) is an m1, once you're already in
  let pd=null;
  S.on(box,'pointerdown',e=>{pd={x:e.clientX,y:e.clientY,t:performance.now(),live};},true);
  S.on(box,'pointerup',e=>{if(!pd)return; const ok=pd.live&&Math.hypot(e.clientX-pd.x,e.clientY-pd.y)<6&&performance.now()-pd.t<350; pd=null;
    if(ok&&!pill.contains(e.target)&&rig){if(act&&act.mode==='demo'){act=null;base=null;} showKey('click'); m1(); paint();}},true);

  /* every frame */
  S.loop(el,dt=>{clock+=dt;
    if(recent.length&&clock-recent[0].t>2.5){recent.shift(); recentEl.innerHTML=recent.map(r=>`<kbd>${r.k}</kbd>`).join('');}
    if(!rig)return;
    rig.tick();
    if(!paused){const f=rig.frac(); scr.value=f;}
    el.querySelector('#scrv').textContent=Math.round(+scr.value*100)+'%';
    if(paused)return;
    if(act)step();
    if(!act){
      const walk=live&&['w','a','s','d'].some(k=>keys.has(k)), block=live&&keys.has('f'), B=BLOCK[cur], fd=F().fade;
      const want=block?B[walk?1:0]:walk?'Walk':'Idle';
      if(want!==base){clip(want,B.includes(want)?(B.includes(base)?.15:fd.blockIn):B.includes(base)?fd.blockOut:.25); base=want; paint();} // the game: idle and walk blend over 0.25 s
    }});

  S.seen(box,()=>K.mv().then(()=>{
    mv=document.createElement('model-viewer');
    Object.entries({'camera-controls':'','touch-action':'pan-y','disable-pan':'','auto-rotate':'','auto-rotate-delay':'4000','rotation-per-second':'18deg','interaction-prompt':'none',
      'shadow-intensity':'1.1','shadow-softness':'.8','exposure':'1.05','camera-orbit':'205deg 80deg auto','animation-name':'Idle','animation-crossfade-duration':'0','alt':'3D model of the selected fighter'}).forEach(([k,v])=>mv.setAttribute(k,v));
    if(live)mv.removeAttribute('auto-rotate');
    S.on(mv,'load',()=>{
      mv.play(); // unpauses model-viewer's clock once; from here on the rig drives the mixer
      rig=rigOf(mv);
      if(!rig){mv.classList.remove('swap'); msg.hidden=false; msg.textContent='This browser could not play the animations.'; return;}
      rig.clear(); act=null; base='Idle'; clip('Idle',0); rig.rate(paused?0:user);
      // model-viewer frames a model from its unanimated rest pose. Escanor's (axe included) sits off to one side,
      // so the camera orbited a point beside him. Frame both fighters on their idle pose instead, at the same
      // distance-to-height ratio. head: how far the head sticks up above the top bone, as a share of the skeleton's height.
      const b=rig.body(new Set(['Rhitta']));
      if(b&&b.h>0){const o=mv.getCameraOrbit(), hd=b.h*F().head, h=b.h+hd; mv.minCameraOrbit=`auto auto ${h*1.1}m`; mv.maxCameraOrbit=`auto auto ${h*5.5}m`;
        mv.cameraTarget=`${b.x}m ${b.y+hd/2}m ${b.z}m`; mv.cameraOrbit=`${o.theta}rad ${o.phi}rad ${h*2.5}m`; mv.jumpCameraToGoal();}
      reveal(rig);
      paint(); if(pending){const p=pending; pending=null; p();}});
    S.on(mv,'error',()=>{msg.hidden=false;msg.textContent='The 3D model could not load here.';});
    box.prepend(mv); load();
  }).catch(()=>{msg.textContent='3D viewing needs WebGL, which this browser has turned off.';}),.05);
}

/* ---------- the hit-feel lab ---------- */
// BEFORE is how hits first felt; AFTER is the fix from my combat notes (and what Reset brings back)
const BEFORE={stop:0,blend:.25,stun:.5,buf:0,snd:'off',ping:40,shk:0,vfx:0,flash:0,react:0,dmg:0,cnt:0};
const AFTER={stop:70,blend:.04,stun:.55,buf:.25,snd:'instant',ping:40,shk:1,vfx:1,flash:1,react:1,dmg:1,cnt:1};
const VARS=[
  {k:'stop',n:'hit stop',min:0,max:150,step:5,fmt:v=>v?`${v} ms`:'off',tip:'the freeze on contact (longer for bigger hits, up to 180 ms)'},
  {k:'blend',n:'attack blend',min:.02,max:.3,step:.01,fmt:v=>v.toFixed(2)+' s',tip:'how long one attack animation fades into the next'},
  {k:'stun',n:'hitstun',min:.3,max:.8,step:.05,fmt:v=>v.toFixed(2)+' s',tip:"how long the other fighter can't act after a hit"},
  {k:'buf',n:'input buffer',min:0,max:.4,step:.05,fmt:v=>v?v.toFixed(2)+' s':'off',tip:'how early a press is remembered'},
  {k:'snd',n:'hit sound',opts:[['off','off'],['server','wait for server'],['instant','instant']]},
  {k:'ping',n:'your ping',min:0,max:200,step:5,fmt:v=>v+' ms',tip:'only matters when the sound waits for the server'},
  {k:'shk',n:'screen shake',min:0,max:2,step:.25,fmt:v=>v?v+'×':'off'},
  {k:'vfx',n:'hit spark',tog:1},{k:'flash',n:'white flash',tog:1},{k:'react',n:'his flinch',tog:1},{k:'dmg',n:'damage numbers',tog:1},{k:'cnt',n:'combo counter',tog:1}];

function hitLab(S,el){
  const W=860,H=330,G=250; // canvas size and ground line
  const cv=el.querySelector('canvas'),cw=el.querySelector('.lab-cv'),read=el.querySelector('#read'),vars=el.querySelector('#vars');
  let c=K.fit(cv,W,H);
  const T={...AFTER}; let mode='before'; const P=()=>mode==='before'?BEFORE:T;
  const STARTUP=.10, ACTIVE=.06, RECOVER=.22, DMG=[5,5,6,6,8];
  const chainAt=()=>STARTUP+ACTIVE+.17+P().blend*1.2; // time before the next strike can start
  const mob={x:330,str:-1,t:-1,from:0,arm:0,hit:false,lastEnd:-9};
  const esc={x:520,vx:0,y:0,vy:0,stun:0,flash:0,lean:0};
  let freeze=0,shake=0,shakeT=0,combo=0,comboT=0,lastHitAt=-9,queued=false,clock=0,cam=0,auto=0,autoT=0,autoN=0,what='Press STRIKE to throw a punch.';
  const sparks=[],pops=[],msgs=[],marks=[];
  const say=(t,col,sub='',big=false)=>{const old=msgs.find(m=>m.t===t);if(old){old.life=1.4;return;}msgs.push({t,col,sub,big,life:1.4});if(msgs.length>1)msgs.shift();}; // one at a time, above the fighters
  const explain=s=>{what=s; const w=el.querySelector('#what'); if(w)w.textContent=s;};
  const $=s=>el.querySelector(s);

  // the variables panel
  vars.innerHTML=`<div class="lab-vhead"><b>what I changed</b><span id="vstate"></span></div>
    <p class="lab-lock">These are the old values. Switch to <b>After the fix</b> to change them.</p>
    ${VARS.filter(v=>!v.tog).map(v=>v.opts?`<div class="ctl lab-var"><label>${v.n}</label><div class="seg">${v.opts.map(([o,l])=>`<button class="tbtn" data-k="${v.k}" data-v="${o}">${l}</button>`).join('')}</div><small>before: ${v.opts.find(o=>o[0]===BEFORE[v.k])[1]}</small></div>`
      :`<div class="ctl lab-var" title="${v.tip||''}"><label>${v.n} <b data-out="${v.k}"></b></label><input type="range" data-k="${v.k}" min="${v.min}" max="${v.max}" step="${v.step}" aria-label="${v.n}"><small>before: ${v.fmt(BEFORE[v.k])}</small></div>`).join('')}
    <div class="ctl lab-var"><label>on or off</label><div class="lab-togs">${VARS.filter(v=>v.tog).map(v=>`<button class="tbtn" data-k="${v.k}" data-tog="1" aria-pressed="false">${v.n}</button>`).join('')}</div><small>before: all off</small></div>
    <button class="tbtn" id="reset">↺ reset to my fix</button>`;
  const sync=()=>{const p=P(), lock=mode==='before';
    vars.classList.toggle('locked',lock);
    vars.querySelectorAll('input[data-k]').forEach(i=>{i.value=p[i.dataset.k]; i.disabled=lock; const v=VARS.find(x=>x.k===i.dataset.k); vars.querySelector(`[data-out="${v.k}"]`).textContent=v.fmt(p[v.k]);});
    vars.querySelectorAll('button[data-v]').forEach(b=>{b.classList.toggle('on',p[b.dataset.k]===b.dataset.v); b.disabled=lock;});
    vars.querySelectorAll('button[data-tog]').forEach(b=>{const on=!!p[b.dataset.k]; b.classList.toggle('on',on); b.textContent=(on?'✓ ':'✗ ')+VARS.find(v=>v.k===b.dataset.k).n; b.setAttribute('aria-pressed',String(on)); b.disabled=lock;});
    const tweaked=VARS.some(v=>T[v.k]!==AFTER[v.k]);
    $('#vstate').textContent=lock?'locked':tweaked?'tweaked by you':'my values';
    $('#reset').disabled=lock||!tweaked;
    vars.querySelector('[data-k="ping"]').closest('.lab-var').style.opacity=p.snd==='server'?1:.45;
    el.querySelectorAll('[data-mode]').forEach(b=>{b.classList.toggle('on',b.dataset.mode===mode); b.setAttribute('aria-pressed',String(b.dataset.mode===mode));});
    const gap=chainAt(),ok=gap<p.stun,delay=Math.round(2000/30+p.ping);
    read.innerHTML=`<div>fastest time between your hits <b>${gap.toFixed(2)} s</b> · his hitstun <b>${p.stun.toFixed(2)} s</b> → ${ok?'<b style="color:#5be39a">hits chain into combos</b>':'<b style="color:#ff6a5a">he recovers between every hit</b>'}</div>
      <div>you hear the hit ${p.snd==='off'?'<b>never</b> (there was no hit sound yet)':p.snd==='server'?`<b>${delay} ms</b> after contact (a server round trip at a 30 Hz tick ≈ 67 ms, plus ${p.ping} ms ping)`:'<b>0 ms</b> after contact (played on your machine the moment the hit lands)'}</div>
      <div class="lab-what">what just happened: <span id="what">${what}</span></div>`;};
  vars.querySelectorAll('input[data-k]').forEach(i=>i.oninput=()=>{if(mode!=='after')return; T[i.dataset.k]=+i.value; sync();});
  vars.querySelectorAll('button[data-v]').forEach(b=>b.onclick=()=>{if(mode!=='after')return; T[b.dataset.k]=b.dataset.v; sync(); if(b.dataset.v!=='off'){K.sfx.thump(.9,b.dataset.v==='server'?2000/30+T.ping:0);}});
  vars.querySelectorAll('button[data-tog]').forEach(b=>b.onclick=()=>{if(mode!=='after')return; T[b.dataset.k]=T[b.dataset.k]?0:1; sync();});
  $('#reset').onclick=()=>{Object.assign(T,AFTER); sync(); say('RESET','#5be39a','back to my fix',true);};
  const setMode=m=>{mode=m; combo=0; queued=false; sync();
    say(m==='before'?'BEFORE':'AFTER THE FIX',m==='before'?'#ff9a6a':'#5be39a',m==='before'?'no sound, no spark, no flinch, no freeze':'everything from my combat notes',true);
    explain(m==='before'?'This is the old version. Try to land a combo.':'This is the fix. Try to land a combo, then tweak the values on the right.');};
  el.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{setMode(b.dataset.mode); K.sfx.blip(b.dataset.mode==='before'?300:620,.08,.07);});
  const muteB=$('#mute'); muteB.onclick=()=>{K.sfx.muted=!K.sfx.muted;muteB.textContent=K.sfx.muted?'🔇 sound off':'🔊 sound on';};
  const autoB=$('#auto'); autoB.onclick=()=>{auto=!auto;autoB.textContent=auto?'❚❚ stop mashing':'▶ mash for me';autoT=0;autoN=0;};
  sync();

  const armTarget=t=>t<STARTUP?t/STARTUP:t<STARTUP+ACTIVE?1:Math.max(0,1-(t-STARTUP-ACTIVE)/RECOVER);
  const start=()=>{mob.str=(clock-mob.lastEnd>.9||mob.str>=4)?0:mob.str+1; mob.from=mob.arm; mob.t=0; mob.hit=false; queued=false;};
  const input=()=>{
    K.sfx.get();
    if(mob.t<0||mob.t>=chainAt()){start();return;}
    const p=P();
    if(p.buf>0&&(freeze>0||chainAt()-mob.t<=p.buf)){if(!queued){queued=true; say('BUFFERED','#9fe8ff','remembered, coming out next'); explain('You pressed a little early. The buffer remembered it, and the next punch came out the instant it could.');} return;}
    say('INPUT DROPPED','#ff6a5a','too early, and the press was thrown away');
    explain(p.buf>0?`You pressed more than ${p.buf.toFixed(2)} s before the next punch could start, so even the buffer couldn't hold it. Nothing came out.`:'You pressed while the last punch was still finishing. Nothing remembered the press, so nothing came out. (My fix remembers presses for 0.25 s.)');
  };
  const doHit=()=>{
    const p=P(),d=DMG[mob.str],fifth=mob.str===4;
    if(esc.stun>0){combo++; if(combo>=2)explain(`${combo} hits in a row: each one landed while he was still stunned from the last.`);}
    else{ if(combo>=2&&p.cnt)say(`${combo}-HIT COMBO`,'#59e8ff','',true);
      else if(combo>=1&&clock-lastHitAt<1.4){say('COMBO DROPPED','#ff9a6a','he recovered before your next hit landed');
        explain(`His hitstun (${p.stun.toFixed(2)} s) ran out before your next hit landed, so he recovered and the combo started over. Your fastest hits are ${chainAt().toFixed(2)} s apart.`);}
      combo=1;}
    comboT=1.2; lastHitAt=clock;
    freeze=p.stop?Math.min(.18,p.stop/1000*d/5):0;
    esc.stun=fifth?1.3:p.stun; if(p.flash)esc.flash=1; if(p.react)esc.lean=fifth?1.6:1;
    if(fifth){esc.vx=820; esc.vy=-200; explain('The 5th hit knocks him away. Walk up to him and start again.');} else esc.vx=150;
    const hx=esc.x-30,hy=G-86-esc.y;
    if(p.vfx)sparks.push({x:hx,y:hy,r:0,d,life:.32});
    if(p.dmg)pops.push({x:hx+10,y:hy-20,t:String(d),life:.9});
    if(p.shk){shake=(4+d*.8)*p.shk;shakeT=.2;}
    const now=performance.now(); marks.push({t:now,k:'hit'});
    if(p.snd!=='off'){const delay=p.snd==='server'?2000/30+p.ping:0; K.sfx.thump(.7+d/10,delay); marks.push({t:now+delay,k:'snd'});}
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
    if(auto){autoT-=dt; if(autoT<=0&&esc.x-mob.x<180){input(); autoN++; autoT=autoN%5===0?1.4:.36;}}
    if(mob.t>=0){
      const p=P(); mob.t+=dt; const w=p.blend>0?Math.min(1,mob.t/p.blend):1; mob.arm=K.lerp(mob.from,armTarget(mob.t),w);
      if(!mob.hit&&mob.t>=STARTUP){mob.hit=true; if(esc.x-mob.x<175)doHit(); else{say('WHIFF','#999','out of reach'); explain('He was out of reach. Walk up to him first.');}}
      if(queued&&mob.t>=chainAt())start();
      else if(mob.t>=STARTUP+ACTIVE+RECOVER+p.blend){mob.t=-1;mob.lastEnd=clock;}
    }else mob.arm=Math.max(0,mob.arm-dt*4);
    if(esc.x-mob.x>150)mob.x+=Math.min((mob.t<0?320:200)*dt,esc.x-mob.x-150); // he steps in after them
    esc.stun-=dt; esc.flash=Math.max(0,esc.flash-dt*5); esc.lean=Math.max(0,esc.lean-dt*(esc.stun>0?.6:3));
    esc.x+=esc.vx*dt; esc.vx*=Math.exp(-dt*(esc.y>0?1:7));
    if(esc.y>0||esc.vy<0){esc.vy+=900*dt; esc.y-=esc.vy*dt; if(esc.y<=0){esc.y=0; esc.vy=esc.vy>200?-esc.vy*.35:0; if(esc.vy<0)esc.vx*=.6;}}
    if(esc.stun<=0&&combo>0&&comboT<=0){if(combo>=2&&P().cnt)say(`${combo}-HIT COMBO`,'#59e8ff','',true);combo=0;}
    if(esc.stun<-.4&&esc.x-mob.x>230)esc.x-=dt*90;
  };

  const draw=()=>{
    const p=P();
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
    drawEsc(c,esc.x,G-esc.y,esc.lean,esc.flash);
    drawMob(c,mob.x,G,mob.arm,p.vfx&&mob.t>=0&&mob.t>=STARTUP&&mob.t<STARTUP+ACTIVE+.08,p.vfx);
    for(const s of sparks){const a=s.life/.32; c.strokeStyle=`rgba(89,232,255,${a})`; c.lineWidth=3; c.beginPath(); c.arc(s.x,s.y,s.r*.5+6,0,7); c.stroke();
      c.strokeStyle=`rgba(255,143,210,${a})`; c.lineWidth=2; c.beginPath(); c.arc(s.x,s.y,s.r*.8+4,0,7); c.stroke();
      c.strokeStyle=`rgba(255,255,255,${a})`; c.lineWidth=2; for(let k=0;k<8;k++){const an=k*Math.PI/4+s.d; c.beginPath(); c.moveTo(s.x+Math.cos(an)*(8+s.r*.3),s.y+Math.sin(an)*(8+s.r*.3)); c.lineTo(s.x+Math.cos(an)*(14+s.r*(.5+s.d/20)),s.y+Math.sin(an)*(14+s.r*(.5+s.d/20))); c.stroke();}}
    c.textAlign='center'; for(const q of pops){c.fillStyle=`rgba(255,240,180,${Math.min(1,q.life*2)})`; c.font='28px VT323, monospace'; c.fillText(q.t,q.x,q.y);}
    c.restore(); c.restore();
    // HUD
    c.textAlign='left'; c.font='18px VT323, monospace';
    c.fillStyle=mode==='before'?'#ff9a6a':'#5be39a'; c.fillText(mode==='before'?'⟲ BEFORE':'✓ AFTER THE FIX',W-150,22);
    if(freeze>0){c.fillStyle='#fff'; c.fillText('HIT STOP',12,52);}
    if(combo>=2&&p.cnt){c.textAlign='right'; c.fillStyle='#59e8ff'; c.font='46px VT323, monospace'; c.fillText(combo+' HITS',W-14,70); c.font='18px VT323, monospace'; c.fillStyle='#bff'; c.fillText('combo',W-14,88);}
    c.textAlign='center'; msgs.forEach(m=>{c.globalAlpha=Math.min(1,m.life); const y=50; c.fillStyle=m.col; c.font=(m.big?'40px':'30px')+' VT323, monospace'; c.fillText(m.t,W/2,y);
      if(m.sub){c.font='19px VT323, monospace'; c.fillStyle='#eadfcf'; c.fillText(m.sub,W/2,y+20);}}); c.globalAlpha=1;
    // contact vs sound timeline (last 1.2 s)
    const now=performance.now(),span=1200,ty=H-34;
    c.fillStyle='rgba(0,0,0,.55)'; c.fillRect(0,ty-12,W,46); c.fillStyle='#8a8a8a'; c.font='15px VT323, monospace'; c.textAlign='left'; c.fillText(`▲ contact   ♪ you hear it${p.snd==='off'?' (no hit sound)':''}   (last 1.2 s)`,10,ty+28);
    c.strokeStyle='#444'; c.beginPath(); c.moveTo(0,ty+6); c.lineTo(W,ty+6); c.stroke();
    for(let i=marks.length-1;i>=0;i--){const m=marks[i],age=now-m.t; if(age>span){marks.splice(i,1);continue;} if(age<0)continue; const x=W-12-age/span*(W-24);
      c.textAlign='center'; c.font='20px VT323, monospace'; c.fillStyle=m.k==='hit'?'#fff':'#ffd23a'; c.fillText(m.k==='hit'?'▲':'♪',x,m.k==='hit'?ty+4:ty+22);}
  };
  S.loop(cw,dt=>{step(dt);draw();});
  setMode('before');
}

/* low-poly-ish 2D stand-ins drawn to match the game's characters */
function drawMob(c,x,gy,arm,burst,aura){
  c.save(); c.translate(x,gy);
  if(aura&&arm>.3){c.shadowColor='#59e8ff'; c.shadowBlur=14*arm;}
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
function drawEsc(c,x,gy,lean,flash){
  const f=flash>.35, k=v=>f?'#fff':v; // a white silhouette on the frame he's hit
  c.save(); c.translate(x,gy); c.rotate(Math.min(1,lean)*.22+(lean>1?(lean-1)*.5:0));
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
