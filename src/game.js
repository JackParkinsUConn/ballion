// Engine only. Full answer data and backend config are left out on purpose; three sample prompts are kept to show the format.
/*DATA*/
// [league, match type, prompt, [Bandwagon, Hot Take, Season Ticket, Film Room, Deep Bench, Hail Mary]]
// Names split on ";", aliases on "=". Match type: p = person (surname also works), t = team (city and nickname also work), x = listed spellings only, g = league data (indexes into NAMES).
const BOARD=[
["NFL","p","Name a Super Bowl MVP",["Tom Brady;Patrick Mahomes;Joe Montana;Peyton Manning;Eli Manning;Terry Bradshaw;Jerry Rice;Aaron Rodgers;Drew Brees;Emmitt Smith;Troy Aikman;Steve Young;John Elway;Joe Namath","Malcolm Smith;Nick Foles;Desmond Howard","Bart Starr;Roger Staubach;Von Miller;Ray Lewis;Julian Edelman;Cooper Kupp;Jalen Hurts;Joe Flacco;Kurt Warner;Marcus Allen;Franco Harris;Lynn Swann;Terrell Davis;Hines Ward;Kenneth Walker III","Len Dawson;Larry Csonka;Jim Plunkett;John Riggins;Richard Dent;Phil Simms;Doug Williams;Santonio Holmes;Deion Branch;Mark Rypien","Fred Biletnikoff;Harvey Martin;Randy White;Ottis Anderson;Larry Brown;Dexter Jackson","Chuck Howley;Jake Scott"]],
["NFL","p","Name a head coach who won a Super Bowl",["Bill Belichick;Andy Reid;Vince Lombardi;Pete Carroll;Sean Payton;Sean McVay;Mike Tomlin","Barry Switzer;Doug Pederson","Bill Walsh;Don Shula;Tom Landry;Chuck Noll;Joe Gibbs;Mike Ditka;Bill Parcells;Jimmy Johnson;Tom Coughlin;Mike Shanahan;Tony Dungy;Bill Cowher;John Harbaugh;Jon Gruden;Mike McCarthy;Nick Sirianni;Mike Macdonald;Bruce Arians","John Madden;George Seifert;Mike Holmgren;Dick Vermeil;Brian Billick;Tom Flores;Gary Kubiak","Hank Stram;Weeb Ewbank","Don McCafferty"]],
["NFL","p","Name a member of the 10,000-yard rushing club",["Emmitt Smith;Walter Payton;Barry Sanders;Adrian Peterson;Jim Brown;LaDainian Tomlinson;Derrick Henry;Frank Gore","Marshawn Lynch;O.J. Simpson=OJ Simpson","Eric Dickerson;Tony Dorsett;Curtis Martin;Jerome Bettis;Marcus Allen;Franco Harris;Thurman Thomas;Edgerrin James;LeSean McCoy;John Riggins;Marshall Faulk","Eddie George;Tiki Barber;Fred Taylor;Steven Jackson;Corey Dillon;Jamal Lewis;Ricky Watters;Ricky Williams","Warrick Dunn;Thomas Jones","Ottis Anderson"]],
];
/*END*/
const NAMES=[]; // stripped
const GEN=[]; // stripped
const TIERS=[
  {name:"Bandwagon",pts:10,color:"var(--t0)",hex:"#a7b6d3",box:"⬜",line:"The answer the whole stadium yelled."},
  {name:"Hot Take",pts:15,color:"var(--t1)",hex:"#ff9a4d",box:"🟧",line:"Everybody thinks this one is clever."},
  {name:"Season Ticket",pts:30,color:"var(--t2)",hex:"#4be08f",box:"🟩",line:"Solid. You watch the games."},
  {name:"Film Room",pts:60,color:"var(--t3)",hex:"#59c8ff",box:"🟦",line:"You did the homework."},
  {name:"Deep Bench",pts:85,color:"var(--t4)",hex:"#c79bff",box:"🟪",line:"Only the diehards get here."},
  {name:"One in a Ballion",pts:100,color:"var(--t5)",hex:"#ffd84a",box:"🟨",line:"Almost nobody finds this one."},
];
const ZONES=[
  {name:"Lower Bowl",start:0,tag:"Great seats. Plenty of stadium left.",line:"Good seats, but the whole crowd knew those answers."},
  {name:"Club Level",start:90,tag:"You know more than the guy in the jersey.",line:"Nice view. You know more than the guy in the jersey."},
  {name:"Mezzanine",start:180,tag:"A proper fan's seat.",line:"A proper fan's seat. You stay until the final whistle."},
  {name:"Upper Deck",start:280,tag:"Up with the scorekeepers.",line:"You're up with the people who keep score by hand."},
  {name:"Nosebleeds",start:400,tag:"Thin air. Few neighbors.",line:"Thin air, few neighbors, and nobody knows more than you."},
  {name:"The Rafters",start:540,tag:"Next to the retired numbers.",line:"You're sitting next to the retired numbers."},
  {name:"The Blimp",start:700,tag:"A perfect game.",line:"A perfect game. Nobody is above you."},
];
const LANDMARKS=[[0,"Field level. You can smell the turf."],[40,"The hot dog guy still walks this far."],[90,"Club Level. The nachos cost $19."],[140,"You can still read the jersey numbers."],[180,"Mezzanine. The real scorekeepers start here."],[230,"The beer line is shorter now."],[280,"Upper Deck. Bring a jacket."],[340,"Players look like action figures."],[400,"The Nosebleeds. The air is getting thin."],[470,"Nobody up here is leaving early."],[540,"The Rafters. Retired numbers hang at eye level."],[620,"You can touch the championship banners."],[680,"Only the catwalk crew comes up here."],[700,"The Blimp. A perfect game."]];
const landmark=r=>{let m=LANDMARKS[0][1];for(const [at,t] of LANDMARKS)if(r>=at)m=t;return m;};
const CLOCK=25, READ=2, EPOCH=[2026,10,30], ROUNDS=7, MAXROW=700;
GEN.forEach(g=>BOARD.push(g));
const GROUPS={NFL:["NFL"],NBA:["NBA"],MLB:["MLB"],NHL:["NHL"],COLLEGE:["College Football","College Basketball"],WILD:["Soccer","WNBA","Golf","Tennis","F1","Boxing","NASCAR","UFC"]};
// One roster-style prompt a day at most; the rest are awards, milestones, coaches and drafts
const SLOTS=["NFL","NBA","MLB","NHL","COLLEGE","ROSTER","WILD"];
const isRoster=p=>/^Name anyone who has played|who made the (NFL|NBA|WNBA)$/.test(p[2]);
// Team draft prompts arrived after launch, so they stay out of the older pools and past days keep their prompts.
const isTeamDraft=p=>/^drafted by the team/.test(p[4]||""),isNbaStat=p=>/^season stats|^career triple/.test(p[4]||"");
// Prompts added for a single day's fix. They stay out of the daily pools so no other day moves.
const LATE=new Set(["Name an All-Big East first-team player","Name a Big East basketball head coach"]);
// Stat lines added Nov 11. They join the regular NBA and NFL pools from Nov 12 and stay out of every earlier draw.
const isMoreStat=p=>/^per-game averages|^regular-season totals|^on an NFL roster/.test(p[4]||"");
// Too hard for a casual fan, out of the daily and party from Nov 12: hockey by country, deep hockey milestones and minor trophies,
// one team's hockey coaches, and one school's Pro Bowlers
const isTooHard=p=>p[0]==="NHL"&&(/ from (Sweden|Finland|Russia|Czechia|Slovakia)$/.test(p[2])||/700 career assists|1,300 career games|50 career shutouts|Selke|Lady Byng|Jack Adams|500 NHL games|Olympic medal/.test(p[2])||/ head coach$/.test(p[2])&&p[2]!=="Name an NHL head coach")||p[0]==="College Football"&&/ who made a Pro Bowl$/.test(p[2])||p[2]==="Name an Iowa Hawkeye who made the NFL";
// Prompts taken out of the game for good: gone from Unlimited and party at once, and from the daily from Nov 12
const GONE=new Set(["Name a man who won Wimbledon singles","Name a woman who won Wimbledon singles",...BOARD.filter(p=>p[0]==="F1"||p[0]==="Tennis").map(p=>p[2])]);
const isNewQ=p=>isTeamDraft(p)||isNbaStat(p)||isMoreStat(p)||LATE.has(p[2]);
// Hard rule: never more than one draft prompt in a daily game
const isDraftQ=p=>/\bdraft\b|lottery|-round/i.test(p[2]);
const pools={};
function poolOf(key){
  if(pools[key])return pools[key];
  const fits=key==="ROSTER"?isRoster:p=>GROUPS[key].includes(p[0])&&!isRoster(p);
  return pools[key]=BOARD.filter(p=>fits(p)&&!HARD.has(p[2])&&!isNewQ(p));
}
// Tough prompts: one closes each daily game. All of them stay in Unlimited.
const HARD=new Set(["Name a stadium that has hosted a Super Bowl","Name an old NFL team name or home city","Name an AP Defensive Player of the Year","Name a member of the 10,000-yard rushing club","Name an NBA Sixth Man of the Year","Name a head coach who won an NBA title","Name a city that used to have an NBA team","Name an NBA Defensive Player of the Year","Name a Negro Leagues legend in the Hall of Fame","Name a former MLB ballpark","Name a coach who won a major college football national title","Name a men's Final Four Most Outstanding Player","Name a coach who won a men's NCAA title","Name a 15 or 16 seed that won an NCAA Tournament game","Name a double-digit seed that reached the Final Four","Name a men's Naismith College Player of the Year","Name a Conn Smythe Trophy winner","Name a defunct or relocated NHL team","Name a Premier League Golden Boot winner","Name a course that has hosted the U.S. Open","Name a circuit that has hosted a Formula 1 race","Name a player on the WNBA's 25th anniversary W25 team","Name a Hall of Fame linebacker","Name a Hall of Fame defensive back","Name an NBA Three-Point Contest champion","Name a Cy Young Award winner","Name an NBA Rookie of the Year","Name an MLB Rookie of the Year since 2000","Name a World Series MVP","Name a Heisman Trophy winner","Name an NHL scoring champion","Name a Ballon d'Or winner","Name a Masters champion"]);

/* ---------- answers ---------- */
function norm(s){
  return s.normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/ø/g,"o").replace(/ł/g,"l").replace(/&/g," and ").replace(/['’.!]/g,"")
    .replace(/[^a-z0-9]+/g," ").trim().replace(/^the /,"").replace(/ (jr|sr|ii|iii|iv)$/,"").replace(/\bst\b/g,"saint").trim();
}
function surname(n){
  const w=n.split(" ");
  if(w.length<2)return null;
  const k=/^(van|von|de|di|del|da|du|le|la)$/.test(w[w.length-2])?2:1;
  return w.slice(-k).join(" ");
}
const indexes=new Map();
function tableOf(p){
  if(indexes.has(p))return indexes.get(p);
  const entries=[],seen=new Map();
  const raw=p[1]==="g"?p[3].map(l=>l?l.split(",").map(x=>NAMES[parseInt(x,36)]):[]):p[3].map(l=>l.split(";"));
  raw.forEach((list,tier)=>list.forEach(item=>{
    const parts=item.split("=").map(s=>s.trim()).filter(Boolean);
    if(!parts.length)return;
    const name=parts[0],full=norm(name);
    if(seen.has(full)){const o=seen.get(full);if(tier<o.tier)o.tier=tier;return;}
    const aliases=[{a:full,short:false}];
    parts.slice(1).forEach(a=>aliases.push({a:norm(a),short:false}));
    if(p[1]==="p"||p[1]==="g"){const s=surname(full);if(s)aliases.push({a:s,short:true});}
    if(p[1]==="t"){const w=full.split(" ");if(w.length>1){aliases.push({a:w[w.length-1],short:true});aliases.push({a:w.slice(0,-1).join(" "),short:true});}}
    const e={name,tier,aliases};
    seen.set(full,e);entries.push(e);
  }));
  const map=new Map();
  entries.forEach(e=>e.aliases.forEach(al=>{if(!map.has(al.a))map.set(al.a,[]);map.get(al.a).push({e,short:al.short});}));
  const t={entries,map};
  indexes.set(p,t);
  return t;
}
const indexOf=p=>tableOf(p).entries;
function lev(a,b,cap){
  if(Math.abs(a.length-b.length)>cap)return cap+1;
  let prev=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){
    const cur=[i];let low=i;
    for(let j=1;j<=b.length;j++){
      const v=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));
      cur[j]=v;if(v<low)low=v;
    }
    if(low>cap)return cap+1;
    prev=cur;
  }
  return prev[b.length];
}
function sameInitials(g,a){
  const x=g.split(" "),y=a.split(" ");
  if(x.length!==y.length)return g[0]===a[0];
  return x.every((w,i)=>w[0]===y[i][0]);
}
// {hit, exact} for a match, {many:true} when a bare surname fits several people, {} for a miss
function lookup(p,guess){
  const g=norm(guess);
  if(!g)return{};
  const {entries,map}=tableOf(p),found=map.get(g);
  if(found){
    const full=found.filter(f=>!f.short);
    if(full.length)return{hit:full.reduce((a,b)=>b.e.tier<a.e.tier?b:a).e,exact:true};
    const who=new Set(found.map(f=>f.e));
    if(who.size>1)return{many:true};
    return{hit:found[0].e,exact:true};
  }
  if(g.length<5)return{};
  let best=null,bestD=9;
  for(const e of entries)for(const al of e.aliases){
    if(al.a[0]!==g[0])continue;
    const cap=al.short?(g.length>=6?1:0):(g.length<=7?1:2);
    if(!cap||!sameInitials(g,al.a))continue;
    const d=lev(g,al.a,cap);
    if(d<=cap&&(d<bestD||(d===bestD&&e.tier<best.tier))){best=e;bestD=d;}
  }
  return best?{hit:best,exact:false}:{};
}

