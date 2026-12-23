'use strict';
// Bushi Wrapped 1.0
const WRAPPED_VERSION='1.0.5';
const $=id=>document.getElementById(id), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pct=(n,d)=>d?(100*n/d).toFixed(1)+'%':'0%';
const stat=(v,label)=>`<div class="card"><div class="number">${esc(v)}</div><div class="label">${esc(label)}</div></div>`;
const frame=(tag,title,body)=>`<div class="eyebrow">${esc(tag)}</div><h1 class="headline">${title}</h1>${body}`;
let auditRows=[],slides=[],index=0,summary=null,currentData=null,exportScope="all",selectedPrizeIndex=0,cupOnly=false,rivalMeta='all',venueCupOnly=false,streakCupOnly=false,metaCupOnly=false,monthCupOnly=false,monthYear="all";
// Restore the user's display preference without affecting exported data.
const applyTheme=mode=>{const light=mode==='light';document.body.classList.toggle('light-mode',light);const b=$('themeToggle');if(b){b.textContent=light?'Dark mode':'Light mode';b.setAttribute('aria-pressed',String(light));b.title=light?'Switch to dark mode':'Switch to light mode';}};
let preferredTheme='dark';try{preferredTheme=localStorage.getItem('hocg-wrapped-theme')==='light'?'light':'dark';}catch(_){}
applyTheme(preferredTheme);
$('themeToggle').addEventListener('click',()=>{const next=document.body.classList.contains('light-mode')?'dark':'light';applyTheme(next);try{localStorage.setItem('hocg-wrapped-theme',next);}catch(_){}});

const img=(file,alt,cls='')=>`<img src="assets/${encodeURIComponent(file)}" alt="${esc(alt)}" class="${cls}" loading="lazy">`;
const cardArt={
 'HBP01-050':'EN_hBP01-050_P_02.png','HBP01-070':'EN_hBP01-070_02_P.png','HBP01-108':'EN_hBP01-108_P.png',
 'HBP02-011':'EN_hBP02-011_P.png','HBP03-004':'EN_hBP03-004_P.png','HBP03-030':'EN_hBP03-030_P.png','HBP03-050':'EN_hBP03-050_P.png','HBP03-059':'EN_hBP03-059_P.png',
 'HBP04-048':'EN_hBP04-048_P.png','HBP05-037':'EN_hBP05-037_P.png','HBP05-040':'EN_hBP05-040_P.png','HBP05-074':'EN_hBP05-074_P_02.png',
 'HBP06-013':'EN_hBP06-013_P.png','HBP06-020':'EN_hBP06-020_P.png','HBP06-041':'EN_hBP06-041_P02.png','HBP06-060':'EN_hBP06-060_P.png','HBP06-090':'EN_hBP06-090_P.png',
 'HBP07-100':'EN_hBP07-100_P.png','HSD12-015':'EN_hSD12-015_P.png','HSD13-009':'EN_hSD13-009_P.png','HSD13-013':'EN_hSD13-013_P.png','HSD12-007':'EN_hSD12-007_P.png','HSD12-011':'EN_hSD12-011_P.png','HSD13-007':'EN_hSD13-007_P.png','HY03-018':'EN_hY03-018_P.png','HY04-015':'EN_hY04-015_P.png'};
const cupRules=[
 [/elite spark entry cup/i,{winner:'FUWAMOCO Entry Cup Playmat',mat:'eliteSparkMat.jpg',pack:'01'}],
 [/curious universe entry cup/i,{winner:'Shiori Novella & Koseki Bijou Entry Cup Playmat',mat:'curiousUniverseMat.png',pack:'02'}],
 [/enchant regalia entry cup/i,{winner:'Nerissa Ravencroft Entry Cup Playmat',mat:'enchantRegaliaMat.jpg',packByMonth:true}],
 [/ayakashi vermilion entry cup/i,{winner:'Hakos Baelz Entry Cup Playmat',mat:'ayakashiVermillionMat.png',participation:'Hakos Baelz hBP06-041 PR'}],
 [/diva fever selection cup/i,{winner:'Diva Fever Selection Cup Playmat',mat:'divaFeverMat.png',participation:'Frontier Spirit hBP07-100 PR'}],
 [/bloom cup.*yukihana lamy/i,{winner:'Yukihana Lamy hBP04-048 PR',top8:'Omaru Polka hBP01-070 PR',packByMonth:true}],
 [/bloom cup.*raora panthera/i,{winner:'Raora Panthera hBP06-013 PR',top8:'Kazama Iroha hBP01-050 PR',participation:'miComet hBP05-040 PR'}],
 [/bloom cup.*isaki riona/i,{winner:'Isaki Riona hBP06-020 PR',top8:'FUWAMOCO hBP03-050 PR',participation:'A Group of Criminals That Escaped from The Cell hSD12-015 PR'}],
 [/bloom cup.*hoshimachi suisei/i,{winner:'Hoshimachi Suisei hBP05-037 PR',top8:'Robocosan hBP03-059 PR',participation:'Friendly PC hBP05-074 PR'}],
 [/bloom\s+cup\s+dx\s+25\s*[-–]\s*26\s+challenge(?![^\n]*final)/i,{winner:'Sakura Miko hBP03-030 PR',top8:'Shirakami Fubuki hBP02-011 PR',participation:'So, That Makes You My Enemy hBP01-108 PR',mat:'bloomCupDXMat.png'}],
 [/bloom cup dx(?: 26 challenge|\s+challenge\s+season\s*2)(?!.*final)/i,{winner:'Todoroki Hajime & Hakos Baelz Playmat',mat:'bloomCupDXMat.png',top8:'Kazama Iroha hBP01-050 PR',participation:'miComet hBP05-040 PR'}]
];
const finalEvents=[{label:'Bloom Cup DX 25-26 Final Challenge',pattern:/bloom cup dx 25-26 final challenge/i,start:'2026-06-27',end:'2026-06-28',video:'8ic_-94YZv0',card:'Bloom Stage hBP06-090 PR',mat:'bloomCupDXJuneMat.png'},
 {label:'Bloom Cup DX 26 Final Challenge',pattern:/bloom cup dx 26 final challenge/i,start:'2026-10-11',end:'2026-10-13',video:'kjZEIPZpF14',card:'Friendly PC hBP05-074 PR',mat:'bloomCupDXOctMat.png'}];
