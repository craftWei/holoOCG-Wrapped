const status = document.getElementById('status');
browser.runtime.sendMessage({type:'AUTH_STATUS'}).then(r => status.textContent = r.ready ? 'Bushi Navi API session detected.' : 'No API session detected yet. Visit My Events and reopen this popup.');
document.getElementById('open').addEventListener('click', async () => { await browser.runtime.sendMessage({type:'OPEN_EXPORT'}); window.close(); });

document.getElementById('wrapped').addEventListener('click', async () => { await browser.runtime.sendMessage({type:'OPEN_WRAPPED'}); window.close(); });