/* ---------- daily draw ---------- */
function etParts(d){
  const o={};
  new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",year:"numeric",month:"numeric",day:"numeric",hour:"numeric",minute:"numeric",second:"numeric",hourCycle:"h23"})
    .formatToParts(d).forEach(x=>{o[x.type]=+x.value;});
  return o;
}
function etDate(d=new Date()){const o=etParts(d);return o.year+"-"+String(o.month).padStart(2,"0")+"-"+String(o.day).padStart(2,"0");}
function dayNo(date){
  const [y,m,d]=date.split("-").map(Number);
  return Math.max(0,Math.round((Date.UTC(y,m-1,d)-Date.UTC(EPOCH[0],EPOCH[1]-1,EPOCH[2]))/864e5));
}
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function rng(seed){return()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function shuffled(n,seed){const a=Array.from({length:n},(_,i)=>i),r=rng(seed);for(let i=n-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
// From Nov 2, 2026 the daily follows MIX; climbs before that keep the draw they were played with.
const MIX_FROM=3;
// Slots per 20 days at 6 a day: NFL and NBA most, then MLB and college, hockey, soccer, everything else.
const MIX={NFL:26,NBA:26,MLB:16,CFB:16,CBB:16,NHL:12,SOCCER:5,REST:3};
const MIX_LEAGUES={NFL:["NFL"],NBA:["NBA"],MLB:["MLB"],CFB:["College Football"],CBB:["College Basketball"],NHL:["NHL"],SOCCER:["Soccer"],REST:["WNBA","Golf","Tennis","F1","Boxing","NASCAR","UFC"]};
const MIX_PERIOD=60;
// Where in the table day one lands: a day with two NFL and two NBA prompts
const MIX_SHIFT=7;
// Chosen so nothing from the first three climbs comes back in the opening weeks of the new mix
const MIX_SALT="mix231:";
// The same idea for the pools used from Nov 3
const NEW_SALT="new31:";
// A 60-day table of pool keys. "NFL*" is that league's roster pool, and each day holds exactly one roster prompt.
const mixTable=MIX=>{
  const all=[];
  Object.entries(MIX).forEach(([k,c])=>{for(let j=0;j<c;j++)all.push([(j+.5)/c,k]);});
  all.sort((a,b)=>a[0]-b[0]||(a[1]<b[1]?-1:1));
  const days=[];
  for(let d=0;d<MIX_PERIOD;d++){
    const row=all.slice((d%20)*6,(d%20)*6+6).map(x=>x[1]);
    for(let t=0;t<6;t++){
      const i=(d+t)%6;
      if(row[i]!=="SOCCER"&&row[i]!=="REST"){row[i]+="*";break;}
    }
    days.push(row);
  }
  return days;
};
const MIX_DAYS=mixTable(MIX);
// From Nov 12: NFL and NBA about two prompts each a day, college football and basketball close to one each, then baseball; hockey is rare
const MIX_DAYS2=mixTable({NFL:36,NBA:36,CFB:15,CBB:15,MLB:11,NHL:3,REST:4});
// A plain-English tag for award names a casual fan wouldn't know. Prompt text itself stays the key for everything else.
const TAGS=[[/Jack Adams/,"NHL best coach"],[/Lady Byng/,"NHL sportsmanship"],[/Hart Trophy/,"NHL MVP"],[/Norris Trophy/,"NHL best defenseman"],[/Vezina/,"NHL best goalie"],[/Calder/,"NHL top rookie"],[/Selke/,"NHL best defensive forward"],[/Art Ross/,"NHL points leader"],[/Rocket Richard/,"NHL goals leader"],[/Conn Smythe/,"NHL playoff MVP"],[/Original Six/,"NHL classic teams"],[/Cy Young/,"MLB best pitcher"],[/Gold Glove/,"MLB best fielder"],[/Silver Slugger/,"MLB best hitter"],[/Heisman/,"college football's best"],[/Naismith/,"college basketball's best"],[/Most Outstanding Player/,"tournament MVP"],[/Ballon d'Or/,"soccer's best player"],[/Golden Boot/,"top goal scorer"],[/Masters champion/,"golf major"]];
const tagOf=q=>(TAGS.find(t=>t[0].test(q))||[])[1]||"";
const showQ=q=>{const t=tagOf(q);return q.replace(/^Name a (?=LSU|outfielder)/,"Name an ")+(t?" ("+t+")":"");};
const countIn=(rows,k)=>rows.reduce((n,r)=>n+r.filter(x=>x===k).length,0);
// From Nov 4, a daily prompt needs at least 25 answers. Short lists stay in Unlimited.
const MIN_ANSWERS=25;
// Sports dropped from the game. Past days keep what they drew; from Nov 6 they never come up.
const DROPPED=new Set(["NASCAR"]);
// From Nov 6 the daily skips prompts that ask for too narrow a slice: one fielding position's Gold Glove,
// kicker or lineman Pro Bowls, everyone who ever coached at one school, and NFL alumni of smaller football programs.
const SMALL_SCHOOLS=["UCLA Bruin","Stanford player","Iowa Hawkeye","Washington Husky","Michigan State Spartan","North Carolina Tar Heel","Colorado Buffalo","Virginia Tech Hokie","Pittsburgh Panther","Boise State Bronco","Wisconsin Badger"];
const isNiche=p=>/^Name an? (pitcher|catcher|first baseman|second baseman|third baseman|shortstop|outfielder) who won a Gold Glove/.test(p[2])||/^Name an? (kicker|offensive lineman) who made a Pro Bowl/.test(p[2])||/^Name anyone who has coached /.test(p[2])||SMALL_SCHOOLS.some(s=>p[2]==="Name a "+s+" who made the NFL");
// Broader prompts that join the daily from Nov 6
const BROAD=new Set(["Name a Big East basketball head coach","Name an All-Big East first-team player"]);
function mixPool(key,clean,trim,drop,more){
  const id="mix:"+key+(clean?"~":"")+(trim?"#":"")+(drop?"x":"")+(more?"+":"");
  if(pools[id])return pools[id];
  const roster=key.endsWith("*"),name=key.replace("*",""),open=name==="SOCCER"||name==="REST"||drop&&(name==="CBB"||name==="CFB");
  // Too few soccer lists reach 25 answers, so once trimmed, soccer shares one pool with the other sports
  const leagues=trim&&name==="REST"?[...MIX_LEAGUES.SOCCER,...MIX_LEAGUES.REST]:MIX_LEAGUES[name];
  return pools[id]=BOARD.filter(p=>leagues.includes(p[0])&&!HARD.has(p[2])&&(!isNewQ(p)||drop&&BROAD.has(p[2])||more&&isMoreStat(p))&&!(more&&(GONE.has(p[2])||isTooHard(p)))&&!(drop&&isNiche(p))&&!(clean&&isDraftQ(p))&&!(trim&&indexOf(p).length<MIN_ANSWERS)&&!(drop&&DROPPED.has(p[0]))&&(open||isRoster(p)===roster));
}
// Every draft prompt in one walk, opening with the Bears on Nov 3
function draftQs(){
  if(pools.draftq)return pools.draftq;
  const list=BOARD.filter(p=>isDraftQ(p)&&!HARD.has(p[2])),order=shuffled(list.length,hash("draftq")).map(i=>list[i]);
  const bears=order.findIndex(p=>p[2]==="Name a Chicago Bears draft pick since 2015");
  return pools.draftq=[...order.slice(bears),...order.slice(0,bears)];
}
function nbaQs(){
  if(pools.nbaq)return pools.nbaq;
  const list=BOARD.filter(isNbaStat);
  return pools.nbaq=shuffled(list.length,hash("nbaq")).map(i=>list[i]);
}
function mixPicks(day,closer){
  // Nov 2 ran before the draft rule, so only later days use the pools with draft prompts taken out
  const off=day-MIX_FROM,clean=off>0,trim=off>1,drop=off>3,more=off>9;
  // From Nov 6 each college sport draws from one pool, alumni lists and the rest together, so it stays varied without the one-school coach lists
  const days=more?MIX_DAYS2.map(r=>r.map(k=>k==="CBB*"||k==="CFB*"?k.slice(0,3):k)):trim?MIX_DAYS.map(r=>r.map(k=>k==="SOCCER"?"REST":drop&&(k==="CBB*"||k==="CFB*")?k.slice(0,3):k)):MIX_DAYS;
  const d=day-MIX_FROM+MIX_SHIFT,row=days[d%MIX_PERIOD],past=days.slice(0,d%MIX_PERIOD),used={};
  const picks=row.map(key=>{
    const list=mixPool(key,clean,trim,drop,more),before=Math.floor(d/MIX_PERIOD)*countIn(days,key)+countIn(past,key);
    used[key]=(used[key]||0)+1;
    return list[shuffled(list.length,hash((clean?NEW_SALT:MIX_SALT)+key))[(before+used[key]-1)%list.length]];
  });
  if(!clean)return picks;
  // Hard rule: draft prompts only arrive here, so a day never has two. Days alternate with an NBA stat prompt.
  const nfl=row.includes("NFL")?row.indexOf("NFL"):row.indexOf("NFL*"),nba=row.indexOf("NBA");
  if(off%2===1&&nfl>=0&&!isDraftQ(closer))picks[nfl]=draftQs()[((off-1)/2)%draftQs().length];
  if(off%2===0&&nba>=0)picks[nba]=nbaQs()[(off/2-1)%nbaQs().length];
  return picks;
}
// Prompts swapped after a day went live: day number, prompt out, prompt in
const FIXES={4:[["Name a Western Conference NBA team","Name a player who averaged 20 points in a season"],["Name a Big East school","Name an All-Big East first-team player"]],6:[["Name a NASCAR Cup Series track","Name an NFL MVP"],["Name a pitcher who won a Gold Glove","Name a Gold Glove winner"],["Name a UCLA Bruin who made the NFL","Name a Georgia Bulldog who made the NFL"],["Name anyone who has coached Syracuse Orange basketball","Name a Big East basketball head coach"]],12:[["Name a circuit that has hosted a Formula 1 race","Name a stadium that has hosted a Super Bowl"],["Name an NHL player from Russia","Name a player with 100 career goals"],["Name a Notre Dame player who made a Pro Bowl","Name a Notre Dame player who made the NFL"],["Name a woman who won Wimbledon singles","Name a player with an 800-yard receiving season since 2015"]],13:[["Name an MLS team","Name a player who averaged 20 points in a season since 2020"],["Name a school that has won a men's NCAA basketball title","Name a Duke Blue Devil who made the NBA"],["Name a Conn Smythe Trophy winner","Name an NBA Rookie of the Year"]]};
function dailyPrompts(day){
  if(day>=MIX_FROM){
    const tough=BOARD.filter(p=>HARD.has(p[2])&&(day<MIX_FROM+2||indexOf(p).length>=MIN_ANSWERS)&&!(day>MIX_FROM+3&&(isNiche(p)||DROPPED.has(p[0])))&&!(day>MIX_FROM+9&&(GONE.has(p[2])||isTooHard(p)))),closer=tough[shuffled(tough.length,hash("tough"))[day%tough.length]];
    const picks=mixPicks(day,closer).map(p=>{const f=(FIXES[day]||[]).find(x=>x[0]===p[2]);return f?BOARD.find(x=>x[2]===f[1]):p;});
    const ordered=shuffled(picks.length,hash("order:"+day)).map(i=>picks[i]);
    // The closer can be swapped after the fact too
    const cf=(FIXES[day]||[]).find(x=>x[0]===closer[2]);
    return[...ordered,cf?BOARD.find(x=>x[2]===cf[1]):closer];
  }
  // Each pool walks a fixed order, so a prompt only returns once its whole pool has been used.
  const used={},skip=day%SLOTS.length,picks=[];
  SLOTS.forEach((key,i)=>{
    if(i===skip)return;
    const list=poolOf(key);
    const before=SLOTS.reduce((n,k,j)=>k===key?n+day-Math.floor((day+SLOTS.length-1-j)/SLOTS.length):n,0);
    used[key]=(used[key]||0)+1;
    picks.push(list[shuffled(list.length,hash(key))[(before+used[key]-1)%list.length]]);
  });
  const tough=BOARD.filter(p=>HARD.has(p[2]));
  const ordered=shuffled(picks.length,hash("order:"+day)).map(i=>picks[i]);
  return[...ordered,tough[shuffled(tough.length,hash("tough"))[day%tough.length]]];
}

/* ---------- saved games ---------- */
const KEY="nosebleeds:v1";
const memory={days:{},muted:false};
function load(){try{const v=JSON.parse(localStorage.getItem(KEY)||"null");return v&&v.days?v:memory;}catch(e){return memory;}}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(store));}catch(e){}};
const store=load();
// Nov 2 changed prompts mid-day, so a game saved on the old prompts for that date starts over
if(store.days["2026-11-02"]&&store.days["2026-11-02"].v!==3){delete store.days["2026-11-02"];save();}
// Nov 3 swapped a prompt after midnight, so a game saved before the swap starts over too
if(store.days["2026-11-03"]&&store.days["2026-11-03"].v!==5){delete store.days["2026-11-03"];save();}
// Nov 5 swapped prompts after the day began, so a game saved before the swap starts over
if(store.days["2026-11-05"]&&store.days["2026-11-05"].v!==7){delete store.days["2026-11-05"];save();}
// Nov 11 swapped its Wimbledon prompt after the day began
if(store.days["2026-11-11"]&&store.days["2026-11-11"].v!==8){delete store.days["2026-11-11"];save();}
// Nov 12 lost its tennis prompt after the day began
if(store.days["2026-11-12"]&&store.days["2026-11-12"].v!==9){delete store.days["2026-11-12"];save();}
const refresh=()=>{const s=load();store.days=s.days;store.muted=s.muted;};
const rowOf=rs=>rs.reduce((s,r)=>s+r.pts,0);
const zoneAt=r=>{let z=ZONES[0];for(const c of ZONES)if(r>=c.start)z=c;return z;};
function stats(){
  const done=Object.keys(store.days).filter(k=>store.days[k].done).sort();
  let streak=0,cursor=dayNo(etDate());
  if(!(store.days[etDate()]||{}).done)cursor-=1;
  const have=new Set(done.map(dayNo));
  while(have.has(cursor)){streak++;cursor--;}
  const rows=done.map(k=>rowOf(store.days[k].results));
  return{played:done.length,streak,best:Math.max(0,...rows),avg:rows.length?Math.round(rows.reduce((a,b)=>a+b,0)/rows.length):0};
}

/* ---------- stadium ---------- */
const cv=document.getElementById("stands");
const still=matchMedia("(prefers-reduced-motion: reduce)").matches;
// Camera stops by row: [row, metres out from the field, metres up]
const CLIMB=[[0,7,4],[90,30,21],[180,46,39],[280,67,59],[400,89,81],[540,104,104],[700,205,235]];
const BOWL=[
  {d0:3,d1:30,h0:1,h1:17,seat:[.42,.08,.12],fill:.93},
  {d0:32,d1:40,h0:20,h1:27,seat:[.07,.15,.4],fill:.84},
  {d0:42,d1:60,h0:30,h1:46,seat:[.03,.29,.28],fill:.76},
  {d0:62,d1:82,h0:50,h1:68,seat:[.46,.32,.05],fill:.58},
  {d0:84,d1:102,h0:72,h1:92,seat:[.26,.3,.38],fill:.34},
];
const A0=60,B0=33,SQUIRCLE=2/2.7,SIDE=1.86,PIXEL=/*PIXEL*/.62;
let W=innerWidth,H=innerHeight,stage=null,camRow=0,rowFrom=0,rowTo=0,rowT0=0,rowDur=1,last=0;
const spow=v=>Math.sign(v)*Math.pow(Math.abs(v),SQUIRCLE);
const rim=(t,d)=>[(A0+d)*spow(Math.cos(t)),(B0+d)*spow(Math.sin(t))];
function strip(a,b,n=260){
  // a and b are [d,h] rings; returns a closed band around the bowl
  const pos=[],uv=[],idx=[];
  for(let i=0;i<=n;i++){
    const t=i/n*Math.PI*2,p=rim(t,a[0]),q=rim(t,b[0]);
    pos.push(p[0],a[1],p[1],q[0],b[1],q[1]);uv.push(i/n,0,i/n,1);
    if(i<n){const k=i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2);}
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(idx);
  return g;
}
function canvasOf(w,h,draw){const c=document.createElement("canvas");c.width=w;c.height=h;draw(c.getContext("2d"),w,h);return c;}
function glowTexture(){
  return new THREE.CanvasTexture(canvasOf(128,128,(x,w)=>{
    const g=x.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,"rgba(255,255,255,1)");g.addColorStop(.18,"rgba(235,244,255,.75)");g.addColorStop(.5,"rgba(170,200,255,.17)");g.addColorStop(1,"rgba(120,160,255,0)");
    x.fillStyle=g;x.fillRect(0,0,w,w);
  }));
}
function fieldTexture(size){
  const c=canvasOf(size,Math.round(size*.5),(x,w,h)=>{
    const ez=w*(10/120),yd=(w-ez*2)/100;
    for(let i=0;i<20;i++){x.fillStyle=i%2?"#2a7038":"#235f30";x.fillRect(ez+i*yd*5,0,yd*5,h);}
    x.fillStyle="#5e121b";x.fillRect(0,0,ez,h);x.fillStyle="#0e2c6b";x.fillRect(w-ez,0,ez,h);
    for(let i=0;i<70000;i++){x.fillStyle=i%2?"rgba(0,0,0,.09)":"rgba(190,235,170,.05)";x.fillRect(Math.random()*w,Math.random()*h,2,1);}
    x.strokeStyle="#eeece2";x.lineWidth=w/420;x.strokeRect(1,1,w-2,h-2);
    for(let i=0;i<=20;i++){const lx=ez+i*yd*5;x.beginPath();x.moveTo(lx,0);x.lineTo(lx,h);x.lineWidth=i%2?w/1500:w/1000;x.stroke();}
    x.lineWidth=w/1700;
    for(let i=1;i<100;i++){const lx=ez+i*yd;[.02,.38,.62,.98].forEach(f=>{x.beginPath();x.moveTo(lx,h*f-h*.012);x.lineTo(lx,h*f+h*.012);x.stroke();});}
    x.fillStyle="#e6e4da";x.textAlign="center";x.textBaseline="middle";x.font="800 "+Math.round(h*.075)+"px 'Big Shoulders Display',Impact,sans-serif";
    for(let n=10;n<=90;n+=10){const v=n>50?100-n:n;[.2,.8].forEach(f=>x.fillText(String(v),ez+n*yd,h*f));}
    x.save();x.font="900 "+Math.round(h*.2)+"px 'Big Shoulders Display',Impact,sans-serif";
    [[ez/2,-Math.PI/2],[w-ez/2,Math.PI/2]].forEach(([tx,r])=>{x.save();x.translate(tx,h/2);x.rotate(r);x.fillText("BALLION",0,0);x.restore();});
    x.restore();
    const g=x.createRadialGradient(w/2,h/2,h*.1,w/2,h/2,w*.62);
    g.addColorStop(0,"rgba(255,255,235,.2)");g.addColorStop(.55,"rgba(0,0,0,0)");g.addColorStop(1,"rgba(2,6,22,.45)");
    x.fillStyle=g;x.fillRect(0,0,w,h);
  });
  const t=new THREE.CanvasTexture(c);t.anisotropy=8;return t;
}
function ledTexture(){
  const t=new THREE.CanvasTexture(canvasOf(2048,64,(x,w,h)=>{
    x.fillStyle="#04070f";x.fillRect(0,0,w,h);
    x.font="900 50px 'Big Shoulders Display',Impact,sans-serif";x.textBaseline="middle";
    const words=["BALLION","DAILY CLIMB","REAL FANS SIT UP TOP","SEVEN ROUNDS"];
    let p=8,i=0;
    while(p+x.measureText(words[i%4]).width<w-40){const s=words[i%4];x.fillStyle=["#ffb81c","#f5f1e6","#4cbcff","#ff8a3c"][i%4];x.fillText(s,p,h/2+1);p+=x.measureText(s).width+120;i++;}
  }));
  t.wrapS=THREE.RepeatWrapping;t.repeat.set(7,1);t.anisotropy=8;return t;
}
const CROWD_V=`
attribute vec3 tint;attribute float seed;attribute float angle;attribute float big;
uniform float uTime,uWave,uCheer,uScale;
varying vec3 vC;varying float vA;
void main(){
  vec3 p=position;
  float da=atan(sin(angle-uWave),cos(angle-uWave));
  float w=exp(-da*da*16.)*uCheer*step(angle,7.);
  p.y+=w*1.25+sin(uTime*1.3+seed*50.)*.025*step(angle,7.);
  p.xz+=big*.4*vec2(sin(uTime*.5+seed*40.),cos(uTime*.37+seed*70.))*step(7.,angle)*6.;
  vec4 mv=modelViewMatrix*vec4(p,1.);
  float dist=-mv.z;
  gl_PointSize=clamp(uScale*(1.02+.4*w+big)/dist,1.,5.);
  gl_Position=projectionMatrix*mv;
  float flash=step(.9992,fract(seed*91.7+floor(uTime*7.)*.137))*step(angle,7.);
  vC=tint*(1.18+.9*w)+flash*vec3(2.4);
  vA=smoothstep(3.,10.,dist);
}`;
const CROWD_F=`
varying vec3 vC;varying float vA;
void main(){
  vec2 q=gl_PointCoord-.5;
  if(dot(q,q)>.25||vA<.02)discard;
  gl_FragColor=vec4(vC,vA);
}`;
const FIRE_V=`
attribute vec3 vel;attribute vec3 tint;attribute float burst;
uniform float uT,uCount,uScale;
varying vec3 vC;varying float vA;
void main(){
  float t=uT-burst*.5;
  float on=step(0.,t)*step(t,2.4)*step(burst+.5,uCount);
  vec3 p=position+vel*(1.-exp(-1.7*t))-vec3(0.,5.*t*t,0.);
  vec4 mv=modelViewMatrix*vec4(p,1.);
  gl_PointSize=on*clamp(uScale*2.2/-mv.z,1.,6.);
  gl_Position=on>0.?projectionMatrix*mv:vec4(9.,9.,9.,1.);
  vC=tint;vA=clamp(1.-t/2.4,0.,1.);
}`;
const FIRE_F=`
varying vec3 vC;varying float vA;
void main(){
  vec2 q=gl_PointCoord-.5;float d=dot(q,q);
  if(d>.25)discard;
  gl_FragColor=vec4(vC,vA*(1.-d*4.));
}`;
function buildCrowd(uni){
  const pos=[],tint=[],seed=[],angle=[],big=[];
  const step=W<700?.95:.6;
  const SHIRT=[[.07,.08,.11],[.09,.1,.14],[.12,.13,.17],[.11,.14,.24],[.2,.21,.24],[.3,.31,.33],[.48,.47,.45],[.72,.7,.66],[.5,.1,.13],[.46,.08,.11],[.56,.14,.16],[.13,.2,.34],[.62,.46,.36],[.48,.33,.24],[.34,.22,.16],[.72,.56,.44]];
  BOWL.forEach((b,tier)=>{
    const len=Math.hypot(b.d1-b.d0,b.h1-b.h0),rows=Math.floor(len/.75),dim=1-tier*.07;
    for(let r=0;r<rows;r++){
      const f=(r+.5)/rows,d=b.d0+(b.d1-b.d0)*f,h=b.h0+(b.h1-b.h0)*f;
      const n=Math.floor(2*(A0+B0+d*2)*1.72/step);
      for(let i=0;i<n;i++){
        const t=(i+(r%2)*.5)/n*Math.PI*2,p=rim(t,d),s=Math.random();
        const on=Math.random()<b.fill,c=on?SHIRT[Math.floor(s*SHIRT.length)]:b.seat,k=(on?.82+Math.random()*.3:.5)*dim;
        pos.push(p[0]+(Math.random()-.5)*.34,h+.45+(Math.random()-.5)*.25,p[1]+(Math.random()-.5)*.34);tint.push(c[0]*k,c[1]*k,c[2]*k);seed.push(s);angle.push(t);big.push(0);
      }
    }
  });
  for(let i=0;i<24;i++){
    const home=i<12,x=(home?-1:1)*(4+Math.random()*30),z=(Math.random()-.5)*34;
    pos.push(x,.9,z);tint.push(...(home?[.9,.2,.24]:[.92,.92,.95]));seed.push(Math.random());angle.push(9);big.push(1.5);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute("tint",new THREE.Float32BufferAttribute(tint,3));
  g.setAttribute("seed",new THREE.Float32BufferAttribute(seed,1));
  g.setAttribute("angle",new THREE.Float32BufferAttribute(angle,1));
  g.setAttribute("big",new THREE.Float32BufferAttribute(big,1));
  const m=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:uni,vertexShader:CROWD_V,fragmentShader:CROWD_F}));
  m.frustumCulled=false;
  return m;
}
function buildFireworks(uni){
  const pos=[],vel=[],tint=[],burst=[];
  const COL=[[1,.72,.2],[.4,.75,1],[1,.35,.35],[.8,.55,1],[.4,1,.6],[1,1,.9]];
  for(let b=0;b<6;b++){
    const a=(b+.5)/6*Math.PI*2,ox=Math.cos(a)*120,oz=-40+Math.sin(a)*60,oy=150+b*14,c=COL[b];
    for(let i=0;i<280;i++){
      const u=Math.random()*2-1,th=Math.random()*Math.PI*2,r=Math.sqrt(1-u*u),sp=30+Math.random()*16;
      pos.push(ox,oy,oz);vel.push(r*Math.cos(th)*sp,u*sp,r*Math.sin(th)*sp);tint.push(...c);burst.push(b);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute("vel",new THREE.Float32BufferAttribute(vel,3));
  g.setAttribute("tint",new THREE.Float32BufferAttribute(tint,3));
  g.setAttribute("burst",new THREE.Float32BufferAttribute(burst,1));
  const m=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:uni,vertexShader:FIRE_V,fragmentShader:FIRE_F,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  m.frustumCulled=false;m.visible=false;
  return m;
}
function skyDots(n,place,size,color){
  const p=[];for(let i=0;i<n;i++)p.push(...place());
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));
  return new THREE.Points(g,new THREE.PointsMaterial({size,sizeAttenuation:false,color,fog:false,transparent:true,opacity:.9}));
}
let lastBoard=["TONIGHT","BALLION","#ffb81c"];
function drawBoard(top,big,color){
  if(!stage)return;
  lastBoard=[top,big,color];
  const x=stage.boardCtx,w=512,h=240;
  x.fillStyle="#03060f";x.fillRect(0,0,w,h);
  x.textAlign="center";x.textBaseline="middle";
  x.fillStyle="#a9b6d6";x.font="700 34px 'Barlow Condensed','Arial Narrow',sans-serif";x.fillText(top,w/2,52);
  x.fillStyle=color;x.font="900 "+(big.length>10?78:106)+"px 'Big Shoulders Display',Impact,sans-serif";x.fillText(big,w/2,146);
  x.fillStyle="rgba(0,0,0,.34)";
  for(let i=0;i<w;i+=4)x.fillRect(i,0,1,h);
  for(let j=0;j<h;j+=4)x.fillRect(0,j,w,1);
  stage.boards.forEach(b=>{b.needsUpdate=true;});
}
function initStage(){
  const gl=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:"high-performance"});
  gl.setPixelRatio(PIXEL);
  const scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x0a1636,.0012);
  const camera=new THREE.PerspectiveCamera(46,W/H,1,4000);
  const sky=new THREE.Mesh(new THREE.SphereGeometry(2200,24,16),new THREE.MeshBasicMaterial({side:THREE.BackSide,fog:false,map:new THREE.CanvasTexture(canvasOf(16,256,(x,w,h)=>{
    const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,"#03060f");g.addColorStop(.32,"#081029");g.addColorStop(.48,"#16245a");g.addColorStop(.515,"#3a3a6e");g.addColorStop(.53,"#090d1e");g.addColorStop(1,"#050810");
    x.fillStyle=g;x.fillRect(0,0,w,h);
  }))}));
  scene.add(sky);
  const stars=()=>{const u=Math.random()*.95+.05,t=Math.random()*6.28,r=Math.sqrt(1-u*u);return[r*Math.cos(t)*2000,u*2000,r*Math.sin(t)*2000];};
  scene.add(skyDots(1400,stars,1.5,0xdfe7ff));
  const city=()=>{const t=Math.random()*6.28,r=420+Math.random()*1300;return[Math.cos(t)*r,Math.random()*9,Math.sin(t)*r];};
  scene.add(skyDots(4200,city,1.7,0xffd9a0),skyDots(1600,city,1.6,0xbcd6ff));
  const site=new THREE.Mesh(new THREE.PlaneGeometry(1500,1500),new THREE.MeshBasicMaterial({fog:false,map:new THREE.CanvasTexture(canvasOf(2048,2048,(x,w,h)=>{
    const u=w/1500,c=w/2;
    x.fillStyle="#090c15";x.fillRect(0,0,w,h);
    // city blocks
    for(let i=0;i<340;i++){const b=(60+Math.random()*80)*u,a=Math.random()*6.28,r=(420+Math.random()*340)*u,px=c+Math.cos(a)*r,py=c+Math.sin(a)*r;x.fillStyle="#0d1120";x.fillRect(px,py,b,b*.7);x.fillStyle="rgba(255,206,140,.5)";for(let k=0;k<26;k++)x.fillRect(px+Math.random()*b,py+Math.random()*b*.7,2,2);}
    // roads
    x.strokeStyle="#1b2030";x.lineWidth=11*u;
    for(let a=0;a<8;a++){x.beginPath();x.moveTo(c,c);x.lineTo(c+Math.cos(a*.785+.3)*w,c+Math.sin(a*.785+.3)*w);x.stroke();}
    [290,410].forEach(r=>{x.beginPath();x.ellipse(c,c,r*u*1.15,r*u,0,0,7);x.stroke();});
    x.strokeStyle="rgba(255,190,110,.55)";x.lineWidth=2.4*u;x.setLineDash([9*u,14*u]);
    for(let a=0;a<8;a++){x.beginPath();x.moveTo(c+Math.cos(a*.785+.3)*240*u,c+Math.sin(a*.785+.3)*240*u);x.lineTo(c+Math.cos(a*.785+.3)*w,c+Math.sin(a*.785+.3)*w);x.stroke();}
    x.setLineDash([]);
    // parking lot with cars and light pools
    for(let r=170;r<280;r+=9)for(let a=0;a<6.28;a+=6/r){
      const px=c+Math.cos(a)*r*1.12*u,py=c+Math.sin(a)*r*u;
      if(Math.random()<.74){x.fillStyle=["#3b4254","#59616f","#2a2f3e","#6e2b30","#7a8290"][Math.floor(Math.random()*5)];x.fillRect(px,py,2.2*u,1.3*u);}
    }
    for(let r=190;r<280;r+=44)for(let a=.1;a<6.28;a+=34/r){
      const px=c+Math.cos(a)*r*1.12*u,py=c+Math.sin(a)*r*u,g=x.createRadialGradient(px,py,0,px,py,22*u);
      g.addColorStop(0,"rgba(255,226,170,.55)");g.addColorStop(.25,"rgba(255,206,140,.13)");g.addColorStop(1,"rgba(255,200,130,0)");x.fillStyle=g;x.fillRect(px-22*u,py-22*u,44*u,44*u);
    }
  }))}));
  site.rotation.x=-Math.PI/2;site.position.y=-.2;scene.add(site);
  const ground=new THREE.Mesh(new THREE.CircleGeometry(2100,48),new THREE.MeshBasicMaterial({color:0x05070f,fog:false}));
  ground.rotation.x=-Math.PI/2;ground.position.y=-.4;scene.add(ground);

  const apron=new THREE.Mesh(new THREE.PlaneGeometry(150,96),new THREE.MeshBasicMaterial({color:0x14402a,fog:false}));
  apron.rotation.x=-Math.PI/2;apron.position.y=-.05;scene.add(apron);
  const field=new THREE.Mesh(new THREE.PlaneGeometry(109.7,48.8),new THREE.MeshBasicMaterial({map:fieldTexture(W<700?1024:2048)}));
  field.rotation.x=-Math.PI/2;scene.add(field);

  const led=ledTexture(),ledMat=new THREE.MeshBasicMaterial({map:led,side:THREE.DoubleSide,fog:false});
  const concrete=new THREE.MeshBasicMaterial({color:0x0b0f1d,side:THREE.DoubleSide,fog:false});
  const ribs=new THREE.CanvasTexture(canvasOf(128,64,(x,w,h)=>{x.fillStyle="#090d19";x.fillRect(0,0,w,h);x.fillStyle="#1c2336";x.fillRect(0,0,9,h);x.fillRect(0,h-5,w,5);x.fillStyle="#10162a";x.fillRect(60,0,3,h);}));
  ribs.wrapS=THREE.RepeatWrapping;ribs.repeat.set(72,1);
  const steel=new THREE.MeshBasicMaterial({map:ribs,side:THREE.DoubleSide,fog:false});
  const lit=new THREE.CanvasTexture(canvasOf(256,128,(x,w,h)=>{x.fillStyle="#060912";x.fillRect(0,0,w,h);[.3,.62].forEach(f=>{for(let i=0;i<8;i++){x.fillStyle=Math.random()<.85?"#c79a62":"#5d7cae";x.fillRect(i*32+8,h*f,16,3);}});}));
  lit.wrapS=THREE.RepeatWrapping;lit.repeat.set(150,1);
  BOWL.forEach((b,i)=>{
    const col=new THREE.Color(.05+b.seat[0]*.16,.05+b.seat[1]*.16,.06+b.seat[2]*.16);
    scene.add(new THREE.Mesh(strip([b.d0,b.h0],[b.d1,b.h1]),new THREE.MeshBasicMaterial({color:col,side:THREE.DoubleSide})));
    scene.add(new THREE.Mesh(strip([b.d0,b.h0-2.1],[b.d0,b.h0]),i?ledMat:concrete));
    const n=BOWL[i+1];
    if(n)scene.add(new THREE.Mesh(strip([b.d1,b.h1],[n.d0,n.h0-2.1]),concrete));
  });
  scene.add(new THREE.Mesh(strip([0,0],[3,1]),concrete));
  scene.add(new THREE.Mesh(strip([102,92],[122,102]),steel));
  scene.add(new THREE.Mesh(strip([122,102],[122,0]),new THREE.MeshBasicMaterial({map:lit,side:THREE.DoubleSide,fog:false})));
  scene.add(new THREE.Mesh(strip([122,102],[101,107]),steel));

  const glow=glowTexture(),glowAt=(x,y,z,s,o)=>{
    const m=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:0xeaf2ff,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));
    m.position.set(x,y,z);m.scale.set(s,s,1);scene.add(m);
  };
  const beam=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
    vertexShader:"varying vec3 n;varying vec3 v;varying float g;void main(){vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);g=uv.y;gl_Position=projectionMatrix*m;}",
    fragmentShader:"varying vec3 n;varying vec3 v;varying float g;void main(){float e=pow(abs(dot(normalize(n),normalize(v))),3.);gl_FragColor=vec4(vec3(.8,.88,1.),e*g*g*.085);}"});
  [.42,1.1,2.04,2.72,3.56,4.22,5.18,5.86].forEach(t=>{
    const [x,z]=rim(t,106),y=101;
    for(let i=-3;i<=3;i++){const tx=Math.sin(t)*i*3.2,tz=-Math.cos(t)*i*3.2;glowAt(x+tx,y+1.6,z+tz,5,.95);glowAt(x+tx,y-1.6,z+tz,5,.95);}
    glowAt(x,y,z,70,.5);
    const len=Math.hypot(x,y,z)*.9,cone=new THREE.Mesh(new THREE.CylinderGeometry(5,38,len,32,1,true),beam);
    cone.position.set(x*.55,y*.55,z*.55);cone.lookAt(0,0,0);cone.rotateX(-Math.PI/2);scene.add(cone);
  });

  const boardC=document.createElement("canvas");boardC.width=512;boardC.height=240;
  const tex=new THREE.CanvasTexture(boardC);
  const vz=-(B0+74),vy=64,hub=new THREE.Group();
  hub.position.set(16,vy,vz);hub.lookAt(0,20,40);
  const frame=new THREE.Mesh(new THREE.BoxGeometry(84,40,2),new THREE.MeshBasicMaterial({color:0x050810,fog:false}));
  frame.position.z=-1.2;hub.add(frame);
  hub.add(new THREE.Mesh(new THREE.PlaneGeometry(80,37.5),new THREE.MeshBasicMaterial({map:tex,fog:false})));
  scene.add(hub);
  glowAt(16,vy,vz+8,170,.13);

  const blimpTex=new THREE.CanvasTexture(canvasOf(1024,256,(x,w,h)=>{
    x.fillStyle="#d7dbe6";x.fillRect(0,0,w,h);x.fillStyle="#7d1722";x.fillRect(0,h*.78,w,h*.22);
    x.fillStyle="#0a1430";x.font="900 120px 'Big Shoulders Display',Impact,sans-serif";x.textAlign="center";x.textBaseline="middle";
    x.fillText("BALLION",w*.25,h*.45);x.fillText("BALLION",w*.75,h*.45);
  }));
  const blimp=new THREE.Mesh(new THREE.SphereGeometry(1,32,20),new THREE.MeshBasicMaterial({map:blimpTex,fog:false}));
  blimp.scale.set(42,11,11);blimp.position.set(-150,172,-120);blimp.rotation.y=.3;scene.add(blimp);
  glowAt(-150,160,-120,18,.6);

  const scale=()=>H*PIXEL/(2*Math.tan(23*Math.PI/180))*.62;
  const crowdU={uTime:{value:0},uWave:{value:1.9},uCheer:{value:0},uScale:{value:scale()}};
  const fireU={uT:{value:0},uCount:{value:0},uScale:{value:scale()}};
  scene.add(buildCrowd(crowdU));
  const fire=buildFireworks(fireU);scene.add(fire);

  stage={gl,scene,camera,crowdU,fireU,fire,led,scale,boards:[tex],boardCtx:boardC.getContext("2d"),waveT:-99,fireT:-99};
  drawBoard("TONIGHT","BALLION","#ffb81c");
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{field.material.map=fieldTexture(W<700?1024:2048);drawBoard(...lastBoard);});
}
function pose(row){
  const k=CLIMB;let i=0;
  while(i<k.length-2&&row>=k[i+1][0])i++;
  const f=Math.min(1,(row-k[i][0])/(k[i+1][0]-k[i][0]));
  return[k[i][1]+(k[i+1][1]-k[i][1])*f,k[i][2]+(k[i+1][2]-k[i][2])*f];
}
function placeCamera(t){
  const [d,h]=pose(camRow),[x,z]=rim(SIDE,d),sway=still?0:1;
  stage.camera.position.set(x+Math.sin(t*.11)*1.3*sway,h+Math.sin(t*.17)*.3*sway,z);
  stage.camera.lookAt(0,Math.max(3,17-camRow*.12),-3);
}
function frame(now){
  raf=0;
  if(!stage)return;
  const t=now/1000;
  if(camRow!==rowTo){
    const f=Math.min(1,(now-rowT0)/rowDur),e=f<.5?4*f*f*f:1-Math.pow(-2*f+2,3)/2;
    camRow=rowFrom+(rowTo-rowFrom)*e;if(f>=1)camRow=rowTo;
  }
  stage.crowdU.uTime.value=t;
  const age=t-stage.waveT;
  stage.crowdU.uCheer.value=age<3.4?Math.min(1,age*3)*Math.min(1,(3.4-age)*2):0;
  stage.crowdU.uWave.value=1.9-age*2.3;
  const fa=t-stage.fireT;
  stage.fire.visible=fa<5;
  if(stage.fire.visible)stage.fireU.uT.value=fa;
  stage.led.offset.x=(t*.012)%1;
  placeCamera(t);
  stage.gl.render(stage.scene,stage.camera);
  if(!still||camRow!==rowTo||age<3.4||fa<5)kick();
}
let raf=0;
const kick=()=>{if(stage&&!raf&&!document.hidden)raf=requestAnimationFrame(frame);};
document.addEventListener("visibilitychange",kick);
function measure(){
  W=innerWidth;H=innerHeight;
  if(!stage)return;
  stage.gl.setSize(W,H,false);
  const c=stage.camera;
  c.aspect=W/H;c.clearViewOffset();c.updateProjectionMatrix();
  stage.crowdU.uScale.value=stage.fireU.uScale.value=stage.scale();
}
function climbTo(row,tier,ms){
  if(tier===-1)drawBoard("SCORE "+row,zoneAt(row).name.toUpperCase(),"#ffb81c");
  const now=performance.now();
  if(still){camRow=rowTo=row;kick();return;}
  rowFrom=camRow;rowTo=row;rowT0=now;rowDur=ms||Math.min(2600,900+Math.abs(row-camRow)*9);
  kick();
}
function celebrate(tier){
  if(still||!stage)return;
  const now=performance.now()/1000;
  stage.waveT=now;
  if(tier>=4){stage.fireT=now;stage.fireU.uCount.value=tier===5?6:3;}
  kick();
}
try{
  if(!window.THREE)throw new Error("no three");
  initStage();
}catch(e){stage=null;cv.style.display="none";}

