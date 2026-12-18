let auth=null, wrappedData=null, busy=false;
let exportProgress={percent:0,text:"Waiting to start…",state:"idle"};
function report(percent,text,state="running"){exportProgress={percent:Math.max(0,Math.min(100,Math.round(percent))),text,state};browser.runtime.sendMessage({type:"EXPORT_PROGRESS",...exportProgress}).catch(()=>{});}
browser.webRequest.onBeforeSendHeaders.addListener(d=>{const h=d.requestHeaders?.find(h=>h.name.toLowerCase()==='x-authentication');if(h?.value&&d.originUrl?.startsWith('https://www.en.bushi-navi.com'))auth=h.value;},{urls:['https://api-user.en.bushi-navi.com/*']},['requestHeaders']);
const api='https://api-user.en.bushi-navi.com';
async function get(path){const h={'X-Accept-Version':'v1'};if(auth)h['X-Authentication']=auth;const r=await fetch(api+path,{headers:h});if(!r.ok)throw Error('API '+r.status+' for '+path);const j=await r.json();return j.success??j;}
function download(name,content,type){const url=URL.createObjectURL(new Blob([content],{type}));browser.downloads.download({url,filename:name,saveAs:false}).finally(()=>setTimeout(()=>URL.revokeObjectURL(url),60000));}
function csv(rows){const keys=[...new Set(rows.flatMap(x=>Object.keys(x)))];return [keys.join(','),...rows.map(r=>keys.map(k=>'"'+String(r[k]??'').replaceAll('"','""')+'"').join(','))].join('\r\n');}
async function exportHistory(year){if(busy)return;busy=true;report(0,"Finding tournaments…");try{
 const events=[];let total=Infinity,offset=0;
 while(offset<total){const r=await get('/api/user/my/event?past_event_display_flg=1&limit=20&offset='+offset);const list=Array.isArray(r)?r:(r.events||r.list||r.data||r.event_list||r.items||[]);if(!Array.isArray(list))throw Error('Unknown event listing format');total=Number(r.total??r.total_count??r.count??(offset+list.length));events.push(...list);offset+=list.length;if(!list.length||offset>5000)break;}
 const tournaments=[],matches=[],errors=[];
 const eligible=events.filter(e=>String(e.start_local_date||e.start_date||e.date||"").slice(0,10).startsWith(String(year)));let processed=0;report(5,`Found ${eligible.length} tournaments for ${year}`);
 for(const [i,e] of eligible.entries()){
  const date=String(e.start_local_date||e.start_date||e.date||'').slice(0,10);if(!date.startsWith(String(year)))continue;
  const id=e.id??e.event_id;if(!id)continue;
  try{const h=await get('/api/user/event/'+id+'/history');const rounds=Array.isArray(h.rounds)?h.rounds:[];const ev=h.event||{};const user=h.user||{};
   const t={event_id:id,date,tournament_name:ev.series_title||e.series_title||e.name||'',organizer:ev.organizer_name||e.organizer_name||'',rank:user.rank??null,match_point:user.match_point??null,history_status:rounds.length?'completed':'empty'};tournaments.push(t);
   for(const round of rounds){const opponents=Array.isArray(round.opponent_users)?round.opponent_users:[round.opponent_users].filter(Boolean);matches.push({event_id:id,date,tournament_name:t.tournament_name,round:round.round_no,opponent_name:opponents.map(o=>o.player_name).join(' & '),wins:round.win_count||0,losses:round.lose_count||0,draws:round.draw_count||0,result:round.win_count>0?'win':round.lose_count>0?'loss':round.draw_count>0?'draw':'unknown'});}
  }catch(err){errors.push({event_id:id,error:String(err)});}
  processed++;report(5+90*processed/Math.max(eligible.length,1),`Processed ${processed} of ${eligible.length} tournaments`);
 }
 const data={year,tournaments,matches,errors};wrappedData=data;
 download('bushi-'+year+'-history.json',JSON.stringify(data,null,2),'application/json');download('bushi-'+year+'-tournaments.csv',csv(tournaments),'text/csv');download('bushi-'+year+'-matches.csv',csv(matches),'text/csv');
 report(100,"Export complete! Opening your Wrapped…","done");await browser.tabs.create({url:browser.runtime.getURL("wrapped.html")});
 }catch(err){report(exportProgress.percent,"Export error: "+err.message,"error");}finally{busy=false;}}
browser.runtime.onMessage.addListener(m=>{if(m.type==='OPEN_WRAPPED')return browser.tabs.create({url:browser.runtime.getURL('wrapped.html')});if(m.type==='EXPORT')return exportHistory(m.year);if(m.type==='GET_EXPORT_PROGRESS')return Promise.resolve(exportProgress);if(m.type==='WRAPPED_READY')return Promise.resolve({data:wrappedData});});
