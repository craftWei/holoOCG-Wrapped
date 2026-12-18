'use strict';
const $=id=>document.getElementById(id), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pct=(n,d)=>d?(100*n/d).toFixed(1)+'%':'0%';
const stat=(v,label)=>`<div class="card"><div class="number">${esc(v)}</div><div class="label">${esc(label)}</div></div>`;
const frame=(tag,title,body)=>`<div class="eyebrow">${esc(tag)}</div><h1 class="headline">${title}</h1>${body}`;
let slides=[],index=0,summary=null,currentData=null,cupOnly=false,rivalMeta='all';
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
 'HBP07-100':'EN_hBP07-100_P.png','HSD12-015':'EN_hSD12-015_P.png','HSD13-009':'EN_hSD13-009_P.png','HSD13-013':'EN_hSD13-013_P_02.png'};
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
 [/bloom cup dx 25-26 challenge/i,{winner:'Sakura Miko hBP03-030 PR',top8:'Shirakami Fubuki hBP02-011 PR',participation:'So, That Makes You My Enemy hBP01-108 PR',mat:'bloomCupDXMat.png'}],
 [/bloom cup dx 26 challenge/i,{winner:'Todoroki Hajime & Hakos Baelz Playmat',top8:'Kazama Iroha hBP01-050 PR',participation:'miComet hBP05-040 PR'}]
];
const finalEvents=[{label:'Bloom Cup DX 25-26 Final Challenge',pattern:/bloom cup dx 25-26 final challenge/i,start:'2026-06-27',end:'2026-06-28',video:'8ic_-94YZv0',card:'Bloom Stage hBP06-090 PR',mat:'bloomCupDXJuneMat.png'},
 {label:'Bloom Cup DX 26 Final Challenge',pattern:/bloom cup dx 26 final challenge/i,start:'2026-10-11',end:'2026-10-13',video:'kjZEIPZpF14',card:'Friendly PC hBP05-074 PR',mat:'bloomCupDXOctMat.png'}];