/* ---------- sound ---------- */
let audio=null;
function wake(){if(!audio){try{audio=new (window.AudioContext||window.webkitAudioContext)();}catch(e){}}if(audio&&audio.state==="suspended")audio.resume();}
function tone(f,at,len,type,vol){
  if(!audio||store.muted)return;
  const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+at;
  o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.015);g.gain.exponentialRampToValueAtTime(.001,t+len);
  o.connect(g).connect(audio.destination);o.start(t);o.stop(t+len+.02);
}
const CHARGE=[392,523,659,784,659,784];
function organ(tier){CHARGE.slice(0,tier+2).forEach((f,i)=>{tone(f,i*.12,i===tier+1?.42:.14,"triangle",.17);tone(f*2,i*.12,.12,"sine",.05);});}
function thud(){tone(150,0,.13,"square",.05);}
function buzzer(){tone(110,0,.65,"sawtooth",.13);tone(117,0,.65,"square",.06);}
const tick=()=>tone(1046,0,.05,"square",.035);
const soundBtn=document.getElementById("sound");
function drawSound(){soundBtn.textContent=store.muted?"SOUND OFF":"SOUND ON";soundBtn.setAttribute("aria-pressed",String(!store.muted));}
soundBtn.onclick=()=>{store.muted=!store.muted;save();drawSound();};

