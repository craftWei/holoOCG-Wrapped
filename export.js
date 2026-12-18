'use strict';
const API = 'https://api-user.en.bushi-navi.com';
const status = document.getElementById('status');
const log = document.getElementById('log');
const progress = document.getElementById('progress');
const start = document.getElementById('start');
let wrappedPayload = null;
browser.runtime.onMessage.addListener(message => {
  if (message?.type === 'WRAPPED_READY' && wrappedPayload) return Promise.resolve({data:wrappedPayload});
});
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
function note(s) { status.textContent = s; log.textContent += s + '\n'; log.scrollTop = log.scrollHeight; }
async function apiGet(path, auth) {
  for (let attempt=0; attempt<3; attempt++) {
    const response = await fetch(API + path, {
      method:'GET', credentials:'include',
      headers:{'Accept':'application/json','X-Accept-Version':'v1','X-Authentication':auth}
    });
    if ((response.status === 429 || response.status >= 500) && attempt < 2) { await sleep(1200 * (attempt+1)); continue; }
    if (!response.ok) throw new Error(`HTTP ${response.status} for ${path}`);
    const body = await response.json();
    if (!body?.success || body.success.code !== 200) throw new Error(`Unexpected API response for ${path}`);
    return body.success;
  }
}
function list(x) { return Array.isArray(x) ? x : (x && typeof x === 'object' ? [x] : []); }
function csv(rows, columns) {
  const cell = value => {
    let s = value == null ? '' : String(value);
    // Prevent spreadsheet formula injection when opened in Excel.
    if (/^[\s]*[=+@\-\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"','""') + '"';
  };
  return '\uFEFF' + [columns.map(cell).join(','), ...rows.map(r => columns.map(k => cell(r[k])).join(','))].join('\r\n');
}
async function download(filename, contents, mime) {
  const url = URL.createObjectURL(new Blob([contents], {type:mime}));
  try { await browser.downloads.download({url, filename, saveAs:false, conflictAction:'uniquify'}); }
  finally { setTimeout(() => URL.revokeObjectURL(url), 60000); }
}
function normalizeEvent(series, event) {
  return {event_id:event.id, series_id:series.id, date:event.start_local_date || '',
    tournament_name:event.event_series_title || series.title || '', game_title_id:series.game_title_id,
    format:event.game_format_name || '', organizer:event.organizer_name || series.organizer?.name || '',
    city:event.city_address || series.city_address || '', rank:null, match_point:null,
    wins:0, losses:0, draws:0, history_status:'pending'};
}
async function run() {
  const year = Number(document.getElementById('year').value);
  if (!Number.isInteger(year) || year < 2020 || year > 2100) { note('Enter a valid year (2020–2100).'); return; }
  start.disabled = true; log.textContent = ''; progress.value = 0;
  try {
    const {auth} = await browser.runtime.sendMessage({type:'GET_AUTH'});
    if (!auth) throw new Error('No session captured. Open Bushi Navi, log in, visit My Events, then retry.');
    const events = new Map(); const pageSize = 20;
    let offset = 0, total = Infinity;
    while (offset < total) {
      const result = await apiGet(`/api/user/my/event?past_event_display_flg=1&limit=${pageSize}&offset=${offset}`, auth);
      if (!Array.isArray(result.event_series)) throw new Error('Unexpected event list format');
      const seriesList = result.event_series;
      if (Number.isFinite(Number(result.total))) total = Number(result.total);
      for (const series of seriesList) for (const event of list(series.events)) {
        if (String(event.start_local_date || '').startsWith(`${year}-`) && event.id != null)
          events.set(String(event.id), normalizeEvent(series,event));
      }
      offset += seriesList.length;
      note(`Scanned ${offset} of ${Number.isFinite(total) ? total : '?'} historical event entries; ${events.size} in ${year}.`);
      if (!seriesList.length || seriesList.length < pageSize) break;
      if (offset > 20000) throw new Error('Pagination safety limit reached');
      await sleep(250);
    }
    if (offset < total) note(`WARNING: API returned fewer entries than total (${offset}/${total}). Export may be incomplete.`);
    const tournaments = [...events.values()].sort((a,b) => a.date.localeCompare(b.date));
    const matches = [], rawHistories = {}, failures = [];
    progress.max = Math.max(1,tournaments.length);
    for (let i=0; i<tournaments.length; i++) {
      const t = tournaments[i];
      try {
        const h = await apiGet(`/api/user/event/${encodeURIComponent(t.event_id)}/history`,auth);
        rawHistories[t.event_id] = h;
        t.rank = h.user?.rank ?? null;
        t.match_point = h.user?.match_point ?? null;
        const rounds = list(h.rounds);
        t.history_status = rounds.length ? 'completed' : 'empty';
        for (const round of rounds) {
          const w = Number(round.win_count || 0), l = Number(round.lose_count || 0), d = Number(round.draw_count || 0);
          const result = w > l ? 'win' : l > w ? 'loss' : d > 0 ? 'draw' : 'unknown';
          t.wins += w; t.losses += l; t.draws += d;
          matches.push({event_id:t.event_id, date:t.date, tournament_name:t.tournament_name,
            round:round.round_no ?? '', table:round.table_no ?? '',
            opponent_name:list(round.opponent_users).map(o=>o.player_name || '').join(' / '),
            opponent_participation_number:round.participation_number ?? '',
            wins:w, losses:l, draws:d, result});
        }
      } catch(e) { t.history_status='failed'; failures.push({event_id:t.event_id,error:String(e.message || e)}); }
      progress.value = i+1;
      note(`Processed ${i+1}/${tournaments.length}: ${t.tournament_name} (${t.history_status})`);
      await sleep(350);
    }
    const prefix = `bushi-${year}`;
    await download(`${prefix}-tournaments.csv`,csv(tournaments,['event_id','series_id','date','tournament_name','game_title_id','format','organizer','city','rank','match_point','wins','losses','draws','history_status']),'text/csv;charset=utf-8');
    await download(`${prefix}-matches.csv`,csv(matches,['event_id','date','tournament_name','round','table','opponent_name','opponent_participation_number','wins','losses','draws','result']),'text/csv;charset=utf-8');
    await download(`${prefix}-history.json`,JSON.stringify({year, exported_at:new Date().toISOString(), tournaments, matches, histories:rawHistories, failures},null,2),'application/json');
    wrappedPayload = {year, tournaments, matches, failures};
    await browser.tabs.create({url:browser.runtime.getURL('wrapped.html')});
    note(`Done: ${tournaments.length} tournaments, ${matches.length} rounds, ${failures.length} failures. Wrapped launched!`);
  } catch(e) { note(`ERROR: ${e.message || e}`); }
  finally { start.disabled=false; }
}
start.addEventListener('click',run);