function show(){if(!slides.length)return;index=(index+slides.length)%slides.length;$('slide').innerHTML=slides[index];$('slide').style.animation='none';void $('slide').offsetWidth;$('slide').style.animation='rise .45s ease both';$('counter').textContent=`${index+1} / ${slides.length}`;$('dots').innerHTML=slides.map((_,i)=>`<i class="${i===index?'on':''}"></i>`).join('');}
function build(data){
 currentData=data;
 if(!Array.isArray(data.tournaments)||!Array.isArray(data.matches))throw Error('JSON must contain tournaments and matches arrays');
 const incomplete=data.tournaments.filter(t=>t.history_status!=='completed');
 const unknown=data.matches.filter(m=>String(m.result||'').toLowerCase()==='unknown');
 const noResult=data.tournaments.filter(t=>t.history_status==='completed'&&!data.matches.some(m=>String(m.event_id)===String(t.event_id)));
 const owner=String(data.player_name||data.user?.player_name||data.user?.name||data.player?.name||data.profile?.player_name||data.profile?.name||data.owner_name||'').trim();
 const championName=['Markle','Aozora'].find(n=>n.toLowerCase()===owner.toLowerCase());
 const year=data.year||2026,allTime=String(year).toLowerCase()==='all'||String(year).toLowerCase()==='all-time',ts=data.tournaments.filter(t=>t.history_status==='completed'),ms=data.matches.map(m=>String(m.result??'').trim().toLowerCase()==='unknown'?{...m,result:'loss',wins:0,losses:1,draws:0,doubleLoss:true}:m);
 const wins=ms.filter(m=>m.result==='win').length,losses=ms.filter(m=>m.result==='loss').length,draws=ms.filter(m=>m.result==='draw').length;
 const matchByEvent=new Map();for(const m of ms){const key=String(m.event_id);if(!matchByEvent.has(key))matchByEvent.set(key,[]);matchByEvent.get(key).push(m);}
 const isCup=t=>/(bloom|selection|entry)\s+cup/i.test(t.tournament_name||'')||(String(t.date||'').startsWith('2025')&&/halloween/i.test(String(t.tournament_name||'')))||(String(t.date||'').startsWith('2026')&&/(?:\blny\b|lunar\s*new\s*year)/i.test(String(t.tournament_name||'')));
 const isTop8=t=>Number(t.rank)>=1&&Number(t.rank)<=8;
 const isWinner=t=>Number(t.rank)===1||(/bloom\s+cup\s+dx/i.test(String(t.tournament_name||''))&&!/final\s+challenge/i.test(String(t.tournament_name||''))&&Number(t.rank)===2&&Number(t.match_point)===5);
 const isTriosEvent=t=>/trios/i.test(String(t.tournament_name||''))||/bloom\s+cup\s+dx\s+26\s+festa\s+torrance\s*,?\s*ca\s*\(usa\)/i.test(String(t.tournament_name||''));
 const cups=ts.filter(isCup),cupWins=cups.filter(isWinner).length,cupTop8=cups.filter(isTop8).length;
 const venues=new Map();for(const t of ts.filter(t=>!venueCupOnly||isCup(t))){const name=t.organizer||'Unknown venue';if(!venues.has(name))venues.set(name,{name,events:0,w:0,l:0,d:0,cupWins:0,top8:0,eventTops:0});const v=venues.get(name);v.events++;if(isWinner(t))v.eventTops++;if(isCup(t)&&isWinner(t))v.cupWins++;if(isCup(t)&&isTop8(t))v.top8++;for(const m of matchByEvent.get(String(t.event_id))||[]){if(m.result==='win')v.w++;else if(m.result==='loss')v.l++;else if(m.result==='draw')v.d++;}}
 const countryOf=t=>{const text=[t.country,t.location,t.venue_address,t.organizer,t.tournament_name].filter(Boolean).join(' | ');const rules=[['Canada',/\b(canada|ontario|toronto|montreal|vancouver|ottawa|markham|richmond,? bc)\b/i],['United States',/\b(usa|united states|philadelphia|houston|pasadena|new york|california|texas|pennsylvania|,?\s*(?:pa|tx|ca|ny)\b)\b/i],['United Kingdom',/\b(united kingdom|manchester|england|scotland|wales)\b/i],['Indonesia',/\b(indonesia|jakarta)\b/i],['Australia',/\b(australia|melbourne|sydney)\b/i],['Japan',/\b(japan|tokyo|osaka)\b/i]];const found=rules.filter(([name,re])=>re.test(text)).map(([name])=>name);return found.length===1?found[0]:null;};
 const countries=[...new Set(ts.filter(t=>!venueCupOnly||isCup(t)).map(countryOf).filter(Boolean))].sort();
 const travelCallout=countries.length>1?`<div class="award"><small>✈ International player</small><strong>${countries.length} countries played in!</strong><span>${countries.map(esc).join(' · ')}</span></div>`:'';
 const venueList=[...venues.values()].sort((a,b)=>b.events-a.events||a.name.localeCompare(b.name));
 const ratio=v=>v.w/(v.w+v.l+v.d||1);
 const eligible=venueList.filter(v=>v.w+v.l+v.d>=5);
 const strongest=[...eligible].sort((a,b)=>ratio(b)-ratio(a)||(b.w+b.l+b.d)-(a.w+a.l+a.d))[0];
 const bestCup=[...venueList].sort((a,b)=>b.cupWins-a.cupWins||b.events-a.events)[0];
 const bestTop8=[...venueList].sort((a,b)=>b.top8-a.top8||b.events-a.events)[0];
 const award=(label,v,value)=>`<div class="award"><small>${esc(label)}</small><strong>${esc(v?.name||'Not enough data')}</strong><span>${esc(value||'')}</span></div>`;
 const venueRows=venueList.map(v=>`<div class="rank"><b>⌂</b><div><strong>${esc(v.name)}</strong><small>${v.events} events · ${v.w}W ${v.l}L ${v.d}D · ${pct(v.w,v.w+v.l+v.d)} win · ${v.eventTops} event tops · ${v.cupWins} Cup wins · ${v.top8} Cup Top 8s</small></div></div>`).join('');
 const cupEventIds=new Set(ts.filter(isCup).map(t=>String(t.event_id)));const cupMatches=ms.filter(m=>cupEventIds.has(String(m.event_id)));const cupW=cupMatches.filter(m=>m.result==='win').length,cupL=cupMatches.filter(m=>m.result==='loss').length,cupD=cupMatches.filter(m=>m.result==='draw').length;const metaRanges=[['Blooming Radiance','2025-07-11','2025-10-17'],['Quintet Spectrum','2025-10-17','2025-12-19'],['Elite Spark','2025-12-19','2026-02-20'],['Curious Universe','2026-02-20','2026-04-17'],['Enchant Regalia','2026-04-17','2026-06-19'],['Ayakashi Vermilion','2026-06-19','2026-09-25'],['Summer hologram','2026-09-25','2026-11-20'],['Diva Fever','2026-11-20','2027-01-01']];const selectedMeta=metaRanges.find(r=>r[0]===rivalMeta);const rivalMatches=ms.filter(m=>(!cupOnly||cupEventIds.has(String(m.event_id)))&&(!selectedMeta||(String(m.date||'').slice(0,10)>=selectedMeta[1]&&String(m.date||'').slice(0,10)<selectedMeta[2])));const rival=new Map();for(const m of rivalMatches){const n=String(m.opponent_name||'').trim();if(!n)continue;if(!rival.has(n))rival.set(n,{name:n,w:0,l:0,d:0,unknown:0});const r=rival.get(n);if(m.doubleLoss)r.unknown++;else if(m.result==='win')r.w++;else if(m.result==='loss')r.l++;else if(m.result==='draw')r.d++;else r.unknown++;}
 const opponents=[...rival.values()].sort((a,b)=>(b.w+b.l+b.d+b.unknown)-(a.w+a.l+a.d+a.unknown)||a.name.localeCompare(b.name));const recurring=opponents.filter(r=>r.w+r.l+r.d>=3);const fav=[...recurring].sort((a,b)=>b.w/(b.w+b.l+b.d)-a.w/(a.w+a.l+a.d))[0];const nem=[...recurring].sort((a,b)=>b.l/(b.w+b.l+b.d)-a.l/(a.w+a.l+a.d))[0];
 const availableMonthYears=[...new Set(ms.map(m=>String(m.date||"").slice(0,4)).filter(y=>/^\d{4}$/.test(y)))].sort();if(!allTime)monthYear="all";if(monthYear!=="all"&&!availableMonthYears.includes(monthYear))monthYear="all";const monthMatches=(monthCupOnly?cupMatches:ms).filter(m=>!allTime||monthYear==="all"||String(m.date||"").startsWith(monthYear));const months=Array(12).fill(0);for(const m of monthMatches){const mo=Number(String(m.date||'').slice(5,7));if(mo>=1&&mo<=12)months[mo-1]++;}const busiest=months.indexOf(Math.max(...months));
 const metaCupIds=new Set(ts.filter(isCup).map(t=>String(t.event_id)));const metaMatches=metaCupOnly?ms.filter(m=>metaCupIds.has(String(m.event_id))):ms;const eras=[['Blooming Radiance','bloomRadiance.jpg','2025-07-11','2025-10-17'],['Quintet Spectrum','quintetSpectrum.jpg','2025-10-17','2025-12-19'],['Elite Spark','eliteSparkHeader.png','2025-12-19','2026-02-20'],['Curious Universe','curiousUniverseHeader.jpg','2026-02-20','2026-04-17'],['Enchant Regalia','enchantedRegaliaHeader.jpg','2026-04-17','2026-06-19'],['Ayakashi Vermilion','ayakashiVermillionHeader.jpg','2026-06-19','2026-09-25'],['Summer hologram','summerHologramHeader.jpg','2026-09-25','2026-11-20'],['Diva Fever','divaFeverHeader.jpg','2026-11-20','2027-01-01']].map(([name,file,start,end])=>{const rounds=metaMatches.filter(m=>m.date>=start&&m.date<end);const w=rounds.filter(m=>m.result==='win').length,l=rounds.filter(m=>m.result==='loss').length,d=rounds.filter(m=>m.result==='draw').length;return {name,file,n:rounds.length,w,l,d};});
 const visibleEras=eras.filter(e=>e.n>0);const busiestMeta=[...visibleEras].sort((a,b)=>b.n-a.n)[0]||{name:'No recorded meta',file:null,n:0},maxEra=Math.max(1,...visibleEras.map(e=>e.n));
 auditRows=[];const rewards=new Map();const add=(name,kind,source,opts={})=>{if(!name)return;const no=name.match(/h(?:BP|SD|Y)\d{2}-\d{3}/i)?.[0].toUpperCase()||null;const art=opts.art||cardArt[no]||opts.mat||null;const key=kind==='pack'?'pack:'+name.toLowerCase():kind==='mat'?'mat:'+name.toLowerCase():`card:${no}:${opts.variant||'regular'}`;if(!rewards.has(key))rewards.set(key,{name,no,kind,art,count:0,source,estimated:!!opts.estimated,category:opts.category||kind});rewards.get(key).count++;auditRows.push({event:source,prize:name,category:opts.category||kind,estimated:!!opts.estimated,kind});};
 const pack=(vol,source,estimated=false,packYear=2026)=>add(`Monthly Tournament Pack Vol.${vol} ${packYear}`,'pack',source,{estimated});
 const assignedPromos={advent:new Set(),live:new Set()};for(const t of ts){if(isTriosEvent(t))continue;const title=String(t.tournament_name||''),date=String(t.date||''),played=(matchByEvent.get(String(t.event_id))||[]).length>0;
  const final=finalEvents.find(e=>e.pattern.test(title)&&date>=e.start&&date<e.end);
  if(final){if(played){add(final.card,'card',final.label,{art:final.video.startsWith('kj')?'EN_hBP05-074_P_DX.png':undefined,variant:'final',category:'final'});add(final.label+' Playmat','mat',final.label,{mat:final.mat,category:'final'});
   const rounds=matchByEvent.get(String(t.event_id))||[];const rw=rounds.filter(m=>m.result==='win').length;const extra=final.video.startsWith('kj')?(rw>=5?2:rw>=4?1:0):(rw>=4?2:rw>=3?1:0);for(let i=0;i<extra;i++)add(final.card,'card',final.label,{art:final.video.startsWith('kj')?'EN_hBP05-074_P_DX.png':undefined,variant:'final',category:'final'});
   if(isTop8(t)){const name=final.video.startsWith('kj')?'Gigi Murin hSD13-013 PR':'Mori Calliope hBP06-060 PR';const n=Number(t.rank)===1?4:Number(t.rank)===2?3:Number(t.rank)<=4?2:1;for(let i=0;i<n;i++)add(name,'card',final.label,{category:'final',art:final.video.startsWith('kj')?'EN_hSD13-013_P_02.png':undefined,variant:final.video.startsWith('kj')?'dx-final-gigi':'regular'});}
  }continue;}
      if(date.startsWith('2025')){
     if(isTriosEvent(t))continue;
       if(/bloom\s+cup\s+dx/i.test(title)&&!/final\s+challenge/i.test(title)){
        if(played)add('IRyS hBP01-030 PR','card',title,{category:'participation',art:'EN_hBP01-030_P_02.png',variant:'2025-dx'});
        if(isTop8(t))add('Pavolia Reine hBP02-023 PR','card',title,{category:'top8',art:'EN_hBP02-023_P.png',variant:'2025-dx'});
        if(isWinner(t))add('Mori Calliope DX Playmat','mat',title,{category:'winner',mat:'halloweenCaliPlaymat.jpg'});
        continue;
       }
     if(/demo caravan|worldwide demo/i.test(title)){if(played)add('Welcome Pack 2025','pack',title);continue;}
     if(/start deck.*release|release.*start deck/i.test(title)){
      if(played){const cards=date<'2025-12-19'?[['Red Cheer hY03-010 PR','octStart EN_hY03-010_P.png'],['Blue Cheer hY04-008 PR','octStart EN_hY04-008_P.png'],['Purple Cheer hY05-006 PR','octStart EN_hY05-006_P.png']]:[['White Cheer hY01-011 PR','decStart EN_hY01-011_P.png'],['Green Cheer hY02-009 PR','decStart EN_hY02-009_P.png'],['Yellow Cheer hY06-008 PR','decStart EN_hY06-008_P.png']];for(const [n,art] of cards)add(n,'card',title,{category:'participation',art});}continue;
     }
     if(/halloween special/i.test(title)){if(played)pack('02',title,true,2025);if(isWinner(t))add('Mori Calliope hBP02-007 PR','card',title,{category:'winner',art:'EN_hBP02-007_P.png'});continue;}
     if(/bloom cup/i.test(title)){
      if(played){const vol=date<'2025-09-01'?'01':date<'2025-11-01'?'02':'03';pack(vol,title,true,2025);}
      if(date>='2025-11-01'){
       if(isTop8(t)){add('Promise hBP01-113 PR','card',title,{category:'top8',art:'EN_hBP01-113_P.png'});add('Idol Microphone hBP01-102 PR','card',title,{category:'top8',art:'EN_hBP01-102_P.png'});}
       if(isWinner(t))add('Suisei & Kiara Bloom Cup Playmat','mat',title,{category:'winner',mat:'bloomCupSuiseiKiaraPlaymat.webp'});
      }else{
       if(isTop8(t)){add('AZKi hSD01-009 PR','card',title,{category:'top8',art:'EN_hSD01-009_P.jpg'});add('Tokino Sora hSD01-004 PR','card',title,{category:'top8',art:'EN_hSD01-004_P.jpg'});}
       if(isWinner(t))add('AZKi & Sora Bloom Cup Playmat','mat',title,{category:'winner',mat:'bloomCupAzkiSoraPlaymat.webp'});
      }continue;
     }
    }
if(/lunar\s*new\s*year.*(special\s*)?tournament/i.test(title)&&date>='2026-02-01'&&date<='2026-02-28'){
   if(played)pack('01',title);
   if(isWinner(t))add('FUWAMOCO hBP03-004 PR','card',title,{category:'winner'});
   // The organizer's extra copy has an unknown recipient; do not infer it.
   continue;
  }
  if(!date.startsWith('2025')&&/halloween special tournament/i.test(title)){if(played)add('Gigi Murin hSD13-009 PR','card',title,{category:'participation'});if(isWinner(t))for(let i=0;i<3;i++)add('Gigi Murin hSD13-009 PR','card',title,{category:'winner'});continue;}
   const choose=(choices,group)=>{let hash=2166136261;for(const ch of String(t.event_id)){hash=Math.imul(hash^ch.charCodeAt(0),16777619)>>>0;}const used=assignedPromos[group];const fresh=choices.filter(c=>!used.has(c));const pool=fresh.length?fresh:choices;const chosen=pool[hash%pool.length];used.add(chosen);return chosen;};
   if(/(?:start deck 12.?13 release|start deck release tournament advent.?justice|hsd12.?13 release)/i.test(title)){if(played)add(choose(['Shiori Novella hSD12-007 PR','Koseki Bijou hSD12-011 PR','Elizabeth Rose Bloodflame hSD13-007 PR','Gigi Murin hSD13-013 PR'],'advent'),'card',title,{category:'participation',estimated:true});continue;}
   if(/live start battle|hsd14.?19 live start/i.test(title)){if(played)add(choose(['Red Cheer hY03-018 P','Blue Cheer hY04-015 P'],'live'),'card',title,{category:'participation',estimated:true});continue;}
   const match=cupRules.find(([re])=>re.test(title)&&(!/bloom cup dx(?: 26 challenge|\s+challenge\s+season\s*2)/i.test(title)||date>='2026-07-01'));if(match){const rule=match[1];if(played&&rule.participation)add(rule.participation,'card',title,{category:'participation'});if(played&&rule.pack)pack(rule.pack,title);if(played&&rule.packByMonth){const mo=Number(date.slice(5,7));if(mo===4||mo===3)pack('02',title);else if(mo===5||mo===6)pack('03',title);}
   if(isTop8(t)&&rule.top8)add(rule.top8,'card',title,{category:'top8'});if(isWinner(t)&&rule.winner)add(rule.winner,/playmat/i.test(rule.winner)?'mat':'card',title,{mat:/playmat/i.test(rule.winner)?rule.mat:undefined,category:'winner'});continue;}
  if(played&&/(monthly|shop tournament|local tournament)/i.test(title)){if(date.startsWith('2025')){if(date>='2025-07-11')pack(date<'2025-09-01'?'01':date<'2025-11-01'?'02':'03',title,true,2025);}else{const mo=Number(date.slice(5,7));if(mo>=1&&mo<=12)pack(String(Math.ceil(mo/2)).padStart(2,'0'),title,mo>=7&&mo<=8||mo>=11);}}
 }
 const all=[...rewards.values()].sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));const packs=all.filter(r=>r.kind==='pack'),participation=all.filter(r=>r.kind==='card'&&r.category==='participation'),placements=all.filter(r=>r.kind!=='pack'&&r.category!=='participation');
 const row=r=>`<div class="prize-item">${r.art?img(r.art,r.name):'<span>✦</span>'}<div><strong>${esc(r.name)}</strong><small>${r.count} estimated · ${esc(r.category)}${r.estimated?' · inferred by date':''}</small></div></div>`;
 const section=(name,arr)=>arr.length?`<div class="prize-group"><h2>${esc(name)} ✦ ${arr.reduce((n,r)=>n+r.count,0)}</h2>${arr.map(row).join('')}</div>`:'';
 const cards=all.filter(r=>r.kind==='card'&&r.art);const cardCount=cards.reduce((n,r)=>n+r.count,0);const unique=new Set(cards.map(r=>r.no)).size;const winnerCards=cards.filter(r=>r.category==='winner'||r.category==='final');const entryCards=cards.filter(r=>r.category==='participation');const exportPrizePool=winnerCards.length?winnerCards:entryCards;const most=[...exportPrizePool].sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name))[0];const mostForSlide=[...cards].sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name))[0];const exportPrizeLabel=winnerCards.length?'MOST COLLECTED WINNER CARD':'MOST COLLECTED ENTRY PROMO';
 const pile=cards.sort((a,b)=>({final:0,winner:1,top8:2,participation:3}[a.category]??4)-({final:0,winner:1,top8:2,participation:3}[b.category]??4)||a.no.localeCompare(b.no)).map((r,i)=>`<div class="pile-card" tabindex="0" title="${esc(r.name)} ×${r.count}" style="--angle:${(i%5-2)*3}deg">${img(r.art,r.name)}<span>×${r.count}</span></div>`).join('');
 const expandedPile=cards.flatMap((r)=>Array.from({length:r.count},(_,copy)=>({r,copy}))).map(({r,copy},i)=>`<div class="pile-card" tabindex="0" title="${esc(r.name)} · copy ${copy+1} of ${r.count}" style="--angle:${((i*7)%13-6)*1.5}deg;transform:rotate(${((i*7)%13-6)*1.5}deg)">${img(r.art,r.name)}<span>${copy+1}/${r.count}</span></div>`).join('');
 const mats=all.filter(r=>r.kind==='mat'&&r.art);
 const expandedMats=mats.flatMap(r=>Array.from({length:r.count},(_,copy)=>({r,copy}))).map(({r,copy},i)=>`<div class="pile-card mat-card" tabindex="0" title="${esc(r.name)} · copy ${copy+1} of ${r.count}" style="--angle:${((i*5)%11-5)*1.5}deg">${img(r.art,r.name)}<span>${copy+1}/${r.count}</span></div>`).join('');
 const matPile=mats.map((r,i)=>`<div class="pile-card mat-card" tabindex="0" title="${esc(r.name)} ×${r.count}" style="--angle:${(i%5-2)*2}deg">${img(r.art,r.name)}<span>×${r.count}</span></div>`).join('');
 const monthNames=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
 const monthMax=Math.max(1,...months);
 const monthEvents=Array.from({length:12},()=>new Map());const eventById=new Map(ts.map(t=>[String(t.event_id),t]));for(const m of monthMatches){const mo=Number(String(m.date||'').slice(5,7));const t=eventById.get(String(m.event_id));if(mo<1||mo>12||!t)continue;const label=String(t.tournament_name||'Other tournament').trim().replace(/^\[EN\](?:\[[^\]]+\])?\s*/i,'').replace(/\s*[-–]\s*(?:\w+\s+)?2026.*$/i,'').trim();const group=monthEvents[mo-1];group.set(label,(group.get(label)||0)+1);}const monthTips=monthEvents.map(group=>[...group].map(([name,n])=>name+' · '+n+' rounds').join('\n')||'No recorded events');
 const monthChart=`<div class="month-chart" role="img" aria-label="Rounds played by month: ${months.map((n,i)=>monthNames[i]+': '+n).join(', ')}">${months.map((n,i)=>`<div class="month-column" data-month="${monthNames[i]}" data-tip="${esc(monthTips[i])}" tabindex="0" aria-label="${esc(monthNames[i]+': '+n+' rounds. '+monthTips[i])}"><strong>${n}</strong><div class="month-track"><div class="month-bar ${i===busiest?'peak':''}" style="height:${Math.max(0,n/monthMax*100)}%"></div></div><span>${monthNames[i]}</span></div>`).join('')}</div>`;
 const quietest=months.map((n,i)=>({n,i})).filter(x=>x.n>0).sort((a,b)=>a.n-b.n)[0];
 const finalAttended=finalEvents.filter(e=>ts.some(t=>e.pattern.test(String(t.tournament_name))&&String(t.date)>=e.start&&String(t.date)<e.end));
 const videos=finalAttended.map(e=>`<div><h2>${esc(e.label)}</h2><a class="video-thumbnail" href="https://www.youtube.com/watch?v=${e.video}" target="_blank" rel="noopener noreferrer" aria-label="Watch ${esc(e.label)} on YouTube" style="display:block;position:relative;max-width:900px;margin:auto;aspect-ratio:16/9;border-radius:16px;overflow:hidden"><img src="assets/${encodeURIComponent(e.video+'-maxresdefault.jpg')}" alt="${esc(e.label)} video thumbnail" style="width:100%;height:100%;object-fit:cover;display:block"><span aria-hidden="true" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:#e62117;color:white;border-radius:16px;padding:13px 25px;font-size:30px;box-shadow:0 4px 18px #0008">▶</span></a><p><a style="color:#d7ff8c" href="https://www.youtube.com/watch?v=${e.video}" target="_blank" rel="noopener">Watch on YouTube ↗</a></p></div>`).join('');
 const streak=(()=>{let run=0,best=0;for(const m of [...(streakCupOnly?cupMatches:ms)].sort((a,b)=>String(a.date).localeCompare(String(b.date))||Number(a.round)-Number(b.round))){run=m.result==='win'?run+1:0;best=Math.max(best,run);}return best;})();
 const opponentRow=(r,i)=>`<div class="rank"><b>${i+1}</b><div><strong>${esc(r.name)}</strong><small>${r.w}W ${r.l}L ${r.d}D${r.unknown?' · '+r.unknown+' double loss':''} · ${pct(r.w,r.w+r.l+r.d)} win · ${pct(r.l,r.w+r.l+r.d)} loss</small></div></div>`;
 const ranks=opponents.slice(0,5).map(opponentRow).join('');
 const allRivals=opponents.map(opponentRow).join('');
 const extremes=`<div class="awards">${award('Highest win ratio',fav,fav?`${fav.w}W–${fav.l}L–${fav.d}D · ${pct(fav.w,fav.w+fav.l+fav.d)} wins`:'Minimum 3 matches')}${award('Highest loss ratio',nem,nem?`${nem.w}W–${nem.l}L–${nem.d}D · ${pct(nem.l,nem.w+nem.l+nem.d)} losses`:'Minimum 3 matches')}</div>`;
 slides=[
 frame(allTime?'Your all-time hOCG':'Your year in hOCG',allTime?`<span class="accent">All-Time</span><br>Wrapped.`:`<span class="accent">${year}</span><br>Wrapped.`,`<p class="subtitle">${owner?'Hello, '+esc(owner)+'! ':' '}Every round, every rival, every trophy. Your story begins here. ✦</p><p class="prize-note" style="max-width:640px;margin:14px auto;line-height:1.5"><strong>A note before we begin:</strong> Bushi Navi data may be missing or incomplete, and prize estimates are not verified possessions. This is a highlight reel, not an exhaustive record of every event, result, or reward.</p><div class="mafu-feature">${img('mafu-star-calm.png','Mafu star mascot')}<small>Artwork by Mafu</small></div>`),
 frame('The grind',`<span class="accent">${ts.length}</span> tournaments.`,`<div class="cards">${stat(ms.length,'Rounds played')}${stat(venues.size,'Venues visited')}${stat(cups.length,'Cup events')}</div>`),
 frame('Data quality',`What did we <span class="accent">find?</span>`,`<div class="cards">${stat(data.tournaments.length,'Imported events')}${stat(incomplete.length,'Incomplete event records')}${stat(noResult.length,'Completed events without matches')}${stat(unknown.length,'Unknown results treated as double losses')}</div><p class="subtitle">These are indicators, not a completeness score. Missing events cannot be detected from an export alone.</p><button type="button" class="rivals-toggle" id="auditDownload">Download tournament audit CSV ↓</button>`),
 frame('The scorecard',`<span class="accent">${pct(wins,wins+losses+draws)}</span><br>win rate.`,`<div class="cards">${stat(wins,'Wins')}${stat(losses,'Losses')}${stat(draws,'Draws')}</div><div class="mafu-feature">${img('mafu-star-excited.png','Mafu excited star mascot')}<small>Artwork by Mafu</small></div>`),
 frame('Consistency is a superpower',`<span class="accent">${streak}</span> wins<br>in a row.`,`<p class="subtitle">Your longest recorded winning streak.</p><button type="button" id="streakCupToggle" class="rivals-toggle">${streakCupOnly?'Cup matches only':'All matches · Filter cups'}</button>`),
 frame('Your busiest month',`<span class="accent">${['January','February','March','April','May','June','July','August','September','October','November','December'][busiest]}</span>`,`<p class="subtitle">${months[busiest]} rounds played. ${allTime?'Your history at a glance:':'Your year at a glance:'}</p><button type="button" class="rivals-toggle" id="monthCupToggle">${monthCupOnly?'Cup matches only':'All matches · Filter cups'}</button>${allTime?`<label for="monthYearSelect" style="display:inline-flex;align-items:center;gap:8px;margin:8px">Year <select id="monthYearSelect" class="rivals-toggle" aria-label="Choose year for monthly breakdown"><option value="all" ${monthYear==='all'?'selected':''}>All years</option>${availableMonthYears.map(y=>`<option value="${y}" ${monthYear===y?'selected':''}>${y}</option>`).join('')}</select></label>`:''}${monthChart}<div id="monthDetail" class="month-detail" aria-live="polite"><strong class="month-detail-heading">Select a month</strong><span class="month-detail-body">Hover over or focus a bar to see its event types.</span></div><div class="awards">${award('Busiest month',{name:monthNames[busiest]},months[busiest]+' rounds')}${award('Quietest active month',quietest?{name:monthNames[quietest.i]}:null,quietest?quietest.n+' rounds':'No active months')}${award('Monthly average',{name:(monthMatches.length/12).toFixed(1)+' rounds'},'Across 12 months')}</div>`),
 frame('Home turf heroes',`Where you <span class="accent">played.</span>`,`<div class="scroll"><button type="button" id="venueCupToggle" class="rivals-toggle">${venueCupOnly?'Cup matches only':'All matches · Filter cups'}</button>${venueRows}</div>${travelCallout}<div class="awards">${award('⚔ Your Stronghold',strongest,strongest?pct(strongest.w,strongest.w+strongest.l+strongest.d)+' win · minimum 5 matches':'Minimum 5 matches')}${award('🏆 Your Kingdom',bestCup,bestCup?.cupWins+' Cup wins')}${award('✦ Your Lucky Charm',bestTop8,bestTop8?.top8+' Cup Top 8s')}</div>`),
 frame('Familiar faces',`Your <span class="accent">recurring rivals.</span>`,`<div class="rival-filters"><label for="rivalMetaSelect" class="rival-filter-label">Set / Meta</label><select id="rivalMetaSelect" aria-label="Filter Familiar Faces by set or meta" class="rivals-toggle rival-meta-select"><option value="all" ${rivalMeta==='all'?'selected':''}>All metas</option>${metaRanges.map(r=>`<option value="${esc(r[0])}" ${rivalMeta===r[0]?'selected':''}>${esc(r[0])}</option>`).join('')}</select><button type="button" class="rivals-toggle" id="cupOnlyToggle" aria-pressed="${cupOnly}">${cupOnly?'✓ Cup matches only':'All matches · Filter cups'}</button></div><div class="scroll">${ranks}</div>${extremes}<button type="button" class="rivals-toggle" id="rivalsToggle" aria-expanded="false" aria-controls="allRivals">Show all opponents (${opponents.length}) ↓</button><div id="allRivals" class="scroll rivals-all" hidden><h2>All opponents · most played first</h2>${allRivals||'<p>No recorded opponents.</p>'}</div><p class="prize-note">Ratios exclude unknown results; highlights require at least 3 decided matches.</p>`),
 frame('The metas you survived',`${eras.filter(e=>e.n>0).length} eras.<br><span class="accent">One journey.</span>`,`<button type="button" id="metaCupToggle" class="rivals-toggle">${metaCupOnly?'Cup matches only':'All matches · Filter cups'}</button><div class="scroll">${visibleEras.map(e=>`<div class="meta">${img(e.file,e.name)}<div class="meta-info"><strong>${esc(e.name)} · ${e.n} rounds</strong><div style="font-weight:800;color:#d7ff8c;font-size:1.05rem;margin:7px 0">${e.w+e.l+e.d?pct(e.w,e.w+e.l+e.d):'N/A'} WIN RATE</div><small>${e.w}W · ${e.l}L · ${e.d}D</small><div class="bar"><i style="width:${100*e.n/maxEra}%"></i></div></div></div>`).join('')}</div><p class="prize-note">Most played meta: ${esc(busiestMeta.name)}</p>`),
 frame('The prize chase',`<span class="accent">${cupWins}</span> Cup wins.<br><span class="accent">${cupTop8}</span> Top 8s.`,`<p class="subtitle">Bloom, Selection, Entry, 2025 Halloween, and 2026 Lunar New Year events. Top 8 includes first place.</p><div class="cards">${stat(cups.length,'Cup entries')}${stat(cupWins,'Cup wins')}${stat(cupTop8,'Top 8 finishes')}${stat(pct(cupW,cupW+cupL+cupD),'Cup win rate')}</div><h2>✦ The Collector’s Stash</h2><div class="cards">${stat(cardCount,'Prize cards')}${stat(unique,'Unique card numbers')}</div><div class="most-card">${stat(mostForSlide?.name||'None','Most collected card')}<p>${mostForSlide?mostForSlide.count+' estimated copies · '+mostForSlide.no:'No prize cards recorded'}</p></div><button type="button" id="stashToggle" class="rivals-toggle" aria-expanded="true" aria-controls="stashExpanded stashGrouped" style="margin:12px 0">Collect copies into stacks ↑</button><div id="stashExpanded" class="pile" style="display:flex;flex-wrap:wrap;gap:10px;padding:16px">${expandedPile||'<p>No mapped prize cards yet.</p>'}</div><div id="stashGrouped" class="pile" hidden style="display:none">${pile||'<p>No mapped prize cards yet.</p>'}</div><h2>✦ Your Playmat Collection</h2><div class="cards">${stat(mats.reduce((n,r)=>n+r.count,0),'Playmats won')}${stat(mats.length,'Unique playmats')}</div><button type="button" id="matToggle" class="rivals-toggle" aria-expanded="true" aria-controls="matsExpanded matsGrouped" style="margin:12px 0">Collect playmats into stacks ↑</button><div id="matsExpanded" class="pile mat-pile" style="display:flex;flex-wrap:wrap;gap:12px;padding:16px">${expandedMats||'<p>No mapped playmat wins yet.</p>'}</div><div id="matsGrouped" class="pile mat-pile" hidden style="display:none">${matPile||'<p>No mapped playmat wins yet.</p>'}</div><p class="prize-note">Estimated qualifications, not verified possessions. Promo packs excluded from the card pile.</p>`),
 frame('The prize vault',`Your <span class="accent">Cup rewards.</span>`,`<div class="scroll">${section('Promo packs',packs)}${section('Entry & participation promos',participation)}${section('Top 8 & winner rewards',placements)}</div><button type="button" class="rivals-toggle" id="prizeExplain">How was this calculated?</button><div id="prizeAudit" hidden class="scroll" style="max-height:320px"><p>Estimated prize eligibility from event names, dates and placements. These are not confirmed receipts.</p>${auditRows.length?auditRows.map(r=>`<div class="rank"><strong>${esc(r.prize)}</strong><small>${esc(r.event)} · ${esc(r.category)} · ${r.estimated?'date-inferred':'rule-based estimate'}</small></div>`).join(''):'<p>No estimated rewards.</p>'}</div><p class="prize-note">Estimated eligibility only. Conditional and random prizes excluded. Prize card artwork is bundled locally.</p>`),
 ...(finalAttended.length?[frame('The big stage',`You reached the <span class="accent">Final Challenge.</span>`,`<div class="scroll">${videos}</div>`)]:[]),
 ...(championName?[frame('The champions',`<span class="accent">${esc(championName)}</span><br>YOU ARE THE CHAMPION?!`,`<div class="champions"><div class="champion"><div class="champion-trophy-pair">${img('trophy-gold.png','Gold trophy mascot')}${img('trophy-dark.png','Dark trophy mascot')}</div><small class="trophy-art-credit">Trophy artwork by Mafu</small><small>DX FINAL SELECTION</small><strong>${esc(championName)}</strong><small>CHAMPION</small></div></div>`)]:[]),
 frame(allTime?'Your history. Your legend.':'Your year. Your legend.',allTime?`<span class="accent">All time</span> is<br>your era.`:`<span class="accent">${year}</span> was<br>your era.`,`<div class="cards">${stat(ms.length,'Rounds')}${stat(wins,'Wins')}${stat(pct(wins,wins+losses+draws),'Win rate')}${stat(cupWins,'Cup wins')}</div><p class="subtitle">Developed by CraftWork ✦</p><div class="mafu-feature">${img('mafu-fox.png','Mafu fox mascot')}<small>Artwork by Mafu</small></div>`)
 ];
   const demos=ts.filter(t=>/demo\s*session|live\s*start.*demo|shop\s*demo/i.test(String(t.tournament_name||''))&&!/cancel/i.test(String(t.history_status||'')));
 const earlyDemos=demos.filter(t=>String(t.date||'').slice(0,10)<='2026-10-31');
 const laterDemos=demos.filter(t=>String(t.date||'').slice(0,10)>'2026-10-31');
 const totalDemos=earlyDemos.length+laterDemos.length;
 if(totalDemos){
  const icons=[earlyDemos.length?'<img src="assets/img_kiara_marker.png" alt="Kiara SP Oshi Skill marker"/>':'',laterDemos.length?'<img src="assets/img_oshimarker.png" alt="Suisei SP Oshi Skill marker"/>':''].filter(Boolean).join('');
  const prompt=totalDemos===1?'Was this your first step into the game?':'Did you at least teach someone the ropes while you farmed those demos?';
  const periods=[earlyDemos.length?`${earlyDemos.length} shop demo${earlyDemos.length===1?'':'s'} through October 31`:'',laterDemos.length?`${laterDemos.length} Live Start demo${laterDemos.length===1?'':'s'} after October 31`:''].filter(Boolean).join(' · ');
  slides.splice(Math.max(0,slides.findIndex(v=>/DX.*Challenge|Final Challenge/i.test(v))),0,frame('SPECIAL EVENT',`<span class="accent">${totalDemos} demo ${totalDemos===1?'session':'sessions'}.</span><br>${earlyDemos.length&&laterDemos.length?'You collected both eras.':'A little demo. A lot of dedication.'}`,`<div class="demo-slide"><p class="subtitle">${periods}</p><div class="demo-art demo-art-multi">${icons}</div><p class="demo-punchline"><strong>${prompt}</strong></p></div>`));
 const trios=ts.filter(isTriosEvent);if(trios.length){slides.splice(Math.max(0,slides.findIndex(v=>v.includes('demo-art-multi'))+1),0,frame('SPECIAL EVENT',`<span class="accent">TRIOS!</span><br>Three players. One team.`,`<p class="subtitle">You made it to ${trios.length} TRIOS ${trios.length===1?'event':'events'}! The prizing was a little too chaotic to untangle, so TRIOS-specific rewards aren't estimated here. But the memories? Those are all yours. ✦</p><div class="mafu-feature" style="max-width:300px;margin:16px auto">${img('mafu-trios-crying-trophy.png','Crying trophy mascot by Mafu')}<small>Artwork by Mafu</small></div>`));}
 }
 summary={year,cupSummary:(()=>{const ids=new Set(ts.filter(isCup).map(t=>String(t.event_id)));const cm=ms.filter(m=>ids.has(String(m.event_id)));const w=cm.filter(m=>/win/i.test(String(m.result||""))).length;const l=cm.filter(m=>/lose|loss/i.test(String(m.result||""))).length;return {tournaments:ids.size,rounds:cm.length,wins:w,losses:l,draws:Math.max(0,cm.length-w-l),winRate:cm.length?Math.round(w/cm.length*100)+"%":"0%"};})(),tournaments:ts.length,rounds:ms.length,wins,losses,draws,winRate:pct(wins,wins+losses+draws),cupWins,cupTop8,packs:packs.reduce((n,r)=>n+r.count,0),meta:busiestMeta.name,metaImage:busiestMeta.file,metaRounds:busiestMeta.n,exportPrizeLabel,prizeChoices:[...cards].sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name)).map(r=>({name:r.name,no:r.no,count:r.count,art:r.art,category:r.category})),mostCard:most?.name||'None',mostCardNo:most?.no||'',mostCardCount:most?.count||0,mostCardImage:most?.art||null};index=0;show();
}
$('slide').addEventListener('change',e=>{if(e.target.id==='monthYearSelect'){monthYear=e.target.value;const old=index;build(currentData);index=old;show();return;}if(e.target.id!=='rivalMetaSelect')return;rivalMeta=e.target.value;const old=index;build(currentData);index=old;show();});
function downloadAudit(){
 if(!currentData)return;
 const rows=[['Event','Date','Venue','Rank','Match points','Wins','Losses','Draws','Estimated prizes','Prize basis']];
 for(const t of currentData.tournaments){const matches=currentData.matches.filter(m=>String(m.event_id)===String(t.event_id));const prizes=auditRows.filter(r=>r.event===t.tournament_name);rows.push([t.tournament_name||'',t.date||'',t.organizer||'',t.rank??'',t.match_point??'',matches.filter(m=>m.result==='win').length,matches.filter(m=>m.result==='loss'||m.result==='unknown').length,matches.filter(m=>m.result==='draw').length,prizes.map(r=>r.prize).join('; '),prizes.map(r=>r.estimated?'date-inferred':'rule-based estimate').join('; ')]);}
 const csv=rows.map(row=>row.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');
 const url=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='hocg-wrapped-tournament-audit.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
$('slide').addEventListener('click',e=>{
 if(e.target.closest('#auditDownload')){downloadAudit();return;}
 if(e.target.closest('#prizeExplain')){const p=$('prizeAudit');if(p)p.hidden=!p.hidden;return;}
 const monthButton=e.target.closest('#monthCupToggle');if(monthButton){monthCupOnly=!monthCupOnly;const old=index;build(currentData);index=old;show();return;}const metaButton=e.target.closest('#metaCupToggle');if(metaButton){metaCupOnly=!metaCupOnly;const old=index;build(currentData);index=old;show();return;}const venueButton=e.target.closest('#venueCupToggle');if(venueButton){venueCupOnly=!venueCupOnly;const old=index;build(currentData);index=old;show();return;}const streakButton=e.target.closest('#streakCupToggle');if(streakButton){streakCupOnly=!streakCupOnly;const old=index;build(currentData);index=old;show();return;}const matButton=e.target.closest('#matToggle');if(matButton){const expanded=$('matsExpanded'),grouped=$('matsGrouped');const collapse=!expanded.hidden;expanded.hidden=collapse;grouped.hidden=!collapse;expanded.style.display=collapse?'none':'flex';grouped.style.display=collapse?'flex':'none';matButton.setAttribute('aria-expanded',String(!collapse));matButton.textContent=collapse?'Spread out every playmat ↓':'Collect playmats into stacks ↑';return;}
 const stashButton=e.target.closest('#stashToggle');if(stashButton){const expanded=$('stashExpanded'),grouped=$('stashGrouped');const collapse=!expanded.hidden;expanded.hidden=collapse;grouped.hidden=!collapse;expanded.style.display=collapse?'none':'flex';grouped.style.display=collapse?'flex':'none';stashButton.setAttribute('aria-expanded',String(!collapse));stashButton.textContent=collapse?'Spread out every copy ↓':'Collect copies into stacks ↑';return;}
 const cupButton=e.target.closest('#cupOnlyToggle');if(cupButton){cupOnly=!cupOnly;const old=index;build(currentData);index=old;show();return;}const button=e.target.closest('#rivalsToggle');if(!button)return;
 const list=$('allRivals');if(!list)return;
 const opening=list.hidden;list.hidden=!opening;
 button.setAttribute('aria-expanded',String(opening));
 button.textContent=opening?'Hide all opponents ↑':`Show all opponents (${list.querySelectorAll('.rank').length}) ↓`;
});
$('prev').onclick=()=>{index--;show();};$('next').onclick=()=>{index++;show();};document.addEventListener('keydown',e=>{if(e.key==='ArrowRight')$('next').click();if(e.key==='ArrowLeft')$('prev').click();});

$('load').onclick=()=>$('file').click();$('file').onchange=async e=>{try{const f=e.target.files[0];if(f)build(JSON.parse(await f.text()));}catch(err){$('slide').textContent='Could not load JSON: '+err.message;}};
const music=$('music');music.volume=.05;let musicEnabled=true;
async function startMusic(){if(!musicEnabled||!music.paused)return;try{await music.play();}catch(_){/* autoplay policy or file not yet provided */}}
$('volume').oninput=e=>{music.volume=Number(e.target.value)/100;$('volumeText').textContent=e.target.value+'%';if(music.volume>0)musicEnabled=true;startMusic();};
$('mute').onclick=()=>{musicEnabled=!musicEnabled;music.muted=!musicEnabled;$('mute').textContent=musicEnabled?'♫':'🔇';if(musicEnabled)startMusic();};
document.addEventListener('pointerdown',startMusic,{once:true});
  // Fetch image bytes first. On file://, inaccessible assets are skipped rather than
  // drawing an opaque image that permanently taints the summary canvas.
  const skippedSummaryArtwork=[];
  async function drawImageContained(ctx,file,x,y,w,h){
   if(!file)return false;
   let objectUrl=null;
   try{
    const assetUrl=new URL('assets/'+encodeURIComponent(file),document.baseURI);
    const response=await fetch(assetUrl.href);
    if(!response.ok)throw Error('Artwork request failed: '+response.status);
    const blob=await response.blob();
    if(!blob.size||!blob.type.startsWith('image/'))throw Error('Not a readable image');
    objectUrl=URL.createObjectURL(blob);
    const image=new Image();image.src=objectUrl;await image.decode();
    // Verify on a disposable canvas before drawing on the real export.
    const probe=document.createElement('canvas');probe.width=1;probe.height=1;
    probe.getContext('2d').drawImage(image,0,0,1,1);
    probe.toDataURL('image/png');
    const scale=Math.min(w/image.naturalWidth,h/image.naturalHeight);
    const dw=image.naturalWidth*scale,dh=image.naturalHeight*scale;
    ctx.drawImage(image,x+(w-dw)/2,y+(h-dh)/2,dw,dh);
    return true;
   }catch(err){
    skippedSummaryArtwork.push(file);
    console.warn('Skipping PNG artwork that cannot be exported safely:',file,err);
    return false;
   }finally{if(objectUrl)URL.revokeObjectURL(objectUrl);}
  }
$('save').onclick=()=>{let modal=document.getElementById('exportModal');if(!modal){modal=document.createElement('div');modal.id='exportModal';modal.className='export-overlay';modal.innerHTML='<div class="export-dialog" role="dialog" aria-modal="true" aria-label="Save summary PNG"><h2>Save Summary PNG</h2><p>Choose which events to include in the image.</p><label><input type="radio" name="exportScope" value="all" checked> All events</label><label><input type="radio" name="exportScope" value="cups"> Cups only</label><label for="exportPrizeSelect">Card I’m bragging about</label><select id="exportPrizeSelect" aria-label="Choose prize card"></select><div><button type="button" id="exportCancel">Cancel</button><button type="button" id="exportConfirm">Generate PNG</button></div></div>';document.body.appendChild(modal);modal.querySelector('#exportCancel').onclick=()=>modal.remove();modal.addEventListener('click',e=>{if(e.target===modal)modal.remove()});modal.querySelector('#exportConfirm').onclick=()=>{exportScope=modal.querySelector('input[name="exportScope"]:checked').value;selectedPrizeIndex=Number(modal.querySelector("#exportPrizeSelect").value)||0;modal.remove();generateSummaryPng();};}const picker=modal.querySelector("#exportPrizeSelect");picker.replaceChildren();(summary?.prizeChoices||[]).forEach((r,i)=>{const o=document.createElement("option");o.value=String(i);o.textContent=r.name+" ("+r.count+" estimated)";picker.appendChild(o)});picker.disabled=!picker.options.length;picker.value=String(Math.min(selectedPrizeIndex,Math.max(0,picker.options.length-1)));modal.querySelector('input[value="'+exportScope+'"]')?.click();};
async function generateSummaryPng(){
 if(!summary)return;
 const s=exportScope==="cups"?{...summary,...summary.cupSummary}:summary,c=document.createElement('canvas');c.width=1200;c.height=1950;const x=c.getContext('2d');
 const chosen=s.prizeChoices?.[selectedPrizeIndex];if(chosen){s.mostCard=chosen.name;s.mostCardNo=chosen.no;s.mostCardCount=chosen.count;s.mostCardImage=chosen.art;}
 const light=document.body.classList.contains('light-mode');
 const ink=light?'#42234d':'#ffffff',accent=light?'#842e75':'#d7ff8c',panel=light?'#ffffffdd':'#ffffff55';
 const g=x.createLinearGradient(0,0,1200,1950);g.addColorStop(0,light?'#fff7fd':'#211248');g.addColorStop(.55,light?'#f8dbea':'#523182');g.addColorStop(1,light?'#efd2fa':'#ae55bd');x.fillStyle=g;x.fillRect(0,0,1200,1950);
 function text(t,a,b,size=42,color=ink){x.fillStyle=color;x.font=`bold ${size}px system-ui`;x.fillText(String(t),a,b);}
 function box(a,b,w,h,color=panel){x.fillStyle=color;x.beginPath();x.roundRect(a,b,w,h,28);x.fill();}
 text('✦ HOLOLIVE OCG WRAPPED',75,125,43,accent);text(exportScope==='cups'?'CUPS ONLY':'ALL EVENTS',760,125,34,accent);const headline=(String(s.year).toLowerCase()==='all'||String(s.year).toLowerCase()==='all-time'?'ALL TIME · YOUR HISTORY, YOUR LEGEND':s.year+' · YOUR YEAR, YOUR LEGEND');
   let headlineSize=62;x.font=`bold ${headlineSize}px system-ui`;while(x.measureText(headline).width>1050&&headlineSize>28){headlineSize-=2;x.font=`bold ${headlineSize}px system-ui`;}text(headline,75,225,headlineSize);
 const values=[['TOURNAMENTS',s.tournaments],['ROUNDS',s.rounds],['WINS',s.wins],['LOSSES',s.losses],['DRAWS',s.draws],['WIN RATE',s.winRate]];
 values.forEach(([label,value],i)=>{const a=75+(i%2)*530,b=300+Math.floor(i/2)*190;box(a,b,495,165);text(label,a+25,b+48,27,ink);text(value,a+25,b+123,60);});
 box(75,890,1030,170);text('✦ THE PRIZE CHASE',110,949,35,accent);text(s.cupWins+' Cup wins · '+s.cupTop8+' Top 8s',110,1000,42);text(s.packs+' estimated promo packs',110,1037,25);
 box(75,1090,1030,320);text('MOST PLAYED META',108,1144,30,accent);
 await drawImageContained(x,s.metaImage,100,1170,530,215);text(s.meta,660,1260,33);text(s.metaRounds+' rounds played',660,1310,27,ink);
 box(75,1440,1030,360);text("CARD I'M BRAGGING ABOUT",108,1496,30,accent);
 await drawImageContained(x,s.mostCardImage,105,1520,190,250);
 x.font='bold 32px system-ui';x.fillStyle=ink;const words=s.mostCard.split(' ');let line='',lineY=1605;for(const word of words){const next=line?line+' '+word:word;if(x.measureText(next).width>735&&line){text(line,330,lineY,32);lineY+=44;line=word;}else line=next;}if(line)text(line,330,lineY,32);
 text(s.mostCardNo,330,1705,28,ink);text(s.mostCardCount+' estimated copies',330,1752,27);
 text('Developed by CraftWork ✦',75,1858,30,ink);
  text('Unofficial fan-made tool. Not affiliated with or endorsed by',75,1900,21,ink);
  text('Bushiroad, COVER Corporation, or hololive production.',75,1928,21,ink);
    try{
    c.toBlob(blob=>{
     if(!blob){alert('PNG export failed. Please try opening Wrapped through a local web server.');return;}
     const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;
     a.download=`hocg-${exportScope}-${String(s.year).toLowerCase().startsWith('all')?'all-time':s.year}-wrapped-summary.png`;
     a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
     if(skippedSummaryArtwork.length)alert('PNG saved, but some artwork could not be included because the browser blocked local image access: '+[...new Set(skippedSummaryArtwork)].join(', '));
    },'image/png');
   }catch(err){console.error('PNG export blocked:',err);alert('PNG export was blocked by browser image security. Try opening Wrapped through a local web server.');}

};

if(typeof browser!=='undefined'&&browser.runtime)browser.runtime.sendMessage({type:'WRAPPED_READY'}).then(r=>{if(r?.data)build(r.data);}).catch(()=>{});

document.addEventListener("pointerover",e=>{const col=e.target.closest(".month-column");const detail=document.getElementById("monthDetail");if(col&&detail){document.querySelectorAll(".month-column.is-selected").forEach(n=>n.classList.remove("is-selected"));col.classList.add("is-selected");detail.querySelector(".month-detail-heading").textContent=col.dataset.month+" · Event details";detail.querySelector(".month-detail-body").textContent=col.dataset.tip||"No recorded events";}});
document.addEventListener("focusin",e=>{const col=e.target.closest(".month-column");const detail=document.getElementById("monthDetail");if(col&&detail){document.querySelectorAll(".month-column.is-selected").forEach(n=>n.classList.remove("is-selected"));col.classList.add("is-selected");detail.querySelector(".month-detail-heading").textContent=col.dataset.month+" · Event details";detail.querySelector(".month-detail-body").textContent=col.dataset.tip||"No recorded events";}});