/* ---------- screens ---------- */
const app=document.getElementById("app"),hud=document.getElementById("hud"),ruler=document.getElementById("ruler"),youMark=document.getElementById("you");
const scale=document.getElementById("scale"),fly=document.getElementById("fly"),pop=document.getElementById("pop"),sheet=document.getElementById("sheet");
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmtDate=d=>new Date(d+"T12:00:00Z").toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric",timeZone:"UTC"});
const PX=7;
let game=null,timer=0,clockT=0,pack="All",locked=0;
// A pixel foam finger, one character per pixel
const FINGER=["...RR...","..RRRR..","..RRRR..","..RRRR..","..RRRR..","..RRRR..",".RRRRRR.","RRRRRRRR","RRWRWWRR","RRWRRWRR","RRWRWWRR","RRWRRRRR","RRRRRRRR",".RRRRRR.","..BBBB..","..BBBB.."];
const buddy=(()=>{
  const fill={R:"#ff4d7d",W:"#fff3f7",B:"#ffc83d"};let r="";
  FINGER.forEach((row,y)=>[...row].forEach((c,x)=>{if(fill[c])r+='<rect x="'+x+'" y="'+y+'" width="1.02" height="1.02" fill="'+fill[c]+'"/>';}));
  return'<div class="buddy" aria-hidden="true"><svg viewBox="0 0 8 16" shape-rendering="crispEdges">'+r+"</svg></div>";
})();
function show(html){document.body.classList.remove("at-home");app.innerHTML=html;measure();kick();}
function chrome(on){hud.hidden=!on;ruler.hidden=!on;youMark.hidden=!on;document.body.classList.toggle("play",on);}
function countdown(){
  const o=etParts(new Date()),left=86400-(o.hour*3600+o.minute*60+o.second);
  return Math.floor(left/3600)+"h "+String(Math.floor(left%3600/60)).padStart(2,"0")+"m "+String(left%60).padStart(2,"0")+"s";
}
function startTicker(date){
  clearInterval(clockT);
  clockT=setInterval(()=>{
    if(etDate()!==date){clearInterval(clockT);home();return;}
    const el=document.getElementById("next");if(el)el.textContent=countdown();
  },1000);
}
function buildRuler(){
  let h="";
  for(let v=0;v<=MAXROW;v+=10){const big=v%50===0;h+='<div class="tk'+(big?" big":"")+'" style="bottom:'+v*PX+'px">'+(big?"<span>"+v+"</span>":"")+"</div>";}
  ZONES.forEach(z=>{h+='<div class="zn" style="bottom:'+z.start*PX+'px">── '+z.name.toUpperCase()+"</div>";});
  scale.innerHTML=h;
}
function setRuler(v){
  scale.style.transform="translateY("+(v*PX-innerHeight*.46)*1+"px)";
  scale.style.transform="translateY(calc(-46vh + "+(v*PX)+"px))";
}
function setHud(v,i,total){
  document.getElementById("hLevel").textContent=zoneAt(v).name;
  document.getElementById("hScore").textContent=Math.round(v);
  if(i==null)return;
  document.getElementById("hRound").textContent=i>=total?"CLIMB COMPLETE":"ROUND "+(i+1)+" OF "+total;
  document.getElementById("hPips").innerHTML=Array.from({length:total},(_,n)=>{
    const r=game.results[n];
    if(r)return'<i style="background:'+(r.tier>=0?TIERS[r.tier].hex:"#39445f")+'"></i>';
    return n===i?'<i class="now"></i>':"<i></i>";
  }).join("");
}
function closeSheet(){sheet.hidden=true;sheet.innerHTML="";}
function openSheet(html){sheet.innerHTML='<div class="panel"><button class="x" id="sx" type="button" aria-label="Close">×</button>'+html+"</div>";sheet.hidden=false;document.getElementById("sx").onclick=closeSheet;sheet.onclick=e=>{if(e.target===sheet)closeSheet();};}
function howSheet(){
  openSheet(`<h2>How to play</h2>
    <p>Seven prompts. ${CLOCK} seconds each. Name anything that fits. Wrong guesses cost nothing, so keep firing until the clock runs out.</p>
    <p>Everyone can name the star. The rarer your answer, the more it scores and the higher you climb.</p>
    <ul class="ladder">${TIERS.map(t=>`<li><b style="color:${t.color}">${t.name}</b><span>${t.line}</span><b>${t.pts}</b></li>`).reverse().join("")}</ul>
    <p>Answer lists come from official league records. Rarity comes from how well known each player is right now.</p>
    <p>A perfect game is 700. That puts you on the blimp.</p>`);
}
function archiveSheet(){
  const day=dayNo(etDate());
  openSheet(`<h2>Archive</h2><p>Replay an old climb. It won't change your streak.</p>
    ${day?`<div class="chips">${Array.from({length:Math.min(day,30)},(_,i)=>`<button class="pill" type="button" data-past="${day-1-i}">#${day-i}</button>`).join("")}</div>`:"<p>The first old climb shows up tomorrow.</p>"}`);
  sheet.querySelectorAll("[data-past]").forEach(b=>b.onclick=()=>{closeSheet();wake();beginPast(+b.dataset.past);});
}
function scrimSheet(){
  const leagues=["All",...new Set(BOARD.filter(p=>!DROPPED.has(p[0])&&!GONE.has(p[2])).map(p=>p[0]))];
  openSheet(`<h2>Keep climbing</h2><p>Unlimited games, as many as you want. Pick a pack.</p>
    <div class="chips">${leagues.map(l=>`<button class="pill" type="button" data-pack="${esc(l)}" aria-pressed="${l===pack}">${esc(l)}</button>`).join("")}</div>
    <button class="mini" id="scrim" type="button">▲ START ▲</button>`);
  sheet.querySelectorAll("[data-pack]").forEach(b=>b.onclick=()=>{pack=b.dataset.pack;sheet.querySelectorAll("[data-pack]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));});
  document.getElementById("scrim").onclick=()=>{closeSheet();wake();beginScrim();};
}
function home(){
  clearInterval(timer);game=null;refresh();chrome(false);closeSheet();
  const date=etDate(),day=dayNo(date),today=store.days[date];
  const action=today&&today.done?"▲ TODAY'S SCORE ▲":today?"▲ RESUME CLIMB ▲":"▲ BEGIN CLIMB ▲";
  show(`<section class="home">
    <h1 class="logo">BALLION</h1>
    <p class="strap">THE DAILY CLIMB</p>
    <p class="line">7 prompts · ${CLOCK} seconds each · rarer answers climb higher</p>
    <button class="start" id="go" type="button">${action}</button>
    <div class="meta">
      <span>CLIMB #${day+1}</span>
      <button class="mini" id="mArchive" type="button">ARCHIVE</button>
      <button class="mini" id="mScrim" type="button">UNLIMITED</button>
      <button class="mini hot" id="mParty" type="button">FUMBLE PARTY</button>
      <button class="mini" id="mHow" type="button">HOW TO PLAY</button>
    </div>
    ${today&&today.done?'<p class="line">Next climb in <b id="next">'+countdown()+"</b></p>":""}
  </section>`);
  document.body.classList.add("at-home");
  document.getElementById("go").onclick=()=>{wake();today&&today.done?ticket():beginDaily();};
  document.getElementById("mHow").onclick=howSheet;
  document.getElementById("mParty").onclick=()=>{wake();partyHome();};
  document.getElementById("mArchive").onclick=archiveSheet;
  document.getElementById("mScrim").onclick=scrimSheet;
  drawBoard("TONIGHT","BALLION","#ffb81c");
  climbTo(0,-1);
  startTicker(date);
}
function beginDaily(){
  refresh();
  const date=etDate();
  if((store.days[date]||{}).done){home();return;}
  if(store.days[date]&&store.days[date].v!==9)delete store.days[date];
  const rec=store.days[date]||(store.days[date]={v:9,results:[],done:false,startedAt:0});
  game={mode:"daily",date,prompts:dailyPrompts(dayNo(date)),results:rec.results,rec};
  clearInterval(clockT);
  round();
}
function beginPast(day){
  game={mode:"scrim",title:"Climb #"+(day+1),prompts:dailyPrompts(day),results:[],rec:{startedAt:0}};
  clearInterval(clockT);
  round();
}
function beginScrim(){
  const pool=BOARD.filter(p=>!DROPPED.has(p[0])&&!GONE.has(p[2])&&(pack==="All"||p[0]===pack));
  const order=shuffled(pool.length,Math.floor(Math.random()*2**31)).slice(0,ROUNDS);
  game={mode:"scrim",title:"Unlimited",prompts:order.map(i=>pool[i]),results:[],rec:{startedAt:0}};
  clearInterval(clockT);
  round();
}
const scoreNow=()=>rowOf(game.results);
function round(){
  const i=game.results.length,total=game.prompts.length;
  if(i>=total){finish();return;}
  const p=game.prompts[i];
  if(!game.rec.startedAt){game.rec.startedAt=Date.now();save();}
  const end=game.rec.startedAt+(CLOCK+READ)*1000;
  const score=scoreNow();
  chrome(true);setRuler(score);setHud(score,i,total);
  const tough=game.mode==="daily"&&HARD.has(p[2]);
  show(`<section class="board">
    <div class="card">
      <div class="lg">${esc(p[0])}${tough?" · final round, a tough one":""}</div>
      <h2 class="q">${esc(showQ(p[2]))}</h2>
      <p class="sub">▲ rarer answers climb higher ▲</p>${p[4]&&!(p[0]==="NHL"&&tagOf(p[2]))?'<p class="note">Counts: '+esc(p[4])+"</p>":""}
    </div>
    ${buddy}
    <div style="display:flex;flex-direction:column;gap:6px;min-width:0">
      <p class="fixit" id="fix" aria-live="polite"></p>
      <div class="tries" id="tries" aria-live="polite"></div>
      <form class="dock" id="f" autocomplete="off">
        <div class="shot" id="shot"><i aria-hidden="true">88</i><b id="clock" role="timer">${CLOCK}</b></div>
        <div class="field" id="field"><input id="guess" aria-label="Your answer" placeholder="type one answer…" maxlength="60" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></div>
        <button class="lock" type="submit">LOCK IN</button>
      </form>
    </div>
  </section>`);
  const input=document.getElementById("guess"),fix=document.getElementById("fix");
  input.focus({preventScroll:true});
  const tries=game.rec.tries||(game.rec.tries=[]);
  let pending="";
  const drawTries=()=>{document.getElementById("tries").innerHTML=tries.map(t=>"<span>"+esc(t)+"</span>").join("");};
  drawTries();
  document.getElementById("f").onsubmit=e=>{
    e.preventDefault();
    const g=input.value.trim();
    if(!g)return;
    const read=lookup(p,g);
    if(read.many){pending="";fix.textContent="More than one "+g+" fits. Add a first name.";thud();return;}
    if(read.hit){
      if(read.exact||pending===norm(g)){resolve(g,false);return;}
      pending=norm(g);fix.textContent="“"+g+"” corrects to "+read.hit.name+". Lock in again to confirm, or edit it.";
      return;
    }
    pending="";fix.textContent="“"+g+"”: no such thing on this list. Try again.";
    if(!tries.some(t=>norm(t)===norm(g)))tries.push(g);
    if(game.mode==="daily")save();
    drawTries();
    input.value="";input.focus({preventScroll:true});
    const box=document.getElementById("field");box.classList.remove("nope");void box.offsetWidth;box.classList.add("nope");
    thud();
  };
  climbTo(score,-1);
  let last=99;
  const run=()=>{
    const left=(end-Date.now())/1000,clock=document.getElementById("clock"),shot=document.getElementById("shot");
    if(!clock)return;
    const secs=Math.min(CLOCK,Math.max(0,Math.ceil(left)));
    clock.textContent=secs;
    shot.firstChild.textContent=secs<10?"8":"88";
    const hot=left<=5;shot.classList.toggle("hot",hot);document.getElementById("f").classList.toggle("late",hot);
    if(hot&&secs!==last&&secs>0){tick();shot.classList.remove("beat");void shot.offsetWidth;shot.classList.add("beat");}
    last=secs;
    if(left<=0)resolve(input.value.trim(),true);
  };
  clearInterval(timer);timer=setInterval(run,100);run();
}
function confetti(tier){
  if(still)return;
  const n=16+tier*12,cols=[TIERS[tier].hex,"#ffffff","#ff4d7d","#59e6ff"];
  let h="";
  for(let i=0;i<n;i++)h+='<i style="left:'+Math.random()*100+"%;background:"+cols[i%4]+";animation-duration:"+(1.1+Math.random()*1.5)+"s;animation-delay:"+Math.random()*.9+'s"></i>';
  pop.innerHTML=h;
  setTimeout(()=>{pop.innerHTML="";},4000);
}
function climbAnim(from,to,tier,done){
  const dur=still?0:Math.min(3200,1300+(to-from)*18);
  // tier markers the answer passes on the way up
  const marks=TIERS.slice(0,tier+1).map(t=>{
    const el=document.createElement("div");el.className="tm";el.style.bottom=(from+t.pts)*PX+"px";el.style.color=t.color;el.innerHTML="<span>◄ "+t.name.toUpperCase()+" · "+t.pts+"</span>";
    scale.appendChild(el);return{el,at:from+t.pts,hit:false};
  });
  climbTo(to,-3,dur);
  const t0=performance.now();
  const step=now=>{
    const f=dur?Math.min(1,(now-t0)/dur):1,e=1-Math.pow(1-f,2.4),v=from+(to-from)*e;
    setRuler(v);setHud(v);
    marks.forEach(m=>{if(!m.hit&&v>=m.at-.5){m.hit=true;m.el.classList.add("hit");tone(420+m.at-from*0+m.at*.3,0,.09,"square",.05);}});
    if(f<1)requestAnimationFrame(step);
    else{setTimeout(()=>{marks.forEach(m=>m.el.remove());},300);done();}
  };
  requestAnimationFrame(step);
}
function resolve(guess,expired){
  clearInterval(timer);
  const i=game.results.length,p=game.prompts[i];
  const read=guess?lookup(p,guess):{},hit=read.many?null:read.hit;
  const tries=game.rec.tries||[];
  if(!hit&&guess&&!tries.some(t=>norm(t)===norm(guess)))tries.push(guess);
  const from=scoreNow();
  const res={q:p[2],lg:p[0],guess:hit?guess:"",name:hit?hit.name:"",tier:hit?hit.tier:-1,pts:hit?TIERS[hit.tier].pts:0,expired:!hit,misses:tries.length};
  game.results.push(res);
  game.rec.startedAt=0;game.rec.tries=[];
  const total=game.prompts.length,over=game.results.length>=total;
  if(game.mode==="daily"){if(over)game.rec.done=true;save();}
  const to=scoreNow(),t=hit?TIERS[hit.tier]:null;
  const reveal=()=>{
    fly.hidden=true;fly.innerHTML="";
    setHud(to,game.results.length,total);setRuler(to);
    const title=t?t.name:"Shot clock";
    show(`<section class="reveal" aria-live="polite">
      <h2 class="tier${title.length>11?" long":""}" style="color:${t?t.color:"var(--foul)"}">${title}</h2>
      <p class="said">${t?"“"+esc(res.name)+"”":tries.length?tries.length+(tries.length===1?" guess, none on the list":" guesses, none on the list"):"Nothing landed"}</p>
      <p class="gain">+${res.pts} PTS${t?" · <b>"+esc(zoneAt(to).name)+"</b>":""}</p>
      <p class="quip">${t?t.line:"The buzzer beat you to it."}</p>
      <p class="landmark">${t?esc(landmark(to)):""}</p>
      <button class="go" id="next-btn" type="button">${over?"FINAL SCORE ▲":"CLIMB ▲"}</button>
    </section>`);
    const btn=document.getElementById("next-btn");
    locked=Date.now()+350;
    btn.focus({preventScroll:true});
    btn.onclick=()=>{if(Date.now()<locked)return;over?finish():round();};
    if(t){celebrate(res.tier);organ(res.tier);confetti(res.tier);drawBoard("+"+t.pts+" PTS",t.name.toUpperCase(),t.hex);}
    else{buzzer();drawBoard("SHOT CLOCK","NO GOOD","#ff5a5f");}
  };
  app.innerHTML="";
  if(!t){reveal();return;}
  fly.innerHTML=buddy+'<span class="tag">“'+esc(res.name)+'” ▲</span>';fly.hidden=false;
  climbAnim(from,to,res.tier,reveal);
}
// Rank among the day's players. Scores go through one locked-down database function, and the game never depends on it.
const SB_URL="https://YOUR_PROJECT.supabase.co",SB_KEY="YOUR_PUBLISHABLE_KEY",RANK_MIN=20;
let rankLine="";
const ordinal=n=>n+(n%100>=11&&n%100<=13?"th":{1:"st",2:"nd",3:"rd"}[n%10]||"th");
function playerId(){
  try{let id=localStorage.getItem("ballion:player");if(!id){id=crypto.randomUUID();localStorage.setItem("ballion:player",id);}return id;}catch(e){return "";}
}
async function showRank(date,score){
  rankLine="";
  const id=playerId();
  if(!SB_URL||!id)return;
  try{
    const r=await fetch(SB_URL+"/rest/v1/rpc/submit_score",{method:"POST",headers:{"Content-Type":"application/json",apikey:SB_KEY,Authorization:"Bearer "+SB_KEY},body:JSON.stringify({p_day:date,p_player:id,p_score:score})});
    if(!r.ok)return;
    const d=await r.json(),box=document.getElementById("rank");
    if(!box||!d||!d.total||d.total<RANK_MIN)return;
    rankLine="Top "+d.pct+"% · "+ordinal(d.rank)+" of "+d.total;
    box.innerHTML=`<p class="lvl" style="color:var(--cyan)">TOP ${+d.pct}% TODAY</p><p class="flav">You placed ${ordinal(+d.rank)} of ${+d.total} players</p>`;
  }catch(e){}
}
function shareText(n,rs){
  const s=rowOf(rs),home=/^https?:/.test(location.protocol)&&!/claude|anthropic|localhost/.test(location.hostname)?"\n"+location.origin:"";
  return "BALLION #"+n+"\nScore "+s+" · "+zoneAt(s).name+(rankLine?"\n"+rankLine:"")+"\n"+rs.map(r=>r.tier>=0?TIERS[r.tier].box:"⬛").join("")+home;
}
function yourPick(r){
  if(r.tier>=0)return esc(r.name)+" · "+TIERS[r.tier].name;
  return r.misses?r.misses+(r.misses===1?" wrong guess":" wrong guesses"):"No answer";
}
function endHtml(rs,title,extra){
  const s=rowOf(rs),z=zoneAt(s),hits=rs.filter(r=>r.tier>=0).length;
  const pct=v=>Math.min(100,v/MAXROW*100);
  return `<section class="end">
    <div class="top">
      <p class="lit">BALLION</p>
      <small>${esc(title.toUpperCase())} COMPLETE</small>
      <p class="score" id="big" data-s="${s}">${s}</p>
      <span class="of">OUT OF ${MAXROW} · ${hits} OF ${rs.length} LANDED</span>
      <div id="rank"></div>
      <p class="lvl">${z.name}</p>
      <p class="flav">${z.line}</p>
    </div>
    <div class="sect" aria-label="Score track">
      <div class="track"><div class="bar"></div><div class="fill" style="width:${pct(s)}%"></div><div class="pin" style="left:${Math.max(4,Math.min(96,pct(s)))}%">YOU ▼</div>
      ${[0,100,200,300,400,500,600,700].map(v=>`<div class="lab" style="left:${Math.max(2,Math.min(98,pct(v)))}%">${v}</div>`).join("")}</div>
    </div>
    <div class="sect">
      <h2>Climb log</h2>
      <div class="glog" role="img" aria-label="Points in each round: ${rs.map(r=>r.pts).join(", ")}">${rs.map((r,i)=>`<div class="gb"><span>${r.pts}</span><i style="height:${r.pts?Math.max(8,r.pts*.74):3}px;background:${r.tier>=0?TIERS[r.tier].hex:"#39445f"}"></i><b>${i+1}</b></div>`).join("")}</div>
    </div>
    <div class="sect">
      <h2>The seating chart</h2>
      <ul class="seats">${ZONES.map((c,i)=>{
        const n=ZONES[i+1],here=z===c;
        return `<li class="${here?"here":""}"><b style="font-weight:400">${n?c.start+"–"+(n.start-1):c.start}</b><span>${c.name}</span><span>${here?"◄ you":c.tag}</span></li>`;
      }).reverse().join("")}</ul>
    </div>
    ${extra}
    <div class="sect" aria-label="All answers">
      <h2>The full roster</h2>
      <p class="book" style="text-align:left">Tap a round for every answer.</p>
      <ol class="rounds">${rs.map((r,i)=>`<li><details class="rd" data-q="${esc(r.q)}" data-pick="${esc(r.name)}"><summary><span class="rn">${i+1}</span><span class="rq">${esc(showQ(r.q))}<small>${yourPick(r)}</small></span><span class="rp" style="color:${r.tier>=0?TIERS[r.tier].color:"var(--muted)"}">${r.pts}</span></summary><div class="rbody"></div></details></li>`).join("")}</ol>
    </div>
  </section>`;
}
function countUp(){
  const el=document.getElementById("big");
  if(!el||still)return;
  const s=+el.dataset.s,t0=performance.now();
  const step=now=>{
    const f=Math.min(1,(now-t0)/1400);
    el.textContent=Math.round(s*(1-Math.pow(1-f,3)));
    if(f<1&&el.isConnected)requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function wireRoster(){
  app.querySelectorAll(".rd").forEach(d=>d.addEventListener("toggle",()=>{
    if(!d.open||d.dataset.ready)return;
    d.dataset.ready="1";
    const body=d.querySelector(".rbody"),p=BOARD.find(x=>x[2]===d.dataset.q);
    if(!p){body.textContent="This prompt has left the rotation.";return;}
    const all=[...indexOf(p)].sort((x,y)=>y.tier-x.tier||x.name.localeCompare(y.name));
    const id="find-"+hash(d.dataset.q);
    let tier=-1,term="";
    const tabs=[[-1,"All",all.length],...[5,4,3,2,1,0].map(t=>[t,TIERS[t].name,all.filter(e=>e.tier===t).length]).filter(x=>x[2])];
    body.innerHTML='<div class="chips">'+tabs.map(([t,n,c])=>'<button class="pill" type="button" data-t="'+t+'" aria-pressed="'+(t===-1)+'">'+n+" "+c.toLocaleString()+"</button>").join("")+'</div><input class="rfind" id="'+id+'" aria-label="Search all answers" placeholder="Search all answers…" autocomplete="off"><ul class="ans"></ul>';
    const list=body.querySelector(".ans");
    const paint=()=>{
      const q=norm(term),rows=all.filter(e=>(tier<0||e.tier===tier)&&(!q||norm(e.name).includes(q)));
      const shown=rows.slice(0,150);
      list.innerHTML=shown.map(e=>'<li class="'+(e.name===d.dataset.pick?"you":"")+'"><i style="background:'+TIERS[e.tier].color+'"></i><span>'+esc(e.name)+(e.name===d.dataset.pick?" ◄ you":"")+"</span><b>+"+TIERS[e.tier].pts+"</b></li>").join("")+(rows.length>150?'<li class="more">'+shown.length+" of "+rows.length.toLocaleString()+" answers. Search to find the rest.</li>":"")||'<li class="none">No answers match that search.</li>';
    };
    body.querySelectorAll(".pill").forEach(b=>b.onclick=()=>{tier=+b.dataset.t;body.querySelectorAll(".pill").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));paint();});
    body.querySelector(".rfind").oninput=e=>{term=e.target.value;paint();};
    paint();
  }));
}
function finish(){
  clearInterval(timer);
  if(game&&game.mode==="scrim"){
    const rs=game.results,s=rowOf(rs);
    chrome(false);
    show(endHtml(rs,game.title||"Unlimited",`<div class="acts"><button class="copy" id="again" type="button">PLAY ANOTHER</button><button class="mini" id="back" type="button">HOME</button></div>`));
    wireRoster();countUp();
    document.getElementById("again").onclick=()=>{beginScrim();};
    document.getElementById("back").onclick=home;
    window.scrollTo(0,0);climbTo(s,-1);return;
  }
  ticket(game.date);
}
function ticket(date=etDate()){
  const rec=store.days[date];
  if(!rec||!rec.done){home();return;}
  const rs=rec.results,s=rowOf(rs),n=dayNo(date)+1,st=stats();
  game=null;chrome(false);
  show(endHtml(rs,"Climb #"+n,`<div class="acts"><button class="copy" id="share" type="button">COPY RESULT</button><button class="mini" id="more" type="button">UNLIMITED</button><button class="mini" id="back" type="button">HOME</button></div><div id="shared"></div>`)+`<section class="end" style="padding-top:0"><div class="sect"><p class="book">STREAK <b>${st.streak}</b> · PLAYED <b>${st.played}</b> · AVG <b>${st.avg}</b> · BEST <b>${st.best}</b></p><p class="book">NEXT CLIMB IN <b id="next">${countdown()}</b></p></div></section>`);
  wireRoster();countUp();
  document.getElementById("back").onclick=home;
  document.getElementById("more").onclick=()=>{home();scrimSheet();};
  document.getElementById("share").onclick=()=>{
    const text=shareText(n,rs),box=document.getElementById("shared");
    const fall=()=>{box.innerHTML='<textarea id="sharebox" class="fallback" rows="3" readonly aria-label="Your result, ready to copy"></textarea>';const a=document.getElementById("sharebox");a.value=text;a.select();};
    try{navigator.clipboard.writeText(text).then(()=>{box.innerHTML='<span class="toast">Copied. Go brag.</span>';},fall);}catch(e){fall();}
  };
  window.scrollTo(0,0);climbTo(s,-1);startTicker(etDate());
  showRank(date,s);
}

/* ---------- fumble party ---------- */
// Live multiplayer with no server of our own: the host's browser runs the game and everyone connects to it directly.
const PEERJS="https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js";
const LIVES=2,HEART_AT=200,MAXP=10;
const PT={peer:null,conns:new Map(),host:false,code:"",myId:"",name:"",S:null,toHost:null,prompt:null,end:0,loop:0,screen:"",lastNote:0,left:false};
const FOOTBALL=(()=>{
  const map=["...BBBBBB...","..BBBBBBBB..",".BBWBWBWBBB.","BBBWWWWWWBBB","BBBWBWBWBBBB",".BBBBBBBBBB.","..BBBBBBBB..","...BBBBBB..."];
  let r="";map.forEach((row,y)=>[...row].forEach((c,x)=>{if(c!==".")r+='<rect x="'+x+'" y="'+y+'" width="1.02" height="1.02" fill="'+(c==="B"?"#9a5a2c":"#f1f6ff")+'"/>';}));
  return'<svg viewBox="0 0 12 8" shape-rendering="crispEdges" aria-hidden="true">'+r+"</svg>";
})();
const loadPeer=()=>new Promise((res,rej)=>{
  if(window.Peer)return res();
  if(!window.RTCPeerConnection)return rej(new Error("norc"));
  const s=document.createElement("script");s.src=PEERJS;s.onload=()=>res();s.onerror=()=>rej(new Error("noload"));document.head.appendChild(s);
});
const partyPool=()=>BOARD.filter(p=>!HARD.has(p[2])&&!DROPPED.has(p[0])&&!GONE.has(p[2])&&!isNiche(p)&&!isTooHard(p)&&indexOf(p).length>=25);
function partyHome(code,msg){
  clearInterval(timer);clearInterval(clockT);game=null;chrome(false);closeSheet();partyLeave(true);
  let saved="";try{saved=localStorage.getItem("ballion:name")||"";}catch(e){}
  show(`<section class="home">
    <h1 class="logo small">BALLION</h1>
    <p class="strap">FUMBLE PARTY</p>
    <p class="line">Name an answer and pass the ball before the buzzer. Last fan standing wins.</p>
    <div class="party-box">
      <label class="pl-lab" for="pname">YOUR NAME</label>
      <input class="pfield" id="pname" maxlength="16" value="${esc(saved)}" placeholder="what the crowd calls you" autocomplete="off">
      <button class="start" id="phost" type="button">▲ HOST A ROOM ▲</button>
      <div class="pjoin"><input class="pfield" id="pcode" maxlength="4" value="${esc(code||"")}" placeholder="ROOM CODE" autocomplete="off" autocapitalize="characters"><button class="go" id="pjoin" type="button">JOIN</button></div>
      <p class="fixit" id="pmsg" aria-live="polite">${esc(msg||"")}</p>
      <button class="mini" id="pback" type="button">BACK</button>
    </div>
    <ul class="ptips"><li>Answer before the buzzer, or you lose a heart.</li><li>No repeating an answer on the same question.</li><li>Rare answers fill your meter. Full meter, extra heart.</li></ul>
  </section>`);
  const nm=()=>{const v=document.getElementById("pname").value.trim();try{localStorage.setItem("ballion:name",v);}catch(e){}return v;};
  const need=()=>{const v=nm();if(!v){document.getElementById("pmsg").textContent="Pick a name first.";document.getElementById("pname").focus();}return v;};
  document.getElementById("phost").onclick=()=>{const n=need();if(n){wake();hostRoom(n);}};
  document.getElementById("pjoin").onclick=()=>{const n=need();const c=document.getElementById("pcode").value.trim().toUpperCase();if(!n)return;if(c.length!==4){document.getElementById("pmsg").textContent="Room codes are four letters.";return;}wake();joinRoom(n,c);};
  document.getElementById("pback").onclick=home;
}
function partyFail(e){
  const m=e&&e.type==="peer-unavailable"?"No room with that code. Check it with your host.":e&&e.message==="norc"?"Fumble Party needs the full site. It can't run inside this preview.":"Couldn't connect. Check your connection and try again.";
  const c=PT.code;partyHome(e&&e.type==="peer-unavailable"?c:"",m);
}
function partyLeave(quiet){
  clearInterval(PT.loop);
  PT.left=true;
  try{PT.conns.forEach(c=>c.close());if(PT.toHost)PT.toHost.close();if(PT.peer)PT.peer.destroy();}catch(e){}
  Object.assign(PT,{peer:null,conns:new Map(),host:false,code:"",myId:"",S:null,toHost:null,prompt:null,screen:""});
  PT.left=false;
}
function hostRoom(name){
  loadPeer().then(()=>{
    const code=Array.from({length:4},()=>"ABCDEFGHJKLMNPQRSTUVWXYZ"[Math.floor(Math.random()*24)]).join("");
    const peer=new Peer("ballion-party-"+code);
    Object.assign(PT,{peer,host:true,code,name,myId:"host"});
    peer.on("open",()=>{
      PT.S={phase:"lobby",code,players:[{id:"host",name,hearts:LIVES,meter:0,out:false,best:0}],q:"",lg:"",used:[],turn:"",round:0,note:"",kind:"",seq:0,left:0,fuse:0,typing:"",winner:""};
      startLoop();push();
    });
    peer.on("connection",c=>{
      c.on("data",d=>hostMsg(c,d));
      c.on("close",()=>dropPlayer(c.peer));
    });
    peer.on("error",e=>{if(!PT.S)partyFail(e);});
  }).catch(partyFail);
}
function joinRoom(name,code){
  loadPeer().then(()=>{
    const peer=new Peer();
    Object.assign(PT,{peer,host:false,code,name});
    peer.on("open",id=>{
      PT.myId=id;
      const c=peer.connect("ballion-party-"+code,{reliable:true});
      PT.toHost=c;
      c.on("open",()=>c.send({t:"join",name}));
      c.on("data",d=>{if(d.t==="state"){PT.S=d.s;PT.end=Date.now()+d.s.left;render();}if(d.t==="full")partyHome("",d.msg);});
      c.on("close",()=>{if(PT.S&&!PT.left)partyHome("","The host left the room.");});
    });
    peer.on("error",partyFail);
    startLoop();
  }).catch(partyFail);
}
function push(){
  const S=PT.S;if(!S)return;
  S.left=Math.max(0,PT.end-Date.now());
  PT.conns.forEach(c=>{if(c.open)c.send({t:"state",s:S});});
  render();
}
function hostMsg(c,d){
  const S=PT.S;if(!S)return;
  if(d.t==="join"){
    if(S.phase!=="lobby"||S.players.length>=MAXP){c.send({t:"full",msg:S.phase==="lobby"?"That room is full.":"That game already started."});return;}
    PT.conns.set(c.peer,c);
    S.players.push({id:c.peer,name:String(d.name).slice(0,16),hearts:LIVES,meter:0,out:false,best:0});
    push();
  }
  if(d.t==="guess")hostGuess(c.peer,String(d.text).slice(0,60));
  if(d.t==="typing"&&S.turn===c.peer){S.typing=String(d.text).slice(0,40);PT.conns.forEach(x=>{if(x.open&&x.peer!==c.peer)x.send({t:"state",s:{...S,left:Math.max(0,PT.end-Date.now())}});});render();}
}
function dropPlayer(id){
  const S=PT.S;if(!S)return;
  PT.conns.delete(id);
  const p=S.players.find(x=>x.id===id);if(!p)return;
  if(S.phase==="lobby")S.players=S.players.filter(x=>x!==p);
  else{p.out=true;p.hearts=0;S.note=p.name+" left the game.";S.kind="left";S.seq++;if(!checkOver()&&S.turn===id)nextTurn(true);}
  push();
}
const alive=()=>PT.S.players.filter(p=>!p.out);
function newQuestion(){
  const S=PT.S,pool=partyPool();
  let p=pool[Math.floor(Math.random()*pool.length)];
  for(let i=0;i<20&&p[2]===S.q;i++)p=pool[Math.floor(Math.random()*pool.length)];
  PT.prompt=p;S.q=p[2];S.lg=p[0];S.used=[];
}
function nextTurn(fresh){
  const S=PT.S,list=alive();
  const at=S.players.findIndex(p=>p.id===S.turn);
  let i=at;
  for(let k=0;k<S.players.length;k++){i=(i+1)%S.players.length;if(!S.players[i].out)break;}
  S.turn=S.players[i].id;
  S.round++;S.typing="";
  S.fuse=Math.max(7,16-S.round*.25);
  PT.end=Date.now()+S.fuse*1000;
}
function startParty(){
  const S=PT.S;
  S.players.forEach(p=>{p.hearts=LIVES;p.meter=0;p.out=false;p.best=0;});
  const order=shuffled(S.players.length,Math.floor(Math.random()*2**31));S.players=order.map(i=>S.players[i]);
  S.phase="play";S.round=0;S.note="Ball is live!";S.kind="start";S.seq++;S.turn=S.players[S.players.length-1].id;S.winner="";
  newQuestion();nextTurn();push();
}
function checkOver(){
  const S=PT.S,list=alive();
  if(list.length>1)return false;
  S.phase="over";S.winner=list[0]?list[0].name:"Nobody";S.note="";PT.end=0;
  return true;
}
function hostGuess(id,text){
  const S=PT.S;if(S.phase!=="play"||S.turn!==id)return;
  const me=S.players.find(p=>p.id===id),read=lookup(PT.prompt,text);
  const tell=(n,k)=>{S.note=n;S.kind=k;S.seq++;};
  if(read.many){tell("More than one "+text+" fits. Add a first name.","retry");push();return;}
  if(!read.hit){tell("“"+text+"” isn't on the list.","retry");push();return;}
  if(S.used.includes(read.hit.name)){tell(read.hit.name+" is already taken.","retry");push();return;}
  const t=TIERS[read.hit.tier];
  S.used.unshift(read.hit.name);
  me.meter+=t.pts;me.best=Math.max(me.best,t.pts);
  let extra="";
  if(me.meter>=HEART_AT){me.meter-=HEART_AT;me.hearts=Math.min(LIVES+2,me.hearts+1);extra=" Extra heart!";}
  tell(me.name+": "+read.hit.name+" · "+t.name+" +"+t.pts+extra,"hit"+read.hit.tier);
  nextTurn();push();
}
function explode(){
  const S=PT.S,me=S.players.find(p=>p.id===S.turn);
  me.hearts--;
  if(me.hearts<=0)me.out=true;
  S.note=me.name+" FUMBLED!";S.kind="boom";S.seq++;
  if(checkOver()){push();return;}
  newQuestion();nextTurn();push();
}
function startLoop(){
  clearInterval(PT.loop);
  PT.loop=setInterval(()=>{
    const S=PT.S;if(!S||S.phase!=="play")return;
    const left=(PT.end-Date.now())/1000;
    const b=document.getElementById("clock"),r=document.getElementById("ring");
    if(b&&r){const sec=Math.max(0,Math.ceil(left));b.textContent=sec;const hot=left<=3;b.classList.toggle("hot",hot);r.classList.toggle("hot",hot);r.setAttribute("stroke-dashoffset",String(176*(1-Math.max(0,Math.min(1,left/S.fuse)))));if(hot&&sec!==PT.lastTick&&sec>0)tick();PT.lastTick=sec;}
    if(PT.host&&left<=0)explode();
  },100);
}
function sendGuess(text){
  if(PT.host)hostGuess("host",text);else if(PT.toHost&&PT.toHost.open)PT.toHost.send({t:"guess",text});
}
function render(){
  const S=PT.S;if(!S)return;
  if(S.phase==="lobby")renderLobby();
  else if(S.phase==="play")renderPlay();
  else renderOver();
  if(S.seq!==PT.seenSeq){
    PT.seenSeq=S.seq;
    if(S.kind==="boom"){buzzer();}
    else if(S.kind&&S.kind.startsWith("hit")){const t=+S.kind.slice(3);tone(520+t*90,0,.12,"square",.06);if(t>=4){celebrate(t);organ(t);}}
    else if(S.kind==="retry")thud();
  }
}
function renderLobby(){
  const S=PT.S;
  const link=location.origin&&/^https?:/.test(location.protocol)?location.origin+location.pathname+"?join="+S.code:"";
  show(`<section class="home">
    <p class="strap">ROOM CODE</p>
    <h1 class="logo small" id="rcode">${S.code}</h1>
    ${link?`<button class="mini" id="plink" type="button">COPY INVITE LINK</button>`:""}
    <div class="party-box">
      <p class="pl-lab">PLAYERS ${S.players.length}/${MAXP}</p>
      <ul class="plist">${S.players.map(p=>`<li>${esc(p.name)}${p.id===PT.myId?" ◄ you":""}</li>`).join("")}</ul>
      ${PT.host?`<button class="start" id="pstart" type="button"${S.players.length<2?" disabled":""}>${S.players.length<2?"WAITING FOR PLAYERS":"▲ START ▲"}</button>`:'<p class="line">Waiting for the host to start.</p>'}
      <button class="mini" id="pquit" type="button">LEAVE</button>
    </div>
  </section>`);
  PT.screen="lobby";
  const b=document.getElementById("pstart");if(b)b.onclick=startParty;
  document.getElementById("pquit").onclick=()=>{partyLeave();home();};
  const c=document.getElementById("plink");if(c)c.onclick=()=>{try{navigator.clipboard.writeText(link).then(()=>{c.textContent="COPIED";});}catch(e){}};
}
function chipsHtml(S){
  return S.players.map(p=>`<li class="${p.id===S.turn?"on":""}${p.out?" gone":""}"><b>${esc(p.name)}${p.id===PT.myId?" (you)":""}</b><span>${p.out?"OUT":"♥".repeat(Math.max(0,p.hearts))}</span><i style="width:${Math.min(100,p.meter/HEART_AT*100)}%"></i></li>`).join("");
}
function renderPlay(){
  const S=PT.S,mine=S.turn===PT.myId,who=S.players.find(p=>p.id===S.turn);
  if(PT.screen!=="play"){
    PT.screen="play";
    show(`<section class="board party">
      <ul class="chips2" id="pchips"></ul>
      <div class="card"><div class="lg" id="plg"></div><h2 class="q" id="pq"></h2></div>
      <div class="ballbox"><div class="ball" id="pball">${FOOTBALL}</div><p class="turn" id="pturn"></p><p class="typing" id="ptype"></p></div>
      <div style="display:flex;flex-direction:column;gap:6px;min-width:0">
        <p class="fixit" id="pnote" aria-live="polite"></p>
        <div class="tries used" id="pused"></div>
        <form class="dock" id="pf" autocomplete="off">
          <div class="dial"><svg viewBox="0 0 62 62"><circle cx="31" cy="31" r="28"/><circle class="run" id="ring" cx="31" cy="31" r="28" stroke-dasharray="176" stroke-dashoffset="0"/></svg><b id="clock" role="timer"></b></div>
          <div class="field" id="field"><input id="pguess" aria-label="Your answer" maxlength="60" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></div>
          <button class="lock" id="plock" type="submit">PASS</button>
        </form>
      </div>
    </section>`);
    const inp=document.getElementById("pguess");
    document.getElementById("pf").onsubmit=e=>{e.preventDefault();const g=inp.value.trim();if(g&&PT.S.turn===PT.myId){sendGuess(g);inp.value="";}inp.focus({preventScroll:true});};
    inp.oninput=()=>{if(PT.S.turn===PT.myId){if(PT.host){PT.S.typing=inp.value;push();}else if(PT.toHost&&PT.toHost.open)PT.toHost.send({t:"typing",text:inp.value});}};
  }
  document.getElementById("pchips").innerHTML=chipsHtml(S);
  document.getElementById("plg").textContent=S.lg;
  document.getElementById("pq").textContent=showQ(S.q);
  const inp=document.getElementById("pguess");
  const wasMine=!inp.disabled;
  inp.disabled=!mine;document.getElementById("plock").disabled=!mine;
  inp.placeholder=mine?"your answer, quick!":esc(who?who.name:"")+" has the ball";
  if(mine&&!wasMine){inp.value="";inp.focus({preventScroll:true});}
  document.getElementById("pturn").textContent=mine?"YOU HAVE THE BALL":(who?who.name.toUpperCase():"")+" HAS THE BALL";
  document.getElementById("ptype").textContent=mine?"":S.typing||"";
  const note=document.getElementById("pnote");note.textContent=S.note;note.className="fixit"+(S.kind==="boom"?" boom":"");
  document.getElementById("pused").innerHTML=S.used.slice(0,8).map(n=>"<span>"+esc(n)+"</span>").join("");
  document.getElementById("pball").className="ball"+(mine?" live":"");
  climbTo(Math.min(690,S.round*12),-3,900);
}
function renderOver(){
  const S=PT.S;
  PT.screen="over";
  const rank=[...S.players].sort((a,b)=>(b.out?0:1)-(a.out?0:1)||b.best-a.best);
  show(`<section class="reveal" aria-live="polite">
    <p class="strap">GAME OVER</p>
    <h2 class="tier long" style="color:var(--t5)">${esc(S.winner)} wins</h2>
    <p class="quip">${S.round} passes before the last whistle.</p>
    <ul class="plist">${rank.map(p=>`<li>${esc(p.name)}${p.best?" · best play +"+p.best:""}</li>`).join("")}</ul>
    ${PT.host?'<button class="go" id="pagain" type="button">PLAY AGAIN ▲</button>':'<p class="line">Waiting for the host to start another.</p>'}
    <button class="mini" id="pquit" type="button">LEAVE</button>
  </section>`);
  const a=document.getElementById("pagain");if(a)a.onclick=()=>{startParty();};
  document.getElementById("pquit").onclick=()=>{partyLeave();home();};
  celebrate(5);
}

/* ---------- boot ---------- */
addEventListener("resize",()=>{measure();kick();setRuler(game?rowOf(game.results):0);});
drawSound();
buildRuler();
(function boot(){
  const today=store.days[etDate()];
  if(today&&!today.done&&(today.results.length||today.startedAt))beginDaily();
  else if(/[?&]join=([A-Za-z]{4})/.test(location.search))partyHome(RegExp.$1.toUpperCase());
  else home();
})();
