'use strict';
const slide = document.getElementById('slide'), dots = document.getElementById('dots'), count = document.getElementById('count');
let slides=[], index=0, summaryData=null;
const esc = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pct = (a,b) => b ? (100*a/b).toFixed(1)+'%' : '0%';
const plural = (n,s) => n===1?s:s+'s';
const stat = (n,label) => `<div class="card"><div class="number">${esc(n)}</div><div class="label">${esc(label)}</div></div>`;
const frame = (tag,title,body) => `<div class="eyebrow">${esc(tag)}</div><h1 class="headline">${title}</h1>${body}`;
const renderTopEntries = (entries,n=5) => entries.slice(0,n).map(([name,v],i)=>`<div class="rank"><b>${i+1}</b><div><strong>${esc(name)}</strong><small>${esc(v)} ${plural(v,'time')}</small></div></div>`).join('');
const OFFICIAL = 'https://en.hololive-official-cardgame.com';
// Locate official promo card art by number in the official card list. Never substitute a different card image.
let promoDocPromise;
async function hydratePrizeCards() {
  const images=[...slide.querySelectorAll('img[data-prize-card]')];
  if (!images.length) return;
  try {
    promoDocPromise ||= fetch(OFFICIAL+'/cardlist/cardsearch/?expansion=hPR&view=image')
      .then(r=>{if(!r.ok)throw Error('Card list unavailable');return r.text()})
      .then(html=>new DOMParser().parseFromString(html,'text/html'));
    const doc=await promoDocPromise;
    for(const img of images){
      const number=img.dataset.prizeCard;
      // Find the smallest nearby card container that contains the card number and its artwork.
      const candidates=[...doc.querySelectorAll('a,li,article,div')].filter(el=>el.textContent?.toUpperCase().includes(number) && el.querySelector('img'));
      const container=candidates.sort((a,b)=>a.textContent.length-b.textContent.length)[0];
      const raw=container?.querySelector('img')?.getAttribute('data-src') || container?.querySelector('img')?.getAttribute('src');
      if (!raw) continue;
      const url=new URL(raw,OFFICIAL);
      if(url.protocol==='https:' && url.hostname.endsWith('hololive-official-cardgame.com') && img.isConnected){img.src=url.href;img.hidden=false;}
    }
  } catch { /* retain readable names and official event links */ }
}
function show() {
  if (!slides.length) return;
  slide.innerHTML=slides[index]; void hydratePrizeCards(); slide.style.animation='none'; void slide.offsetWidth; slide.style.animation='rise .45s ease both';
  count.textContent=`${index+1} / ${slides.length}`;
  dots.innerHTML=slides.map((_,i)=>`<span class="dot ${i===index?'active':''}"></span>`).join('');
  document.getElementById('prev').disabled=index===0;
  document.getElementById('next').textContent=index===slides.length-1?'Replay ↻':'Next →';
}
function build(data) {
  if (!data || !Array.isArray(data.matches) || !Array.isArray(data.tournaments)) throw Error('Not a Bushi history export.');
  const year=data.year||2026, ts=data.tournaments.filter(t=>t.history_status==='completed'), ms=data.matches;
  const w=ms.filter(m=>m.result==='win').length,l=ms.filter(m=>m.result==='loss').length,d=ms.filter(m=>m.result==='draw').length;
  const venues=new Map(), rivals=new Map(), opponentRecords=new Map(), months=Array(12).fill(0), monthlyWins=Array(12).fill(0);
  for(const t of ts) venues.set(t.organizer||'Unknown venue',(venues.get(t.organizer||'Unknown venue')||0)+1);
  for(const m of ms){
    const month=Number(String(m.date).slice(5,7))-1;
    if(month>=0&&month<12){months[month]++;if(m.result==='win')monthlyWins[month]++;}
    const opp=String(m.opponent_name||'').trim();
    if(opp){
      rivals.set(opp,(rivals.get(opp)||0)+1);
      if(!opponentRecords.has(opp)) opponentRecords.set(opp,{name:opp,wins:0,losses:0,draws:0,unknown:0});
      const record=opponentRecords.get(opp);
      if(m.result==='win') record.wins++;
      else if(m.result==='loss') record.losses++;
      else if(m.result==='draw') record.draws++;
      else record.unknown++;
    }
  }
  const ordered = map=>[...map.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
  const rivalStandings=[...opponentRecords.values()].map(r=>({...r, played:r.wins+r.losses+r.draws+r.unknown, decided:r.wins+r.losses+r.draws, winRate:r.wins+r.losses+r.draws ? r.wins/(r.wins+r.losses+r.draws):null, lossRate:r.wins+r.losses+r.draws ? r.losses/(r.wins+r.losses+r.draws):null}));
  const frequentRivals=[...rivalStandings].sort((a,b)=>b.played-a.played||a.name.localeCompare(b.name)).slice(0,5);
  // Three recorded decisions minimum avoids labeling a single encounter a nemesis or favourite matchup.
  const eligibleRivals=rivalStandings.filter(r=>r.decided>=3);
  const byWin=[...eligibleRivals].sort((a,b)=>b.winRate-a.winRate||b.decided-a.decided||a.name.localeCompare(b.name));
  const byLoss=[...eligibleRivals].sort((a,b)=>b.lossRate-a.lossRate||b.decided-a.decided||a.name.localeCompare(b.name));
  const rivalLine=r=>`<div class="rank"><b>✦</b><div><strong>${esc(r.name)}</strong><small>${r.wins}W–${r.losses}L–${r.draws}D · ${pct(r.wins,r.decided)} win rate · ${r.played} meetings${r.unknown?' ('+r.unknown+' unknown)':''}</small></div></div>`;
  const rivalStandingsHtml=frequentRivals.map((r,i)=>`<div class="rank"><b>${i+1}</b><div><strong>${esc(r.name)}</strong><small>${r.wins}W–${r.losses}L–${r.draws}D · ${pct(r.wins,r.decided)} win rate · ${r.played} meetings${r.unknown?' ('+r.unknown+' unknown)':''}</small></div></div>`).join('');
  const rivalExtremes=eligibleRivals.length?`<div class="rival-extremes"><div class="card"><div class="eyebrow">Highest win ratio</div><strong>${esc(byWin[0].name)}</strong><div class="number">${pct(byWin[0].wins,byWin[0].decided)}</div><small>${byWin[0].wins}W–${byWin[0].losses}L–${byWin[0].draws}D</small></div><div class="card"><div class="eyebrow">Highest loss ratio</div><strong>${esc(byLoss[0].name)}</strong><div class="number">${pct(byLoss[0].losses,byLoss[0].decided)}</div><small>${byLoss[0].wins}W–${byLoss[0].losses}L–${byLoss[0].draws}D</small></div></div>`:`<p class="subtitle">No opponents with at least 3 decided matches yet.</p>`;
  const bestMonth=months.indexOf(Math.max(...months));
  const names=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const max=Math.max(1,...months);
  const bars=months.map((v,i)=>`<div class="barwrap"><div class="barvalue">${v}</div><div class="bar" style="height:${Math.max(2,100*v/max)}%"></div><div class="barlabel">${names[i]}</div></div>`).join('');
  let streak=0,best=0;
  for(const m of [...ms].sort((a,b)=>String(a.date).localeCompare(String(b.date))||Number(a.event_id)-Number(b.event_id)||Number(a.round)-Number(b.round))){if(m.result==='win'){streak++;best=Math.max(best,streak);}else streak=0;}
  const validRanks=ts.filter(t=>Number.isFinite(Number(t.rank))&&Number(t.rank)>0);
  const bestRank=validRanks.length?Math.min(...validRanks.map(t=>Number(t.rank))):null;
  // Only recorded final placements count. A championship also counts as Top 8.
  const cupTypes = [
    {label:'Bloom Cups', re:/\bbloom\s+cup\b/i},
    {label:'Selection Cups', re:/\bselection\s+cup\b/i},
    {label:'Entry Cups', re:/\bentry\s+cup\b/i}
  ];
  const cupRows = cupTypes.map(type => {
    const events=data.tournaments.filter(t=>type.re.test(String(t.tournament_name||'')));
    const ranked=events.filter(t=>t.rank!=null && Number.isFinite(Number(t.rank)) && Number(t.rank)>0);
    return {label:type.label, entries:events.length, wins:ranked.filter(t=>Number(t.rank)===1).length,
      top8:ranked.filter(t=>Number(t.rank)<=8).length, unknown:events.length-ranked.length};
  });
  const cupTotals=cupRows.reduce((a,r)=>({entries:a.entries+r.entries,wins:a.wins+r.wins,top8:a.top8+r.top8,unknown:a.unknown+r.unknown}),{entries:0,wins:0,top8:0,unknown:0});
  const cupBreakdown=cupRows.map(r=>`<div class="rank"><b>✦</b><div><strong>${esc(r.label)}</strong><small>${r.wins} wins · ${r.top8} Top 8 finishes · ${r.entries} events${r.unknown?' · '+r.unknown+' unranked':''}</small></div></div>`).join('');

  // English set-release eras. Boundaries are inclusive of release day.
  const metaEras = [
    {name:'Elite Spark', image:'assets/eliteSparkHeader.png', path:'/products/post/booster-pack-elite-spark/', start:'2026-01-01', end:'2026-02-20'},
    {name:'Curious Universe', image:'assets/curiousUniverseHeader.jpg', path:'/products/post/booster-pack-curious-universe/', start:'2026-02-20', end:'2026-04-17'},
    {name:'Enchant Regalia', image:'assets/enchantedRegaliaHeader.jpg', path:'/products/post/enchant-regalia/', start:'2026-04-17', end:'2026-06-19'},
    {name:'Ayakashi Vermilion', image:'assets/ayakashiVermillionHeader.jpg', path:'/products/post/booster-pack-ayakashi-vermilion/', start:'2026-06-19', end:'2026-09-25'},
    {name:'Summer hologram', image:'assets/summerHologramHeader.jpg', path:'/products/post/summer-hologram/', start:'2026-09-25', end:'2026-11-20'},
    {name:'Diva Fever', image:'assets/divaFeverHeader.jpg', path:'/products/post/diva-fever/', start:'2026-11-20', end:'2027-01-01'}
  ].map(era=>({...era,rounds:ms.filter(m=>String(m.date)>=era.start&&String(m.date)<era.end).length}));
  const mostPlayedMeta=metaEras.reduce((a,b)=>b.rounds>a.rounds?b:a,metaEras[0]);
  const metaMax=Math.max(1,...metaEras.map(e=>e.rounds));
  const metaBars=metaEras.map(e=>`<div class="meta-entry"><a href="${OFFICIAL+e.path}" target="_blank" rel="noopener noreferrer" class="meta-art" aria-label="Official ${esc(e.name)} product"><img src="${esc(e.image)}" alt="${esc(e.name)} set banner"></a><div class="meta-stat"><div class="meta-label"><span>${esc(e.name)}</span><span>${e.rounds} rounds</span></div><div class="meta-track"><div class="meta-fill" style="width:${100*e.rounds/metaMax}%"></div></div></div></div>`).join('');
  const rewardRules = [
    {test:/elite spark entry cup/i, url:'/events/post/elitesparkentrycup/', winner:'FUWAMOCO Entry Cup Playmat'},
    {test:/curious universe entry cup/i, url:'/events/post/curious-universe-entry-cup/', winner:'Shiori Novella & Koseki Bijou Entry Cup Playmat'},
    {test:/enchant regalia entry cup/i, url:'/events/post/enchant-regalia-entry-cup/', winner:'Nerissa Ravencroft Entry Cup Playmat'},
    {test:/ayakashi vermilion entry cup/i, url:'/events/post/ayakashi-vermilion-entry-cup/', winner:'Hakos Baelz Entry Cup Playmat'},
    {test:/diva fever selection cup/i, url:'/events_detail/diva-fever_selection-cup/', winner:'Diva Fever Selection Cup Playmat'},
    {test:/bloom cup.*yukihana lamy/i, url:'/event/post/bloom-cup-yukihana-lamy/', winner:'Yukihana Lamy hBP04-048 PR', top8:'Omaru Polka hBP01-070 PR'},
    {test:/bloom cup.*raora panthera/i, url:'/events/post/bloom-cup-raora-panthera/', winner:'Raora Panthera hBP06-013 PR', top8:'Kazama Iroha hBP01-050 PR'},
    {test:/bloom cup.*isaki riona/i, url:'/events_detail/bloom-cup-isaki-riona/', winner:'Isaki Riona hBP06-020 PR', top8:'FUWAMOCO hBP03-050 PR'},
    {test:/bloom cup.*hoshimachi suisei/i, url:'/events_detail/bloom-cup-hoshimachi-suisei/', winner:'Hoshimachi Suisei hBP05-037 PR', top8:'Robocosan hBP03-059 PR'},
    {test:/bloom cup dx 25-26 challenge/i, url:'/events/post/bloom-cup-dx-25-26-challenge/'},
    {test:/bloom cup dx\s+challenge season 2/i, url:'/events/post/bloom-cup-dx-26-challenge/', winner:'Todoroki Hajime & Hakos Baelz Playmat', top8:'Kazama Iroha hBP01-050 PR'}
  ];
  // Participation rewards are separate from placement rewards and require played rounds.
  const participationRules = [
    {test:/elite spark entry cup/i, url:'/events/post/elitesparkentrycup/', pack:'Monthly Tournament Pack Vol.01 2026'},
    {test:/curious universe entry cup/i, url:'/events/post/curious-universe-entry-cup/', pack:'Monthly Tournament Pack Vol.02 2026'},
    {test:/enchant regalia entry cup/i, url:'/events/post/enchant-regalia-entry-cup/', dated:[['2026-04-18','2026-05-01','Monthly Tournament Pack Vol.02 2026'],['2026-05-01','2026-06-01','Monthly Tournament Pack Vol.03 2026']]},
    {test:/ayakashi vermilion entry cup/i, url:'/events/post/ayakashi-vermilion-entry-cup/', card:'Hakos Baelz hBP06-041 PR'},
    {test:/diva fever selection cup/i, url:'/events_detail/diva-fever_selection-cup/', card:'Frontier Spirit hBP07-100 PR'},
    {test:/bloom cup.*raora panthera/i, url:'/events/post/bloom-cup-raora-panthera/', card:'miComet hBP05-040 PR'},
    {test:/bloom cup.*isaki riona/i, url:'/events_detail/bloom-cup-isaki-riona/', card:'A Group of Criminals That Escaped from The Cell hSD12-015 PR'},
    {test:/bloom cup.*hoshimachi suisei/i, url:'/events_detail/bloom-cup-hoshimachi-suisei/', card:'Friendly PC hBP05-074 PR'},
    {test:/bloom cup.*yukihana lamy/i, url:'/event/post/bloom-cup-yukihana-lamy/', dated:[['2026-04-18','2026-05-01','Monthly Tournament Pack Vol.02 2026'],['2026-05-01','2026-06-15','Monthly Tournament Pack Vol.03 2026']]},
    {test:/bloom cup dx 26 challenge/i, url:'/events/post/bloom-cup-dx-26-challenge/', card:'miComet hBP05-040 PR'}
  ];
  const earned = new Map();
  let unmapped = 0;
  for (const t of data.tournaments) {
    const rank=Number(t.rank);
    if (t.rank==null || !Number.isInteger(rank) || rank<1 || rank>8) continue;
    const title=String(t.tournament_name||'');
    if (!/(bloom|entry|selection)\s+cup/i.test(title) && !/bloom cup dx/i.test(title)) continue;
    const rule=rewardRules.find(r=>r.test.test(title));
    if (!rule) {unmapped++; continue;}
    const items=[];
    if (rank<=8 && rule.top8) items.push(rule.top8);
    if (rank===1 && rule.winner) items.push(rule.winner);
    for (const item of items) {
      const cardNo=item.match(/h(?:BP|SD)\d{2}-\d{3}/i)?.[0].toUpperCase() || null;
      const key=cardNo ? `card:${cardNo}` : `mat:${item.toLowerCase()}`;
      if (!earned.has(key)) earned.set(key,{name:item, cardNo, count:0, sources:new Set(), type:/playmat/i.test(item)?'Playmat':'PR card'});
      earned.get(key).count++;
      earned.get(key).sources.add(rule.url);
    }
  }
  for (const t of ts) {
    const title=String(t.tournament_name||'');
    const rule=participationRules.find(r=>r.test.test(title));
    if(!rule || !ms.some(m=>String(m.event_id)===String(t.event_id))) continue;
    const date=String(t.date||'').slice(0,10);
    const item=rule.card||rule.pack||rule.dated?.find(([start,end])=>date>=start&&date<end)?.[2];
    if(!item) continue;
    const cardNo=item.match(/h(?:BP|SD)\d{2}-\d{3}/i)?.[0].toUpperCase()||null;
    const isPack=/pack/i.test(item);
    const key=cardNo?`card:${cardNo}`:isPack?`pack:${item.toLowerCase()}`:`mat:${item.toLowerCase()}`;
    if(!earned.has(key)) earned.set(key,{name:item,cardNo,count:0,sources:new Set(),type:isPack?'Promo pack':'PR card',participation:0});
    const entry=earned.get(key);entry.count++;entry.participation=(entry.participation||0)+1;entry.sources.add(rule.url);
  }
  // Monthly local shop events: use published pack periods when known, otherwise
  // extrapolate the two-month volume sequence. Never count registrations without rounds.
  const monthlyPackByDate = date => {
    const month=Number(date.slice(5,7));
    if(!/^2026-\d{2}-\d{2}$/.test(date)||month<1||month>12)return null;
    const vol=Math.ceil(month/2);
    return {name:`Monthly Tournament Pack Vol.${String(vol).padStart(2,'0')} 2026`,
      verified:vol===1||vol===2||vol===3||vol===5};
  };
  for(const t of ts){
    const title=String(t.tournament_name||'');
    // Monthly local tournaments only. Cup-specific participation rules are handled above.
    if(!/(?:monthly|shop tournament|local tournament)/i.test(title))continue;
    if(!ms.some(m=>String(m.event_id)===String(t.event_id)))continue;
    const mapping=monthlyPackByDate(String(t.date||'').slice(0,10));
    if(!mapping)continue;
    const key=`pack:${mapping.name.toLowerCase()}`;
    if(!earned.has(key))earned.set(key,{name:mapping.name,cardNo:null,count:0,sources:new Set(),type:'Promo pack',participation:0,inferred:0});
    const entry=earned.get(key);entry.count++;entry.participation=(entry.participation||0)+1;
    if(!mapping.verified)entry.inferred=(entry.inferred||0)+1;
    entry.sources.add('/events/post/monthly-shop-tournament/');
  }
  const prizeItems=[...earned.values()].sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));
  const prizeRow=(r,quantity,kind)=>{
    const details=[...r.sources].map((path,i)=>`<a href="${OFFICIAL+path}" target="_blank" rel="noopener noreferrer">${r.sources.size>1?'Source '+(i+1):'Official prize details'} ↗</a>`).join(' · ');
    const art=r.cardNo?`<div class="prize-art"><img data-prize-card="${esc(r.cardNo)}" alt="${esc(r.name)} promo card" hidden><span>✦</span></div>`:`<div class="prize-art"><span>▰</span></div>`;
    return `<div class="prize-item">${art}<div><strong>${esc(r.name)}</strong><small>${esc(kind)} · ${quantity} estimated ${quantity===1?'reward':'rewards'}${r.inferred?' · '+r.inferred+' inferred by date':''}<br>${details}</small></div></div>`;
  };
  const prizeSection=(title,items,kind)=>items.length?`<section class="prize-group"><h2>${esc(title)} <span>✦ ${items.reduce((n,r)=>n+r.quantity,0)}</span></h2>${items.map(r=>prizeRow(r,r.quantity,kind)).join('')}</section>`:'';
  const packItems=prizeItems.filter(r=>r.type==='Promo pack').map(r=>({...r,quantity:r.count}));
  const entryItems=prizeItems.filter(r=>r.type==='PR card'&&r.participation>0).map(r=>({...r,quantity:r.participation}));
  const placementItems=prizeItems.filter(r=>r.count-(r.participation||0)>0).map(r=>({...r,quantity:r.count-(r.participation||0)}));
  const prizeGallery=[
    prizeSection('Promo packs',packItems,'Participation pack'),
    prizeSection('Entry & participation promos',entryItems,'Participation PR card'),
    prizeSection('Top 8 & winner rewards',placementItems,'Placement reward')
  ].join('');
  const finalChallenges = [
    {label:'Bloom Cup DX 25-26 Final Challenge', key:/bloom\s+cup\s+dx\s+25-26\s+final\s+challenge/i, dateStart:'2026-06-27', dateEnd:'2026-06-28', video:'8ic_-94YZv0', caption:'Official event recap with Bae & Biboo'},
    {label:'Bloom Cup DX 26 Final Challenge', key:/bloom\s+cup\s+dx\s+26\s+final\s+challenge/i, dateStart:'2026-10-11', dateEnd:'2026-10-13', video:'kjZEIPZpF14', caption:'Official single-elimination finals broadcast'}
  ].map(event=>({...event, appearances:data.tournaments.filter(t=>event.key.test(String(t.tournament_name||'')) && String(t.date)>=event.dateStart && String(t.date)<event.dateEnd)}));
  const attendedFinal = finalChallenges.some(e=>e.appearances.length);
  const videoCards=finalChallenges.filter(e=>e.appearances.length).map(e=>{
    const badge=e.appearances.length ? `Attended · ${e.appearances.map(t=>esc(t.date)+(t.rank!=null?' · Rank #'+esc(t.rank):' · Placement unavailable')).join(' / ')}` : 'No appearance found in export';
    return `<div class="card" style="padding:14px"><div style="font-weight:850;margin-bottom:5px">${esc(e.label)}</div><div style="color:#caff80;font-size:.82rem;margin-bottom:10px">${badge}</div><div style="position:relative;aspect-ratio:16/9;background:#090719;border-radius:10px;overflow:hidden"><iframe loading="lazy" title="${esc(e.caption)}" src="https://www.youtube-nocookie.com/embed/${e.video}" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen style="width:100%;height:100%;border:0"></iframe></div><a href="https://www.youtube.com/watch?v=${e.video}" target="_blank" rel="noopener noreferrer" style="color:#caff80;font-size:.83rem;display:inline-block;margin-top:8px">Watch on YouTube ↗</a></div>`;
  }).join('');
  slides=[
    frame('Your year in hololive OCG',`<span class="accent">${esc(year)}</span><br>WRAPPED.`,`<p class="subtitle">Every pairing. Every comeback. Every “one more round.” Let's relive your year.</p>`),
    frame('The grind was real',`You played <span class="accent">${ms.length}</span> rounds.`,`<div class="cards">${stat(ts.length,'Tournaments with match history')}${stat(data.tournaments.length,'Event records')}${stat(new Set(ms.map(m=>m.date)).size,'Days with matches')}</div>`),
    frame('The scorecard',`<span class="accent">${pct(w,w+l+d)}</span><br>win rate.`,`<div class="cards">${stat(w,'Wins')}${stat(l,'Losses')}${stat(d,'Draws')}${stat(ms.length-w-l-d,'Other / unknown')}</div>`),
    frame('Consistency is a superpower',`<span class="accent">${best}</span> wins<br>in a row.`,`<p class="subtitle">Your longest recorded consecutive win streak, ordered by date, event, and round.</p>`),
    frame('Your calendar had one job',`<span class="accent">${names[bestMonth]}</span> was your busiest.`,`<p class="subtitle">${months[bestMonth]} rounds in ${names[bestMonth]}. Here’s how your year unfolded.</p><div class="bars" role="img" aria-label="Matches by month">${bars}</div>`),
    frame('Your home turf',`Same shops.<br><span class="accent">New stories.</span>`,`<p class="subtitle">Your most visited tournament venues.</p>${renderTopEntries(ordered(venues))||'<p>No venue data available.</p>'}`),
    frame('Familiar faces',`Your <span class="accent">recurring rivals.</span>`,`<p class="subtitle">Head-to-head standings for your most frequent opponents.</p><div class="rival-scroll">${rivalStandingsHtml||'<p>No opponent names recorded.</p>'}</div>${rivalExtremes}<p class="prize-note">Win/loss ratios exclude unknown results; draws count as matches but not wins or losses. Extremes require at least 3 decided matches.</p>`),
    frame('The metas you survived',`<span class="accent">${esc(mostPlayedMeta.name)}</span> was your grind.`,`<p class="subtitle">${mostPlayedMeta.rounds} rounds during your busiest set-release era.</p>${metaBars}<p style="font-size:.82rem;opacity:.8">Grouped by English booster release dates, including the Summer hologram extra booster. This reflects release periods, not confirmed competitive deck metas.</p>`),
    frame('The prize chase',`<span class="accent">${cupTotals.wins}</span> Cup wins.<br><span class="accent">${cupTotals.top8}</span> Top 8s.`,`<p class="subtitle">Bloom, Selection, and Entry Cups: your special-prizing event highlights.</p>${cupBreakdown}<p style="font-size:.82rem;opacity:.8">Top 8 includes first-place finishes. Counts reflect recorded rankings, not confirmed prize receipt.${cupTotals.unknown?' '+cupTotals.unknown+' event(s) have no recorded placement.':''}</p>`),
    ...(prizeItems.length ? [frame('The prize vault',`Your <span class="accent">Cup rewards.</span>`,`<p class="subtitle">Grouped promo packs, participation cards, and placement prizes from your Cup appearances.</p><div class="prize-scroll">${prizeGallery}</div><p class="prize-note">Estimated eligibility, not proof of receipt. Participation counted only when rounds were recorded; random prizes excluded. Unverified pack volumes are labeled as inferred by date. ${unmapped?'Some events lack verified prize mappings.':''}</p>`)] : []),
    ...(attendedFinal ? [frame('The big stage',`You made it to the <span class="accent">Final Challenge.</span>`,`<p class="subtitle">A milestone worth reliving. Only the broadcast for the Final Challenge you attended appears below.</p><div class="cards" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:12px">${videoCards}</div>`)] : []),
    frame('Your year. Your legend.',`<span class="accent">${esc(year)}</span> was<br>your era.`,`<div class="cards">${stat(ms.length,'Rounds')}${stat(w,'Wins')}${stat(pct(w,w+l+d),'Win rate')}${stat(best,'Best win streak')}</div><p class="subtitle">Here's to the next draw, the next tournament, and the next unforgettable match. ✦</p>`)
  ];
  summaryData={year, tournaments:ts.length, rounds:ms.length, wins:w, losses:l, draws:d, winRate:pct(w,w+l+d), cupWins:cupTotals.wins, top8:cupTotals.top8, meta:mostPlayedMeta.name, packs:prizeItems.filter(r=>r.type==='Promo pack').reduce((n,r)=>n+r.count,0)};
  if(document.getElementById('saveSummary'))document.getElementById('saveSummary').disabled=false;
  index=0;show();
}
document.getElementById('prev').addEventListener('click',()=>{index=Math.max(0,index-1);show()});
document.getElementById('next').addEventListener('click',()=>{index=(index+1)%slides.length;show()});
document.addEventListener('keydown',e=>{if(e.key==='ArrowRight')document.getElementById('next').click();if(e.key==='ArrowLeft')document.getElementById('prev').click()});
document.getElementById('load').addEventListener('click',()=>document.getElementById('file').click());
document.getElementById('file').addEventListener('change',async e=>{try{const f=e.target.files[0];if(f)build(JSON.parse(await f.text()));}catch(err){slide.textContent='Could not load JSON: '+err.message;}});
// The exporter remains open until the Wrapped tab requests its in-memory data.
browser.runtime.sendMessage({type:'WRAPPED_READY'}).then(r=>{if(r?.data)build(r.data);}).catch(()=>{});

