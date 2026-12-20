let auth=null, wrappedData=null, busy=false, exportErrors=[];
let exportProgress={percent:0,text:"Waiting to start…",state:"idle"};
function report(percent,text,state="running"){exportProgress={percent:Math.max(0,Math.min(100,Math.round(percent))),text,state,errors:exportErrors.slice(-30)};browser.runtime.sendMessage({type:"EXPORT_PROGRESS",...exportProgress}).catch(()=>{});}
browser.webRequest.onBeforeSendHeaders.addListener(d=>{
 const source=d.originUrl||d.documentUrl||d.initiator||'';
 if(!source.startsWith('https://www.en.bushi-navi.com')&&!source.startsWith('https://en.bushi-navi.com'))return;
 const h=d.requestHeaders?.find(x=>['x-authentication','authorization'].includes(x.name.toLowerCase()));
 if(h?.value){auth={name:h.name,value:h.value};}
},{urls:['https://api-user.en.bushi-navi.com/*']},['requestHeaders']);
const api='https://api-user.en.bushi-navi.com';
async function get(path,timeoutMs=15000){const h={'X-Accept-Version':'v1'};if(auth)h[auth.name]=auth.value;const ctrl=new AbortController();const timer=setTimeout(()=>ctrl.abort(),timeoutMs);try{const r=await fetch(api+path,{headers:h,signal:ctrl.signal});const raw=await r.text();let j;try{j=JSON.parse(raw)}catch(e){throw Error('Invalid JSON (HTTP '+r.status+'): '+raw.slice(0,500))}if(!r.ok)throw Error('HTTP '+r.status+': '+JSON.stringify(j).slice(0,500));return j.data??j.result??((j.success&&typeof j.success==='object')?j.success:j);}catch(e){if(e.name==='AbortError')throw Error('Request timed out after '+timeoutMs/1000+'s');throw e;}finally{clearTimeout(timer)}}
function safeError(e){return String(e?.message||e).replace(/(Bearer\s+)[^\s"']+/gi,'$1[REDACTED]').slice(0,700)}

function download(name,content,type){const url=URL.createObjectURL(new Blob([content],{type}));browser.downloads.download({url,filename:name,saveAs:false}).finally(()=>setTimeout(()=>URL.revokeObjectURL(url),60000));}
function csv(rows){const keys=[...new Set(rows.flatMap(x=>Object.keys(x)))];return [keys.join(','),...rows.map(r=>keys.map(k=>'"'+String(r[k]??'').replaceAll('"','""')+'"').join(','))].join('\r\n');}
// Match event titles, not just game metadata. Some Bushi Navi events have no game label.
const specialTitles=[
 'Unsanctioned_Game3 Trios Event',
 'Bloom Cup DX 25-26 Challenge (Jan.-Mar.)',
 'Unsanctioned_April 2026 Shop Tournament - Apr 4',
 'Unsanctioned_EN Sunday Locals'
];
function normalizedTitle(value){return String(value||'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();}
function isHololiveEN(e){
 const titles=[e.series_title,e.event_series_title,e.name,e.title,e.event?.series_title,e.event?.title,e.game?.name,e.game_name,e.game_title].filter(Boolean);
 return titles.some(v=>{const t=normalizedTitle(v);return /hololive|\bhocg(?:e|en)?\b|bloom\s+cup/.test(t)||specialTitles.some(x=>normalizedTitle(x)===t)||/^unsanctioned_(?:cmb hololive local april 18|anime north hololive tournament may-23-2026 3:00 pm \(est\))$/.test(t);});
}
async function exportHistory(year){if(busy)return;const allTime=year==='all';busy=true;exportErrors=[];report(0,"Finding tournaments…");try{
 report(1,auth?"Bushi Navi authentication header captured (value hidden).":"No Bushi Navi authentication header captured. Open My Events and refresh it before exporting.");
 let playerName='';
 try{
  const profile=await get('/api/user/profile');
  const candidates=[profile,profile.profile,profile.user,profile.user_profile,profile.player].filter(x=>x&&typeof x==='object');
  playerName=candidates.map(x=>x.player_name??x.playerName??x.display_name??x.displayName??x.name??x.nickname).find(x=>typeof x==='string'&&x.trim())?.trim()||'';
  report(2,playerName?'Player profile loaded: '+playerName:'Profile loaded, but player name was not found.');
 }catch(err){const issue={event_id:'profile',index:0,error:'Profile lookup: '+safeError(err)};exportErrors.push(issue);report(2,'Could not retrieve player profile; tournament export will continue.');}
 const events=[];let total=Infinity,offset=0;
 while(offset<total){const r=await get('/api/user/my/event?past_event_display_flg=1&limit=20&offset='+offset);const series=Array.isArray(r)?r:(r.event_series||r.events||r.list||r.data||r.event_list||r.items||[]);if(!Array.isArray(series))throw Error('Unexpected event list response; keys: '+Object.keys(r||{}).join(', '));total=Number(r.total??r.total_count??r.count??(offset+series.length));for(const group of series){const children=group.events==null?[group]:(Array.isArray(group.events)?group.events:[group.events]);for(const e of children){if(e?.id)events.push({...e,series_title:e.event_series_title||group.title||e.series_title,organizer_name:e.organizer_name||group.organizer?.name||group.organizer_name});}}report(Math.min(4,1+offset/100),`Retrieved ${events.length} event records · auth header ${auth?"captured":"not captured"}`);offset+=series.length;if(!series.length||offset>5000)break;}
 if(!events.length)throw Error(`API returned zero event records (authentication header ${auth?"captured":"not captured"}). Open Bushi Navi My Events and refresh it, then retry.`);
 const tournaments=[],matches=[],errors=[];
 const eligible=events;let processed=0,outsideStreak=0,seenExpected=0,stoppedEarly=false,skippedGames=0;report(5,`Found ${eligible.length} event records; checking dates and match histories…`);
 for(const [i,e] of eligible.entries()){
  const listDate=String(e.start_local_date||e.start_date||e.date||e.event?.start_local_date||e.event?.start_date||'').slice(0,10);
  const id=e.id??e.event_id;
  if(!isHololiveEN(e)){skippedGames++;processed++;report(5+90*processed/Math.max(eligible.length,1),`Checked ${processed} of ${eligible.length} · skipped unrelated event`);continue;}
  if(!allTime&&/^\d{4}-\d{2}-\d{2}$/.test(listDate)){
   if(!listDate.startsWith(String(year))){outsideStreak++;processed++;report(5+90*processed/Math.max(eligible.length,1),`Checked ${processed} of ${eligible.length} · ${outsideStreak}/10 outside ${year}`);if(seenExpected>=3&&outsideStreak>=10){stoppedEarly=true;break;}continue;}
   outsideStreak=0;seenExpected++;
  }
  if(!id){processed++;report(5+90*processed/Math.max(eligible.length,1),`Checked ${processed} of ${eligible.length} events · skipped record with no ID`);continue;}
  try{const h=await get('/api/user/event/'+id+'/history');const rounds=Array.isArray(h.rounds)?h.rounds:[];const ev=h.event||{};const user=h.user||{};const date=String(ev.start_local_date||ev.start_date||ev.date||listDate).slice(0,10);if(!allTime&&!date.startsWith(String(year))){outsideStreak++;processed++;report(5+90*processed/Math.max(eligible.length,1),`Checked ${processed} of ${eligible.length} events · skipped event ${id} (${date||'date unknown'}) outside ${year}`);if(seenExpected>=3&&outsideStreak>=10){stoppedEarly=true;break;}continue;}
   outsideStreak=0;seenExpected++;const t={event_id:id,date,tournament_name:ev.series_title||e.series_title||e.name||'',organizer:ev.organizer_name||e.organizer_name||'',rank:user.rank??null,match_point:user.match_point??null,history_status:rounds.length?'completed':'empty'};tournaments.push(t);
   for(const round of rounds){const opponents=Array.isArray(round.opponent_users)?round.opponent_users:[round.opponent_users].filter(Boolean);matches.push({event_id:id,date,tournament_name:t.tournament_name,round:round.round_no,opponent_name:opponents.map(o=>o.player_name).join(' & '),wins:round.win_count||0,losses:round.lose_count||0,draws:round.draw_count||0,result:round.win_count>0?'win':round.lose_count>0?'loss':round.draw_count>0?'draw':'unknown'});}
  }catch(err){const issue={event_id:id,index:i+1,date:listDate,error:safeError(err)};errors.push(issue);exportErrors.push(issue);report(5+90*(i+1)/Math.max(eligible.length,1),`Event ${i+1}/${eligible.length} failed (ID ${id}): ${issue.error}`);}
  processed++;report(5+90*processed/Math.max(eligible.length,1),`Checked ${processed} of ${eligible.length} events · ${tournaments.length} in ${year} · ${errors.length} errors`);
 }
 if(!tournaments.length)throw Error(`No ${allTime?'all-time':year} tournaments could be identified from ${events.length} event records. Check your Bushi Navi login and event dates.`);
 const data={player_name:playerName,stoppedEarly,skippedGames,year:allTime?'all':year,tournaments,matches,errors};wrappedData=data;
 report(100,(stoppedEarly?"Stopped after 10 consecutive out-of-year events. ":"")+(allTime?"All-time export complete! Download your data below.":"Export complete! Opening your Wrapped…"),"done");if(!allTime)await browser.tabs.create({url:browser.runtime.getURL("wrapped.html")});
 }catch(err){report(exportProgress.percent,"Export error: "+err.message,"error");}finally{busy=false;}}
browser.runtime.onMessage.addListener(m=>{if(m.type==='OPEN_WRAPPED')return browser.tabs.create({url:browser.runtime.getURL('wrapped.html')});if(m.type==='EXPORT'){if(busy)return Promise.resolve({started:false,reason:'An export is already running'});void exportHistory(m.year);return Promise.resolve({started:true});}if(m.type==='GET_EXPORT_PROGRESS')return Promise.resolve(exportProgress);if(m.type==='AUTH_STATUS')return Promise.resolve({captured:!!auth,header:auth?.name||null});if(m.type==='DOWNLOAD_ERROR_LOG'){download('bushi-export-errors.json',JSON.stringify(exportErrors,null,2),'application/json');return Promise.resolve({ok:true,count:exportErrors.length});}if(m.type==='DOWNLOAD_EXPORT'){if(!wrappedData)return Promise.resolve({ok:false,error:'No completed export available'});const year=wrappedData.year==='all'?'all-time':wrappedData.year;download('bushi-'+year+'-history.json',JSON.stringify(wrappedData,null,2),'application/json');download('bushi-'+year+'-tournaments.csv',csv(wrappedData.tournaments),'text/csv');download('bushi-'+year+'-matches.csv',csv(wrappedData.matches),'text/csv');return Promise.resolve({ok:true});}if(m.type==='WRAPPED_READY')return Promise.resolve({data:wrappedData});});