function show(){if(!slides.length)return;index=(index+slides.length)%slides.length;$('slide').innerHTML=slides[index];$('slide').style.animation='none';void $('slide').offsetWidth;$('slide').style.animation='rise .45s ease both';$('counter').textContent=`${index+1} / ${slides.length}`;$('dots').innerHTML=slides.map((_,i)=>`<i class="${i===index?'on':''}"></i>`).join('');}
function build(data){
 currentData=data;
 if(!Array.isArray(data.tournaments)||!Array.isArray(data.matches))throw Error('JSON must contain tournaments and matches arrays');
 const owner=String(data.player_name||data.user?.player_name||data.user?.name||data.player?.name||data.profile?.player_name||data.profile?.name||data.owner_name||'').trim();
 const championName=['Markle','Aozora'].find(n=>n.toLowerCase()===owner.toLowerCase());
 const year=data.year||2026,allTime=String(year).toLowerCase()==='all'||String(year).toLowerCase()==='all-time',ts=data.tournaments.filter(t=>t.history_status==='completed'),ms=data.matches;
 const wins=ms.filter(m=>m.result==='win').length,losses=ms.filter(m=>m.result==='loss').length,draws=ms.filter(m=>m.result==='draw').length;
 const matchByEvent=new Map();for(const m of ms){const key=String(m.event_id);if(!matchByEvent.has(key))matchByEvent.set(key,[]);matchByEvent.get(key).push(m);}
 const isCup=t=>/(bloom|selection|entry)\s+cup/i.test(t.tournament_name||'');
 const isTop8=t=>Number(t.rank)>=1&&Number(t.rank)<=8;
 const isWinner=t=>Number(t.rank)===1;
 const cups=ts.filter(isCup),cupWins=cups.filter(isWinner).length,cupTop8=cups.filter(isTop8).length;
 const venues=new Map();for(const t of ts){const name=t.organizer||'Unknown venue';if(!venues.has(name))venues.set(name,{name,events:0,w:0,l:0,d:0,cupWins:0,top8:0,eventTops:0});const v=venues.get(name);v.events++;if(isWinner(t))v.eventTops++;if(isCup(t)&&isWinner(t))v.cupWins++;if(isCup(t)&&isTop8(t))v.top8++;for(const m of matchByEvent.get(String(t.event_id))||[]){if(m.result==='win')v.w++;else if(m.result==='loss')v.l++;else if(m.result==='draw')v.d++;}}
 const venueList=[...venues.values()].sort((a,b)=>b.events-a.events||a.name.localeCompare(b.name));
 const ratio=v=>v.w/(v.w+v.l+v.d||1);
 const eligible=venueList.filter(v=>v.w+v.l+v.d>=5);
 const strongest=[...eligible].sort((a,b)=>ratio(b)-ratio(a)||(b.w+b.l+b.d)-(a.w+a.l+a.d))[0];
 const bestCup=[...venueList].sort((a,b)=>b.cupWins-a.cupWins||b.events-a.events)[0];
 const bestTop8=[...venueList].sort((a,b)=>b.top8-a.top8||b.events-a.events)[0];
 const award=(label,v,value)=>`<div class="award"><small>${esc(label)}</small><strong>${esc(v?.name||'Not enough data')}</strong><span>${esc(value||'')}</span></div>`;
 const venueRows=venueList.map(v=>`<div class="rank"><b>⌂</b><div><strong>${esc(v.name)}</strong><small>${v.events} events · ${v.w}W ${v.l}L ${v.d}D · ${pct(v.w,v.w+v.l+v.d)} win · ${v.eventTops} event tops · ${v.cupWins} Cup wins · ${v.top8} Cup Top 8s</small></div></div>`).join('');
 const cupEventIds=new Set(ts.filter(isCup).map(t=>String(t.event_id)));const metaRanges=[['Elite Spark','2026-01-01','2026-02-20'],['Curious Universe','2026-02-20','2026-04-17'],['Enchant Regalia','2026-04-17','2026-06-19'],['Ayakashi Vermilion','2026-06-19','2026-09-25'],['Summer hologram','2026-09-25','2026-11-20'],['Diva Fever','2026-11-20','2027-01-01']];const selectedMeta=metaRanges.find(r=>r[0]===rivalMeta);const rivalMatches=ms.filter(m=>(!cupOnly||cupEventIds.has(String(m.event_id)))&&(!selectedMeta||(String(m.date||'').slice(0,10)>=selectedMeta[1]&&String(m.date||'').slice(0,10)<selectedMeta[2])));const rival=new Map();for(const m of rivalMatches){const n=String(m.opponent_name||'').trim();if(!n)continue;if(!rival.has(n))rival.set(n,{name:n,w:0,l:0,d:0,unknown:0});const r=rival.get(n);if(m.result==='win')r.w++;else if(m.result==='loss')r.l++;else if(m.result==='draw')r.d++;else r.unknown++;}
 const opponents=[...rival.values()].sort((a,b)=>(b.w+b.l+b.d+b.unknown)-(a.w+a.l+a.d+a.unknown)||a.name.localeCompare(b.name));const recurring=opponents.filter(r=>r.w+r.l+r.d>=3);const fav=[...recurring].sort((a,b)=>b.w/(b.w+b.l+b.d)-a.w/(a.w+a.l+a.d))[0];const nem=[...recurring].sort((a,b)=>b.l/(b.w+b.l+b.d)-a.l/(a.w+a.l+a.d))[0];
 const months=Array(12).fill(0);for(const m of ms){const mo=Number(String(m.date||'').slice(5,7));if(mo>=1&&mo<=12)months[mo-1]++;}const busiest=months.indexOf(Math.max(...months));
 const eras=[['Elite Spark','eliteSparkHeader.png','2026-01-01','2026-02-20'],['Curious Universe','curiousUniverseHeader.jpg','2026-02-20','2026-04-17'],['Enchant Regalia','enchantedRegaliaHeader.jpg','2026-04-17','2026-06-19'],['Ayakashi Vermilion','ayakashiVermillionHeader.jpg','2026-06-19','2026-09-25'],['Summer hologram','summerHologramHeader.jpg','2026-09-25','2026-11-20'],['Diva Fever','divaFeverHeader.jpg','2026-11-20','2027-01-01']].map(([name,file,start,end])=>{const rounds=ms.filter(m=>m.date>=start&&m.date<end);const w=rounds.filter(m=>m.result==='win').length,l=rounds.filter(m=>m.result==='loss').length,d=rounds.filter(m=>m.result==='draw').length;return {name,file,n:rounds.length,w,l,d};});
 const busiestMeta=[...eras].sort((a,b)=>b.n-a.n)[0],maxEra=Math.max(1,...eras.map(e=>e.n));
 const rewards=new Map();const add=(name,kind,source,opts={})=>{if(!name)return;const no=name.match(/h(?:BP|SD)\d{2}-\d{3}/i)?.[0].toUpperCase()||null;const art=opts.art||cardArt[no]||opts.mat||null;const key=kind==='pack'?'pack:'+name.toLowerCase():kind==='mat'?'mat:'+name.toLowerCase():`card:${no}:${opts.variant||'regular'}`;if(!rewards.has(key))rewards.set(key,{name,no,kind,art,count:0,source,estimated:!!opts.estimated,category:opts.category||kind});rewards.get(key).count++;};
 const pack=(vol,source,estimated=false)=>add(`Monthly Tournament Pack Vol.${vol} 2026`,'pack',source,{estimated});
 for(const t of ts){const title=String(t.tournament_name||''),date=String(t.date||''),played=(matchByEvent.get(String(t.event_id))||[]).length>0;
  const final=finalEvents.find(e=>e.pattern.test(title)&&date>=e.start&&date<e.end);
  if(final){if(played){add(final.card,'card',final.label,{art:final.video.startsWith('kj')?'EN_hBP05-074_P_DX.png':undefined,variant:'final',category:'final'});add(final.label+' Playmat','mat',final.label,{mat:final.mat,category:'final'});
   const rounds=matchByEvent.get(String(t.event_id))||[];const rw=rounds.filter(m=>m.result==='win').length;const extra=final.video.startsWith('kj')?(rw>=5?2:rw>=4?1:0):(rw>=4?2:rw>=3?1:0);for(let i=0;i<extra;i++)add(final.card,'card',final.label,{art:final.video.startsWith('kj')?'EN_hBP05-074_P_DX.png':undefined,variant:'final',category:'final'});
   if(isTop8(t)){const name=final.video.startsWith('kj')?'Gigi Murin hSD13-013 PR':'Mori Calliope hBP06-060 PR';const n=Number(t.rank)===1?4:Number(t.rank)===2?3:Number(t.rank)<=4?2:1;for(let i=0;i<n;i++)add(name,'card',final.label,{category:'final'});}
  }continue;}
  if(/lunar\s*new\s*year.*(special\s*)?tournament/i.test(title)&&date>='2026-02-01'&&date<='2026-02-28'){
   if(played)pack('01',title);
   if(isWinner(t))add('FUWAMOCO hBP03-004 PR','card',title,{category:'winner'});
   // The organizer's extra copy has an unknown recipient; do not infer it.
   continue;
  }
  const match=cupRules.find(([re])=>re.test(title));if(match){const rule=match[1];if(played&&rule.participation)add(rule.participation,'card',title,{category:'participation'});if(played&&rule.pack)pack(rule.pack,title);if(played&&rule.packByMonth){const mo=Number(date.slice(5,7));if(mo===4||mo===3)pack('02',title);else if(mo===5||mo===6)pack('03',title);}
   if(isTop8(t)&&rule.top8)add(rule.top8,'card',title,{category:'top8'});if(isWinner(t)&&rule.winner)add(rule.winner,/playmat/i.test(rule.winner)?'mat':'card',title,{mat:/playmat/i.test(rule.winner)?rule.mat:undefined,category:'winner'});continue;}
  if(played&&/(monthly|shop tournament|local tournament)/i.test(title)){const mo=Number(date.slice(5,7));if(mo>=1&&mo<=12)pack(String(Math.ceil(mo/2)).padStart(2,'0'),title,mo>=7&&mo<=8||mo>=11);}
 }
 const all=[...rewards.values()].sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));const packs=all.filter(r=>r.kind==='pack'),participation=all.filter(r=>r.kind==='card'&&r.category==='participation'),placements=all.filter(r=>r.kind!=='pack'&&r.category!=='participation');
 const row=r=>`<div class="prize-item">${r.art?img(r.art,r.name):'<span>✦</span>'}<div><strong>${esc(r.name)}</strong><small>${r.count} estimated · ${esc(r.category)}${r.estimated?' · inferred by date':''}</small></div></div>`;
 const section=(name,arr)=>arr.length?`<div class="prize-group"><h2>${esc(name)} ✦ ${arr.reduce((n,r)=>n+r.count,0)}</h2>${arr.map(row).join('')}</div>`:'';
 const cards=all.filter(r=>r.kind==='card'&&r.art);const cardCount=cards.reduce((n,r)=>n+r.count,0);const unique=new Set(cards.map(r=>r.no)).size;const most=[...cards].sort((a,b)=>b.count-a.count)[0];
 const pile=cards.sort((a,b)=>({final:0,winner:1,top8:2,participation:3}[a.category]??4)-({final:0,winner:1,top8:2,participation:3}[b.category]??4)||a.no.localeCompare(b.no)).map((r,i)=>`<div class="pile-card" tabindex="0" title="${esc(r.name)} ×${r.count}" style="--angle:${(i%5-2)*3}deg">${img(r.art,r.name)}<span>×${r.count}</span></div>`).join('');
 const expandedPile=cards.flatMap((r)=>Array.from({length:r.count},(_,copy)=>({r,copy}))).map(({r,copy},i)=>`<div class="pile-card" tabindex="0" title="${esc(r.name)} · copy ${copy+1} of ${r.count}" style="--angle:${((i*7)%13-6)*1.5}deg;transform:rotate(${((i*7)%13-6)*1.5}deg)">${img(r.art,r.name)}<span>${copy+1}/${r.count}</span></div>`).join('');
 const mats=all.filter(r=>r.kind==='mat'&&r.art);
 const expandedMats=mats.flatMap(r=>Array.from({length:r.count},(_,copy)=>({r,copy}))).map(({r,copy},i)=>`<div class="pile-card mat-card" tabindex="0" title="${esc(r.name)} · copy ${copy+1} of ${r.count}" style="--angle:${((i*5)%11-5)*1.5}deg">${img(r.art,r.name)}<span>${copy+1}/${r.count}</span></div>`).join('');
 const matPile=mats.map((r,i)=>`<div class="pile-card mat-card" tabindex="0" title="${esc(r.name)} ×${r.count}" style="--angle:${(i%5-2)*2}deg">${img(r.art,r.name)}<span>×${r.count}</span></div>`).join('');
 const monthNames=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
 const monthMax=Math.max(1,...months);
 const monthChart=`<div class="month-chart" role="img" aria-label="Rounds played by month: ${months.map((n,i)=>monthNames[i]+': '+n).join(', ')}">${months.map((n,i)=>`<div class="month-column"><strong>${n}</strong><div class="month-track"><div class="month-bar ${i===busiest?'peak':''}" style="height:${Math.max(0,n/monthMax*100)}%"></div></div><span>${monthNames[i]}</span></div>`).join('')}</div>`;
 const quietest=months.map((n,i)=>({n,i})).filter(x=>x.n>0).sort((a,b)=>a.n-b.n)[0];
 const finalAttended=finalEvents.filter(e=>ts.some(t=>e.pattern.test(String(t.tournament_name))&&String(t.date)>=e.start&&String(t.date)<e.end));
 const videos=finalAttended.map(e=>`<div><h2>${esc(e.label)}</h2><iframe class="video" src="https://www.youtube-nocookie.com/embed/${e.video}" title="${esc(e.label)}" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe><p><a style="color:#d7ff8c" href="https://www.youtube.com/watch?v=${e.video}" target="_blank" rel="noopener">Watch on YouTube ↗</a></p></div>`).join('');
 const streak=(()=>{let run=0,best=0;for(const m of [...ms].sort((a,b)=>String(a.date).localeCompare(String(b.date))||Number(a.round)-Number(b.round))){run=m.result==='win'?run+1:0;best=Math.max(best,run);}return best;})();
 const opponentRow=(r,i)=>`<div class="rank"><b>${i+1}</b><div><strong>${esc(r.name)}</strong><small>${r.w}W ${r.l}L ${r.d}D${r.unknown?' · '+r.unknown+' unknown':''} · ${pct(r.w,r.w+r.l+r.d)} win · ${pct(r.l,r.w+r.l+r.d)} loss</small></div></div>`;
 const ranks=opponents.slice(0,5).map(opponentRow).join('');
 const allRivals=opponents.map(opponentRow).join('');
 const extremes=`<div class="awards">${award('Highest win ratio',fav,fav?`${fav.w}W–${fav.l}L–${fav.d}D · ${pct(fav.w,fav.w+fav.l+fav.d)} wins`:'Minimum 3 matches')}${award('Highest loss ratio',nem,nem?`${nem.w}W–${nem.l}L–${nem.d}D · ${pct(nem.l,nem.w+nem.l+nem.d)} losses`:'Minimum 3 matches')}</div>`;
 slides=[
 frame(allTime?'Your all-time hOCG':'Your year in hOCG',allTime?`<span class="accent">All-Time</span><br>Wrapped.`:`<span class="accent">${year}</span><br>Wrapped.`,`<p class="subtitle">Every round, every rival, every trophy. Your story begins here. ✦</p>`),
 frame('The grind',`<span class="accent">${ts.length}</span> tournaments.`,`<div class="cards">${stat(ms.length,'Rounds played')}${stat(venues.size,'Venues visited')}${stat(cups.length,'Cup events')}</div>`),
 frame('The scorecard',`<span class="accent">${pct(wins,wins+losses+draws)}</span><br>win rate.`,`<div class="cards">${stat(wins,'Wins')}${stat(losses,'Losses')}${stat(draws,'Draws')}</div>`),
 frame('Consistency is a superpower',`<span class="accent">${streak}</span> wins<br>in a row.`,`<p class="subtitle">Your longest recorded winning streak.</p>`),
 frame('Your busiest month',`<span class="accent">${['January','February','March','April','May','June','July','August','September','October','November','December'][busiest]}</span>`,`<p class="subtitle">${months[busiest]} rounds played. ${allTime?'Your history at a glance:':'Your year at a glance:'}</p>${monthChart}<div class="awards">${award('Busiest month',{name:monthNames[busiest]},months[busiest]+' rounds')}${award('Quietest active month',quietest?{name:monthNames[quietest.i]}:null,quietest?quietest.n+' rounds':'No active months')}${award('Monthly average',{name:(ms.length/12).toFixed(1)+' rounds'},'Across 12 months')}</div>`),
 frame('Home turf heroes',`Where you <span class="accent">played.</span>`,`<div class="scroll">${venueRows}</div><div class="awards">${award('⚔ Your Stronghold',strongest,strongest?pct(strongest.w,strongest.w+strongest.l+strongest.d)+' win · minimum 5 matches':'Minimum 5 matches')}${award('🏆 Your Kingdom',bestCup,bestCup?.cupWins+' Cup wins')}${award('✦ Your Lucky Charm',bestTop8,bestTop8?.top8+' Cup Top 8s')}</div>`),
 frame('Familiar faces',`Your <span class="accent">recurring rivals.</span>`,`<div class="rival-filters"><label for="rivalMetaSelect" class="rival-filter-label">Set / Meta</label><select id="rivalMetaSelect" aria-label="Filter Familiar Faces by set or meta" class="rivals-toggle rival-meta-select"><option value="all" ${rivalMeta==='all'?'selected':''}>All metas</option>${metaRanges.map(r=>`<option value="${esc(r[0])}" ${rivalMeta===r[0]?'selected':''}>${esc(r[0])}</option>`).join('')}</select><button type="button" class="rivals-toggle" id="cupOnlyToggle" aria-pressed="${cupOnly}">${cupOnly?'✓ Cup matches only':'All matches · Filter cups'}</button></div><div class="scroll">${ranks}</div>${extremes}<button type="button" class="rivals-toggle" id="rivalsToggle" aria-expanded="false" aria-controls="allRivals">Show all opponents (${opponents.length}) ↓</button><div id="allRivals" class="scroll rivals-all" hidden><h2>All opponents · most played first</h2>${allRivals||'<p>No recorded opponents.</p>'}</div><p class="prize-note">Ratios exclude unknown results; highlights require at least 3 decided matches.</p>`),
 frame('The metas you survived',`Six eras.<br><span class="accent">One journey.</span>`,`<div class="scroll">${eras.map(e=>`<div class="meta">${img(e.file,e.name)}<div class="meta-info"><strong>${esc(e.name)} · ${e.n} rounds</strong><div style="font-weight:800;color:#d7ff8c;font-size:1.05rem;margin:7px 0">${e.w+e.l+e.d?pct(e.w,e.w+e.l+e.d):'N/A'} WIN RATE</div><small>${e.w}W · ${e.l}L · ${e.d}D</small><div class="bar"><i style="width:${100*e.n/maxEra}%"></i></div></div></div>`).join('')}</div><p class="prize-note">Most played meta: ${esc(busiestMeta.name)}</p>`),
 frame('The prize chase',`<span class="accent">${cupWins}</span> Cup wins.<br><span class="accent">${cupTop8}</span> Top 8s.`,`<p class="subtitle">Bloom, Selection, and Entry Cups. Top 8 includes first place.</p><div class="cards">${stat(cups.length,'Cup entries')}${stat(cupWins,'Cup wins')}${stat(cupTop8,'Top 8 finishes')}</div><h2>✦ The Collector’s Stash</h2><div class="cards">${stat(cardCount,'Prize cards')}${stat(unique,'Unique card numbers')}</div><div class="most-card">${stat(most?.name||'None','Most collected card')}<p>${most?most.count+' estimated copies · '+most.no:'No prize cards recorded'}</p></div><button type="button" id="stashToggle" class="rivals-toggle" aria-expanded="true" aria-controls="stashExpanded stashGrouped" style="margin:12px 0">Collect copies into stacks ↑</button><div id="stashExpanded" class="pile" style="display:flex;flex-wrap:wrap;gap:10px;padding:16px">${expandedPile||'<p>No mapped prize cards yet.</p>'}</div><div id="stashGrouped" class="pile" hidden style="display:none">${pile||'<p>No mapped prize cards yet.</p>'}</div><h2>✦ Your Playmat Collection</h2><div class="cards">${stat(mats.reduce((n,r)=>n+r.count,0),'Playmats won')}${stat(mats.length,'Unique playmats')}</div><button type="button" id="matToggle" class="rivals-toggle" aria-expanded="true" aria-controls="matsExpanded matsGrouped" style="margin:12px 0">Collect playmats into stacks ↑</button><div id="matsExpanded" class="pile mat-pile" style="display:flex;flex-wrap:wrap;gap:12px;padding:16px">${expandedMats||'<p>No mapped playmat wins yet.</p>'}</div><div id="matsGrouped" class="pile mat-pile" hidden style="display:none">${matPile||'<p>No mapped playmat wins yet.</p>'}</div><p class="prize-note">Estimated qualifications, not verified possessions. Promo packs excluded from the card pile.</p>`),
 frame('The prize vault',`Your <span class="accent">Cup rewards.</span>`,`<div class="scroll">${section('Promo packs',packs)}${section('Entry & participation promos',participation)}${section('Top 8 & winner rewards',placements)}</div><p class="prize-note">Estimated eligibility only. Conditional and random prizes excluded. Prize card artwork is bundled locally.</p>`),
 ...(finalAttended.length?[frame('The big stage',`You reached the <span class="accent">Final Challenge.</span>`,`<div class="scroll">${videos}</div>`)]:[]),
 ...(championName?[frame('The champions',`<span class="accent">${esc(championName)}</span><br>YOU ARE THE CHAMPION?!`,`<div class="champions"><div class="champion">${img('champion-trophy.png','Golden trophy')}<small>DX FINAL SELECTION</small><strong>${esc(championName)}</strong><small>CHAMPION</small></div></div>`)]:[]),
 frame(allTime?'Your history. Your legend.':'Your year. Your legend.',allTime?`<span class="accent">All time</span> is<br>your era.`:`<span class="accent">${year}</span> was<br>your era.`,`<div class="cards">${stat(ms.length,'Rounds')}${stat(wins,'Wins')}${stat(pct(wins,wins+losses+draws),'Win rate')}${stat(cupWins,'Cup wins')}</div><p class="subtitle">Developed by CraftWork ✦</p>`)
 ];
 summary={year,tournaments:ts.length,rounds:ms.length,wins,losses,draws,winRate:pct(wins,wins+losses+draws),cupWins,cupTop8,packs:packs.reduce((n,r)=>n+r.count,0),meta:busiestMeta.name,metaImage:busiestMeta.file,metaRounds:busiestMeta.n,mostCard:most?.name||'None',mostCardNo:most?.no||'',mostCardCount:most?.count||0,mostCardImage:most?.art||null};index=0;show();
}
$('slide').addEventListener('change',e=>{if(e.target.id!=='rivalMetaSelect')return;rivalMeta=e.target.value;const old=index;build(currentData);index=old;show();});
$('slide').addEventListener('click',e=>{
 const matButton=e.target.closest('#matToggle');if(matButton){const expanded=$('matsExpanded'),grouped=$('matsGrouped');const collapse=!expanded.hidden;expanded.hidden=collapse;grouped.hidden=!collapse;expanded.style.display=collapse?'none':'flex';grouped.style.display=collapse?'flex':'none';matButton.setAttribute('aria-expanded',String(!collapse));matButton.textContent=collapse?'Spread out every playmat ↓':'Collect playmats into stacks ↑';return;}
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
async function drawImageContained(ctx,file,x,y,w,h){
 if(!file)return false;
 try{const image=new Image();image.src='assets/'+encodeURIComponent(file);await image.decode();const scale=Math.min(w/image.naturalWidth,h/image.naturalHeight);const dw=image.naturalWidth*scale,dh=image.naturalHeight*scale;ctx.drawImage(image,x+(w-dw)/2,y+(h-dh)/2,dw,dh);return true;}catch(err){console.warn('Could not load summary image',file,err);return false;}
}
$('save').onclick=async()=>{
 if(!summary)return;
 const s=summary,c=document.createElement('canvas');c.width=1200;c.height=1950;const x=c.getContext('2d');
 const g=x.createLinearGradient(0,0,1200,1950);g.addColorStop(0,'#211248');g.addColorStop(.55,'#523182');g.addColorStop(1,'#ae55bd');x.fillStyle=g;x.fillRect(0,0,1200,1950);
 function text(t,a,b,size=42,color='white'){x.fillStyle=color;x.font=`bold ${size}px system-ui`;x.fillText(String(t),a,b);}
 function box(a,b,w,h,color='#ffffff55'){x.fillStyle=color;x.beginPath();x.roundRect(a,b,w,h,28);x.fill();}
 text('✦ HOLOLIVE OCG WRAPPED',75,125,43,'#d7ff8c');text((String(s.year).toLowerCase()==='all'||String(s.year).toLowerCase()==='all-time'?'ALL TIME · YOUR HISTORY, YOUR LEGEND':s.year+' · YOUR YEAR, YOUR LEGEND'),75,225,62);
 const values=[['TOURNAMENTS',s.tournaments],['ROUNDS',s.rounds],['WINS',s.wins],['LOSSES',s.losses],['DRAWS',s.draws],['WIN RATE',s.winRate]];
 values.forEach(([label,value],i)=>{const a=75+(i%2)*530,b=300+Math.floor(i/2)*190;box(a,b,495,165);text(label,a+25,b+48,27,'#ffffff');text(value,a+25,b+123,60);});
 box(75,890,1030,170);text('✦ THE PRIZE CHASE',110,949,35,'#d7ff8c');text(s.cupWins+' Cup wins · '+s.cupTop8+' Top 8s',110,1000,42);text(s.packs+' estimated promo packs',110,1037,25);
 box(75,1090,1030,320);text('MOST PLAYED META',108,1144,30,'#d7ff8c');
 await drawImageContained(x,s.metaImage,100,1170,530,215);text(s.meta,660,1260,33);text(s.metaRounds+' rounds played',660,1310,27,'#ffffff');
 box(75,1440,1030,360);text('MOST COLLECTED PRIZE CARD',108,1496,30,'#d7ff8c');
 await drawImageContained(x,s.mostCardImage,105,1520,190,250);
 x.font='bold 32px system-ui';x.fillStyle='#fff';const words=s.mostCard.split(' ');let line='',lineY=1605;for(const word of words){const next=line?line+' '+word:word;if(x.measureText(next).width>735&&line){text(line,330,lineY,32);lineY+=44;line=word;}else line=next;}if(line)text(line,330,lineY,32);
 text(s.mostCardNo,330,1705,28,'#ffffff');text(s.mostCardCount+' estimated copies',330,1752,27);
 text('Developed by CraftWork ✦',75,1858,30,'#ffffff');
  text('Unofficial fan-made tool. Not affiliated with or endorsed by',75,1900,21,'#ffffff');
  text('Bushiroad, COVER Corporation, or hololive production.',75,1928,21,'#ffffff');
 c.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`hocg-${String(s.year).toLowerCase().startsWith("all")?"all-time":s.year}-wrapped-summary.png`;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);},'image/png');
};

if(typeof browser!=='undefined'&&browser.runtime)browser.runtime.sendMessage({type:'WRAPPED_READY'}).then(r=>{if(r?.data)build(r.data);}).catch(()=>{});