// Render a standalone shareable image locally. No external images, fonts, or services.
document.getElementById('saveSummary')?.addEventListener('click',()=>{
  if(!summaryData)return;
  const s=summaryData, c=document.createElement('canvas');c.width=1200;c.height=1500;
  const x=c.getContext('2d');
  const gradient=x.createLinearGradient(0,0,1200,1500);gradient.addColorStop(0,'#22134e');gradient.addColorStop(.55,'#49308b');gradient.addColorStop(1,'#b64eae');x.fillStyle=gradient;x.fillRect(0,0,1200,1500);
  function box(a,b,w,h,color,r=32){x.fillStyle=color;x.beginPath();x.roundRect(a,b,w,h,r);x.fill();}
  function text(t,a,b,size=44,color='#fff',weight='bold'){x.font=`${weight} ${size}px system-ui, sans-serif`;x.fillStyle=color;x.fillText(String(t),a,b);}
  for(let i=0;i<35;i++){let a=(i*331)%1200,b=(i*197)%1500;x.fillStyle=i%2?'#ffffff22':'#f7df8544';x.beginPath();x.arc(a,b,3+i%5,0,Math.PI*2);x.fill();}
  text('✦ HOLOLIVE OCG ✦',85,125,36,'#d9fca2');text(`${s.year} WRAPPED`,80,245,104);text('Your year. Your legend.',85,315,42,'#f9c9fa');
  const tiles=[['TOURNAMENTS',s.tournaments],['ROUNDS PLAYED',s.rounds],['WINS',s.wins],['LOSSES',s.losses],['DRAWS',s.draws],['WIN RATE',s.winRate]];
  tiles.forEach(([label,value],i)=>{const a=80+(i%2)*535,b=390+Math.floor(i/2)*215;box(a,b,500,185,'#ffffff20');text(label,a+28,b+54,25,'#dcfcb6');text(value,a+28,b+136,65);});
  box(80,1075,1035,230,'#fbe6ff');text('✦ THE PRIZE CHASE',115,1138,30,'#713e88');text(`${s.cupWins} Cup wins   ·   ${s.top8} Top 8s`,115,1212,46,'#392255');text(`${s.packs} estimated promo packs`,115,1263,28,'#713e88');
  text(`Most played meta: ${s.meta}`,85,1367,32,'#fff');text('Developed by CraftWork  ✦',85,1452,30,'#dcfcb6');
  c.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`hocg-${s.year}-wrapped-summary.png`;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);},'image/png');
});
