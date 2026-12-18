// Authentication is kept only in memory, never written to storage or exports.
let capturedAuth = null;
browser.webRequest.onBeforeSendHeaders.addListener(details => {
  if (details.tabId < 0 || !details.originUrl?.startsWith('https://www.en.bushi-navi.com/')) return;
  const header = details.requestHeaders?.find(h => h.name.toLowerCase() === 'x-authentication');
  if (header?.value) capturedAuth = header.value;
}, {urls: ['https://api-user.en.bushi-navi.com/*']}, ['requestHeaders']);

browser.runtime.onMessage.addListener(message => {
  if (message?.type === 'AUTH_STATUS') return Promise.resolve({ready: !!capturedAuth});
  if (message?.type === 'GET_AUTH') return Promise.resolve({auth: capturedAuth});
  if (message?.type === 'OPEN_WRAPPED') return browser.tabs.create({url: browser.runtime.getURL('wrapped.html')}).then(() => ({ok:true}));
  if (message?.type === 'OPEN_EXPORT') return browser.tabs.create({url: browser.runtime.getURL('export.html')}).then(() => ({ok:true}));
});
