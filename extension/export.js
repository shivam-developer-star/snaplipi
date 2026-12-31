// SPDX-FileCopyrightText: 2026 Shivam Dutt (@shivam-developer-star)
// SPDX-License-Identifier: MIT
'use strict';

// All exports take the flattened editor canvas. Source pixels, drawing commands
// and the reference image are never embedded as editable layers.
function encodeImage(canvas, type = 'image/png') {
  return new Promise((resolve, reject) => canvas.toBlob(
    blob => blob ? resolve(blob) : reject(Error('Image encoding failed. Try a smaller crop.')),
    type, 0.96
  ));
}

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.download = name;
  anchor.href = url;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

// A4 image pages, with each slice encoded separately so a crop discards pixels.
async function pdfBlob(canvas) {
  const chunks = [], offsets = [0], encoder = new TextEncoder();
  let length = 0;
  function append(value) {
    const chunk = typeof value === 'string' ? encoder.encode(value) : value;
    chunks.push(chunk);
    length += chunk.length;
  }
  function object(id, text) {
    offsets[id] = length;
    append(id + ' 0 obj\n' + text + '\n');
  }
  const landscape = canvas.width > canvas.height;
  const pw = landscape ? 842 : 595, ph = landscape ? 595 : 842;
  const scale = (pw-36) / canvas.width;
  const step = Math.max(1, Math.floor((ph-36)/scale));
  const count = Math.ceil(canvas.height / step);
  if (count > 200) throw Error('This crop is too narrow for PDF. Try a wider crop or save a PNG.');
  const slice = document.createElement('canvas');
  slice.width = canvas.width;
  append('%PDF-1.4\n');
  object(1, '<< /Type /Catalog /Pages 2 0 R >>\nendobj');
  const pages = Array.from({length:count}, (_,i) => (3+i*3)+' 0 R').join(' ');
  object(2, '<< /Type /Pages /Count '+count+' /Kids ['+pages+'] >>\nendobj');
  for (let i=0; i<count; i++) {
    const id = 3+i*3, y = i*step;
    slice.height = Math.min(step,canvas.height-y);
    slice.getContext('2d').drawImage(canvas,0,-y);
    const bytes = new Uint8Array(await (await encodeImage(slice,'image/jpeg')).arrayBuffer());
    const h = slice.height*scale;
    const commands = 'q '+(pw-36)+' 0 0 '+h.toFixed(4)+' 18 '+(ph-18-h).toFixed(4)+' cm /Im0 Do Q\n';
    object(id,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+pw+' '+ph+'] /Resources << /XObject << /Im0 '+(id+2)+' 0 R >> >> /Contents '+(id+1)+' 0 R >>\nendobj');
    object(id+1,'<< /Length '+commands.length+' >>\nstream\n'+commands+'endstream\nendobj');
    object(id+2,'<< /Type /XObject /Subtype /Image /Width '+slice.width+' /Height '+slice.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+bytes.length+' >>\nstream');
    append(bytes);
    append('\nendstream\nendobj\n');
  }
  slice.width=0;
  const xref=length;
  append('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
  for (const offset of offsets.slice(1)) append(String(offset).padStart(10,'0')+' 00000 n \n');
  append('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
  return new Blob(chunks,{type:'application/pdf'});
}

function issueText(data) {
  const title = data.title.replace(/[\r\n]+/g,' ').replace(/[\\`*_[\]<>#|!@]/g,'\\$&');
  return ['## '+(title||'Visual bug'), data.url ? 'Page: '+data.url : '',
    '### Steps to reproduce\n1. ', '### Expected result\n', '### Actual result\n',
    '### Environment\n'+data.browser+'\n\nScreenshot: '+data.width+' × '+data.height+' px',
    '### Screenshot\nAttach the reviewed screenshot here.'].filter(Boolean).join('\n\n');
}
