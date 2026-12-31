// SPDX-FileCopyrightText: 2026 Shivam Dutt (@shivam-developer-star)
// SPDX-License-Identifier: MIT
'use strict';

async function capturePage(progress) {
  const key = location.hash.slice(1);
  const task = (await chrome.storage.session.get(key))[key];
  await chrome.storage.session.remove(key);
  if (!task?.ready) throw Error('Open a normal website and click SnapLipi again. Chrome settings and the Web Store are restricted.');
  const target = { tabId: task.target };
  const call = (method, params = {}) => chrome.debugger.sendCommand(target, method, params);
  await chrome.debugger.attach(target, '1.3');
  try {
    await new Promise(resolve => setTimeout(resolve, 400));
    const m = await call('Page.getLayoutMetrics');
    const { width, height } = m.cssContentSize;
    const w = Math.ceil(width), h = Math.ceil(height);
    const ratio = Math.max(1, m.layoutViewport.clientWidth / Math.max(1, m.cssLayoutViewport.clientWidth));
    const dx = Math.min(w, Math.floor(12000 / ratio));
    const dy = Math.floor(Math.min(14000 / ratio, 24000000 / (dx * ratio * ratio)));
    if (!dx || !dy || !h || w*h*ratio*ratio > 180000000) {
      throw Error('Page too large. Try zooming out or opening a shorter part of the page.');
    }
    const shot = clip => call('Page.captureScreenshot', {
      format:'png', fromSurface:true, captureBeyondViewport:true, clip
    });
    if (h > m.cssLayoutViewport.clientHeight) {
      await shot({ x:0, y:0, width:w, height:h, scale:Math.min(1, 512/Math.max(w,h)) });
    }
    const tiles = [], count = Math.ceil(w/dx) * Math.ceil(h/dy);
    for (let y=0; y<h; y+=dy) {
      for (let x=0; x<w; x+=dx) {
        progress('Capturing part ' + (tiles.length + 1) + ' of ' + count + '…');
        const {data} = await shot({ x, y, width:Math.min(w-x,dx), height:Math.min(h-y,dy), scale:1 });
        if (!data) throw Error('Chrome returned an empty screenshot.');
        tiles.push({ src:'data:image/png;base64,' + data, edits:[], redo:[] });
      }
    }
    return { task, tiles, w, h };
  } finally {
    try { await chrome.debugger.detach(target); } catch {}
  }
}
