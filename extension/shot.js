// SPDX-FileCopyrightText: 2026 Shivam Dutt (@shivam-developer-star)
// SPDX-License-Identifier: MIT
'use strict';
const $ = id => document.getElementById(id);
const icons = {
  lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 15v2',
  hand:'M7 12V6a1.5 1.5 0 0 1 3 0v4-6a1.5 1.5 0 0 1 3 0v6-5a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v7a6 6 0 0 1-6 6h-1q-4 0-6-4l-3-5q0-3 3-1l1 1',
  crop:'M6 2v16h16 M2 6h16v16', mask:'M3 4h18v16H3z M6 9h12v6H6z M6 12h12',
  arrow:'M4 20 19 5 M6 5h13v13', box:'M4 4h16v16H4z',
  text:'M4 7V4h16v3 M12 4v16 M8 20h8', undo:'M10 5 4 11l6 6 M4 11h10q6 0 6 8',
  redo:'M14 5l6 6-6 6 M20 11H10q-6 0-6 8', save:'M12 3v12 M6 10l6 6 6-6 M4 16v5h16v-5',
  copy:'M9 9h12v12H9z M5 15H3V3h12v2', code:'M7 7l-5 5 5 5 M17 7l5 5-5 5 M14 4l-4 16',
  compare:'M4 5h6v14H4z M14 5h6v14h-6z'
};
for (const el of document.querySelectorAll('[data-icon]')) {
  el.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[el.dataset.icon]+'"/></svg>';
}
const hints = {
  pan:'Drag to move or scroll to inspect the page.',
  crop:'Drag to keep a region. Use Undo to restore it.',
  mask:'Drag over private details to cover them in all exports.',
  arrow:'Drag from the tail toward the point of interest.',
  box:'Drag to outline an area.', label:'Click on the image to place a text label.'
};
let source, capture, part, region, tool, drag, labelPoint, diff, timer, busy=false;
const canvas=$('photo'), ctx=canvas.getContext('2d', {willReadFrequently:true}), desk=$('desk');
function notify(message) {
  clearTimeout(timer);
  $('toast').textContent=message;
  $('toast').hidden=false;
  timer=setTimeout(() => $('toast').hidden=true,4000);
}
function choose(next) {
  tool=next;
  $('hint').textContent=hints[tool];
  canvas.classList.toggle('pan',tool==='pan');
  for (const el of document.querySelectorAll('[data-tool]')) el.setAttribute('aria-pressed',el.dataset.tool===tool);
}
function zoom() {
  const margin=2*parseInt(getComputedStyle(desk).paddingLeft);
  const fit=(desk.clientWidth-margin)/canvas.width;
  const mode=$('zoom').value;
  const ratio=mode==='fit' ? fit : mode==='page' ? Math.min(fit,(desk.clientHeight-margin)/canvas.height) : Number(mode);
  canvas.style.width=Math.max(1,Math.floor(canvas.width*ratio))+'px';
}
function rectangle(a,b) {
  return {x:Math.min(a.x,b.x), y:Math.min(a.y,b.y), w:Math.abs(a.x-b.x), h:Math.abs(a.y-b.y)};
}
function paint(op) {
  const {type,a,b,color,size}=op;
  const {x,y,w,h}=rectangle(a,b);
  ctx.save();
  ctx.strokeStyle=ctx.fillStyle=color;
  ctx.lineWidth=size;
  ctx.lineJoin=ctx.lineCap='round';
  if (type==='mask') {
    ctx.fillStyle='#101522';
    ctx.fillRect(x,y,w,h);
  } else if (type==='box') {
    ctx.strokeRect(x,y,w,h);
  } else if (type==='arrow') {
    const angle=Math.atan2(b.y-a.y,b.x-a.x);
    const head=Math.min(size*5, Math.hypot(w,h)*0.55);
    ctx.beginPath();
    ctx.moveTo(a.x,a.y);
    ctx.lineTo(b.x,b.y);
    for (const sign of [-1,1]) {
      ctx.moveTo(b.x,b.y);
      ctx.lineTo(b.x-head*Math.cos(angle+sign*0.48),b.y-head*Math.sin(angle+sign*0.48));
    }
    ctx.stroke();
  } else if (type==='label') {
    ctx.font='bold '+(size*5)+'px system-ui';
    ctx.textBaseline='top';
    ctx.strokeStyle='white';
    ctx.lineWidth=size;
    ctx.strokeText(op.text,x,y);
    ctx.fillText(op.text,x,y);
  } else if (type==='crop') {
    ctx.fillStyle='rgba(12,23,44,.54)';
    ctx.beginPath();
    ctx.rect(region.x,region.y,region.w,region.h);
    ctx.rect(x,y,w,h);
    ctx.fill('evenodd');
    ctx.strokeStyle='#5141d7';
    ctx.strokeRect(x,y,w,h);
  }
  ctx.restore();
}
function draw(preview=null, withDiff=true) {
  ctx.drawImage(source,region.x,region.y,region.w,region.h,0,0,region.w,region.h);
  ctx.save();
  ctx.translate(-region.x,-region.y);
  for (const op of part.edits) if (op.type!=='crop') paint(op);
  ctx.restore();
  if (diff && withDiff && $('overlay').checked) ctx.drawImage(diff,0,0);
  if (preview) {
    ctx.save();
    ctx.translate(-region.x,-region.y);
    paint(preview);
    ctx.restore();
  }
}
function clearDiff() {
  if (diff) diff.width=0;
  diff=null;
  $('comparison').hidden=true;
  $('compare').hidden=false;
}
function refresh() {
  clearDiff();
  const crop=part.edits.findLast(op => op.type==='crop');
  region=crop ? rectangle(crop.a,crop.b) : {x:0,y:0,w:source.naturalWidth,h:source.naturalHeight};
  if (canvas.width!==region.w || canvas.height!==region.h) {
    canvas.width=region.w; canvas.height=region.h;
    desk.scrollTo(0,0);
  }
  draw();
  zoom();
  $('size').textContent=region.w+' × '+region.h+' px';
  $('edits').textContent=part.edits.length ? 'All edits included in the export.' : 'Your original stays in this tab.';
  $('undo').disabled=!part.edits.length;
  $('redo').disabled=!part.redo.length;
}
function commit(op) {
  part.edits.push(op);
  part.redo=[];
  refresh();
}
function historyStep(from,to) {
  if (from.length && !drag) { to.push(from.pop()); refresh(); }
}
function position(e) {
  const rect=canvas.getBoundingClientRect();
  const px=(v,n) => Math.max(0,Math.min(n,Math.round(v*n)));
  return {x:region.x+px((e.clientX-rect.left)/rect.width,region.w),
          y:region.y+px((e.clientY-rect.top)/rect.height,region.h)};
}
canvas.onpointerdown=e=>{
  if (busy || drag || e.button!==0) return;
  const a=position(e);
  const size=Math.max(2,Math.round(4*canvas.width/canvas.getBoundingClientRect().width));
  const op={type:tool,a,b:a,size,color:$('color').value};
  if (tool==='label') {
    labelPoint=op;
    $('labeltext').value='';
    $('textdialog').returnValue='cancel';
    $('textdialog').showModal();
    $('labeltext').focus();
    return;
  }
  drag={op,id:e.pointerId,x:e.clientX,y:e.clientY,left:desk.scrollLeft,top:desk.scrollTop};
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove=e=>{
  if (drag?.id!==e.pointerId) return;
  if (drag.op.type==='pan') desk.scrollTo(drag.left+drag.x-e.clientX,drag.top+drag.y-e.clientY);
  else draw({...drag.op,b:position(e)});
};
canvas.onpointerup=e=>{
  if (drag?.id!==e.pointerId) return;
  const op=drag.op;
  drag=null;
  if (op.type==='pan') return;
  op.b=position(e);
  const {w,h}=rectangle(op.a,op.b);
  if (op.type==='arrow' ? w+h>=3 : w>1 && h>1) commit(op);
  else draw();
};
function cancelDrag() { if (drag) { drag=null; draw(); } }
canvas.onlostpointercapture=canvas.onpointercancel=cancelDrag;
$('textdialog').onclose=()=>{
  const text=$('labeltext').value.trim();
  if ($('textdialog').returnValue==='add' && text) commit({...labelPoint,text});
};
$('labeltext').onkeydown=e=>{
  if (e.key==='Enter') { e.preventDefault(); $('insert').click(); }
};
for (const item of document.querySelectorAll('[data-tool]')) item.onclick=()=>choose(item.dataset.tool);
$('undo').onclick=()=>historyStep(part.edits,part.redo);
$('redo').onclick=()=>historyStep(part.redo,part.edits);
$('zoom').onchange=zoom;
new ResizeObserver(()=>{ if (source) zoom(); }).observe(desk);
document.addEventListener('keydown',e=>{
  if (!source || busy || $('textdialog').open || /INPUT|SELECT/.test(e.target.tagName)) return;
  const key=e.key.toLowerCase();
  if (key==='escape') { cancelDrag(); choose('pan'); return; }
  if (drag || e.altKey) return;
  if (e.metaKey || e.ctrlKey) {
    if (key==='z' || key==='y') {
      e.preventDefault();
      $(e.shiftKey || key==='y' ? 'redo':'undo').click();
    }
    return;
  }
  const name=({v:'pan',c:'crop',r:'mask',b:'box',a:'arrow',t:'label'})[key];
  if (name) choose(name);
});

// Compare against the rendered pixels in small strips. Never show the old image.
async function compare(file) {
  if (file.size>48*1024*1024 || !['image/png','image/jpeg','image/webp'].includes(file.type))
    throw Error('Choose a PNG, JPG or WebP file under 48 MB.');
  const old=new Image(), url=URL.createObjectURL(file);
  try { old.src=url; await old.decode(); } finally { URL.revokeObjectURL(url); }
  const {width:w,height:h}=canvas;
  if (old.naturalWidth!==w || old.naturalHeight!==h)
    throw Error('Choose an image matching '+w+' × '+h+' pixels. Check your zoom or undo the crop.');
  const overlay=document.createElement('canvas');
  overlay.width=w; overlay.height=h;
  const output=overlay.getContext('2d',{willReadFrequently:true});
  output.drawImage(old,0,0);
  let changed=0;
  for (let y=0;y<h;y+=256) {
    const rows=Math.min(256,h-y);
    const block=output.getImageData(0,y,w,rows);
    const a=block.data, b=ctx.getImageData(0,y,w,rows).data;
    for (let i=0;i<a.length;i+=4) {
      const different=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))>24;
      if (different) changed++;
      a[i]=252; a[i+1]=29; a[i+2]=114; a[i+3]=different ? 160 : 0;
    }
    output.putImageData(block,0,y);
  }
  diff=overlay;
  $('difference').textContent=changed ? changed.toLocaleString()+' changed pixels · '+(100*changed/(w*h)).toFixed(2)+'%' : 'No significant pixel changes';
  $('comparison').hidden=false;
  $('compare').hidden=true;
  $('overlay').checked=true;
  draw();
}
async function action(fn) {
  if (busy || drag) return;
  busy=true;
  $('studio').inert=true;
  try { await fn(); }
  catch (error) { notify(error.message); }
  finally {
    $('studio').inert=false;
    busy=false;
    if (source && diff) draw();
  }
}
$('compare').onclick=()=>$('reference').click();
$('reference').onchange=e=>{
  const file=e.target.files[0];
  e.target.value='';
  if (file) action(()=>compare(file));
};
$('clear').onclick=()=>{clearDiff();draw();};
$('overlay').onchange=()=>draw();
$('details').onchange=()=>$('meta').hidden=!$('details').checked;

function details() {
  const include=$('details').checked;
  return {title:include ? capture.task.title : '',url:include ? capture.task.url : '',
    width:canvas.width,height:canvas.height,browser:navigator.userAgent};
}
function filename() {
  return 'SnapLipi-'+capture.timestamp+(capture.tiles.length>1 ? '-part-'+(Number($('part').value)+1) : '');
}
$('save').onclick=()=>action(async()=>{
  draw(null,false);
  const format=$('format').value.toLowerCase();
  const blob=format==='pdf' ? await pdfBlob(canvas) : await encodeImage(canvas,format==='png'?'image/png':'image/jpeg');
  download(blob,filename()+'.'+format);
});
$('copy').onclick=()=>action(async()=>{
  if (!navigator.clipboard?.write) throw Error('Clipboard unavailable. Download a PNG instead.');
  draw(null,false);
  await navigator.clipboard.write([new ClipboardItem({'image/png':encodeImage(canvas)})]);
  notify('Image copied');
});
$('markdown').onclick=()=>action(async()=>{
  await navigator.clipboard.writeText(issueText(details()));
  notify('Issue template copied. Fill in the steps and attach your image.');
});
$('bug').onclick=()=>action(()=>{
  draw(null,false);
  const json=JSON.stringify({...details(),image:canvas.toDataURL('image/png')});
  if (json.length>80000000) throw Error('Attachment is too large for Daydesk. Crop a smaller area.');
  download(new Blob([json],{type:'application/json'}),filename()+'.daydesk.json');
});
async function openPart(index) {
  const selected=capture.tiles[index];
  const img=new Image();
  img.src=selected.src;
  await img.decode();
  if (img.naturalWidth*img.naturalHeight>40000000 || Math.max(img.naturalWidth,img.naturalHeight)>32000)
    throw Error('Capture too large for this editor. Reduce page zoom and retry.');
  source=img;
  part=selected;
  refresh();
  desk.scrollTo(0,0);
  choose('pan');
}
$('part').onchange=()=>action(async()=>{
  try { await openPart(Number($('part').value)); }
  catch(error) { $('part').value=String(capture.tiles.indexOf(part)); throw error; }
});
async function run() {
  try {
    capture=await capturePage(text=>$('progress').textContent=text);
    capture.timestamp=new Date().toISOString().slice(0,19).replace(/[T:]/g,'-');
    const {task,w,h,tiles}=capture;
    $('title').textContent=task.title||'Full page screenshot';
    $('info').textContent='Full page · '+w+' × '+h+' CSS px'+(tiles.length>1?' · '+tiles.length+' parts':'');
    $('meta').textContent=[task.title,task.url].filter(Boolean).join(' · ');
    $('pages').hidden=tiles.length===1;
    tiles.forEach((_,i)=>$('part').add(new Option('Part '+(i+1)+' of '+tiles.length,i)));
    await openPart(0);
    $('loading').hidden=true;
    $('studio').hidden=false;
    zoom();
  } catch(error) {
    $('title').textContent='Capture unavailable';
    $('info').textContent='No screenshot saved';
    document.querySelector('.loader').hidden=true;
    document.querySelector('#loading h2').textContent='Try capturing again';
    $('progress').textContent=error.message+' Close DevTools on the source tab and check extension permissions.';
  } finally {
    const tab=await chrome.tabs.getCurrent();
    if (tab) await chrome.tabs.update(tab.id,{active:true});
  }
}
run();
