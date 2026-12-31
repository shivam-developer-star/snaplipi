# SPDX-FileCopyrightText: 2026 @shivam-developer-star
# SPDX-License-Identifier: MIT
"""Offline browser regression test. See README for development dependencies."""
import base64
import io
import json
import os
import tempfile
from pathlib import Path
from PIL import Image
from pypdf import PdfReader
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
EXT = ROOT / 'extension'
URL = 'https://example.test/preview'
PAGE = """<!doctype html><html lang="en"><meta charset="utf-8"><title>Project Atlas · Release checklist</title>
<style>
*{margin:0;box-sizing:border-box}
body{height:3200px;color:#182934;background:#f4f5ef;font:22px 'Segoe UI',sans-serif}
header{display:flex;align-items:center;justify-content:space-between;padding:32px 60px;background:#103d3d;color:white}
header b{font-size:28px;letter-spacing:-1px}header span{font-size:18px;color:#cfebdb}
main{padding:48px 60px}h1{font:600 54px 'Segoe UI';letter-spacing:-2px;margin:8px 0 32px}
small{font:bold 16px 'Segoe UI';letter-spacing:2px;color:#226157}
section{background:#fff;padding:20px 28px;border:1px solid #d9dfda;border-radius:15px}
.row{display:flex;align-items:center;padding:20px 4px;gap:20px} .row+.row{border-top:1px solid #e1e4e0}
.row span{margin-left:auto;color:#49635e}.row b{background:#dcf7e8;padding:5px 15px;border-radius:20px;color:#12624f;font-size:18px}
.row .wait{background:#fff0c9;color:#965218}
footer{position:absolute;top:3100px;height:100px;background:#efd277;width:100%}
</style>
<header><b>◩ &nbsp;Atlas</b><span>Workspace &nbsp; / &nbsp; Web team</span></header>
<main><small>PROJECT ATLAS &nbsp; &nbsp; / &nbsp; &nbsp; RELEASE 04</small><h1>Ready for launch?</h1>
<section><div class="row">Homepage design <b>Approved</b><span>Jun 16</span></div>
<div class="row">Checkout on mobile <b class="wait">Needs review</b><span>Jun 19</span></div>
<div class="row">Client contact<span>private@example.test</span></div>
<div class="row">Release notes <b>Approved</b><span>Jun 22</span></div></section>
</main><footer></footer></html>"""


def verify(context, folder):
    worker = context.service_workers[0] if context.service_workers else context.wait_for_event('serviceworker')
    page = context.pages[0]
    page.route('https://example.test/**', lambda route: route.fulfill(content_type='text/html', body=PAGE))
    page.goto(URL+'?secret=123#private')
    first_width=page.evaluate('document.documentElement.scrollWidth')
    errors = []
    context.on('weberror', lambda err: errors.append(str(err.error)))
    # Invoke the action handler with the test tab data normally supplied by a toolbar click.
    def capture():
        with context.expect_page() as event:
            worker.evaluate("""async meta => {
                const [tab] = await chrome.tabs.query({active:true,currentWindow:true});
                return capture({...tab,...meta});
            }""", {'url': page.url, 'title':page.title()})
        editor = event.value
        editor.locator('#studio').wait_for()
        return editor

    editor = capture()
    def download(button):
        with editor.expect_download() as result:
            editor.locator('#'+button).click()
        return result.value.path().read_bytes()
    def drag(tool, a, b):
        editor.locator('[data-tool='+tool+']').click()
        box = editor.locator('#photo').bounding_box()
        scale = box['width'] / editor.evaluate('canvas.width')
        def move(point):
            editor.mouse.move(box['x']+point[0]*scale, box['y']+point[1]*scale)
        move(a)
        editor.mouse.down()
        move(b)
        editor.mouse.up()

    credits = editor.locator('.credits')
    assert credits.locator('span').inner_text() == 'SnapLipi © 2026'
    assert credits.get_by_text('@shivam-developer-star').get_attribute('href') == 'https://github.com/shivam-developer-star/snaplipi'
    with context.expect_page() as opened:
        credits.get_by_role('link', name='MIT license').click()
    license_page = opened.value
    license_page.locator('body').get_by_text('Copyright (c) 2026 @shivam-developer-star', exact=False).wait_for()
    assert 'Permission is hereby granted' in license_page.locator('body').inner_text()
    license_page.close()
    editor.bring_to_front()
    editor.locator('aside').evaluate('el => el.scrollTop = 0')
    print('Editor attribution and offline MIT license verified.')
    original = download('save')
    image = Image.open(io.BytesIO(original)).convert('RGB')
    assert image.size == (first_width,3200), image.size
    assert image.getpixel((5,5))==(16,61,61)
    assert image.getpixel((5,3180))==(239,210,119)
    print('Full-page PNG verified from header through footer.')
    old = Path(folder)/'before.png'
    old.write_bytes(original)
    editor.locator('#reference').set_input_files(old)
    editor.locator('#difference').get_by_text('No significant pixel changes').wait_for()
    editor.locator('#clear').click()
    drag('mask',(868,474),(1178,521))
    drag('arrow',(780,341),(575,422))
    drag('box',(78,397),(552,465))
    editor.locator('[data-tool=label]').click()
    editor.locator('#photo').click(position={'x':575,'y':181})
    editor.locator('#labeltext').fill('Check spacing')
    editor.evaluate("""() => new Promise((resolve,reject) => {
        setTimeout(() => reject(Error("Dialog did not close")),3000);
        document.getElementById('textdialog').addEventListener('close', () => resolve(true), {once:true});
        document.getElementById('insert').click();
    })""")
    assert editor.evaluate('part.edits.length')==4
    editor.locator('#undo').click()
    assert editor.evaluate('part.edits.length')==3
    editor.locator('#redo').click()
    assert editor.evaluate('part.edits.length')==4
    if os.environ.get('SNAPLIPI_PREVIEW'):
        editor.locator('[data-tool=mask]').click()
        editor.screenshot(path=os.environ['SNAPLIPI_PREVIEW'])
    masked = download('save')
    assert Image.open(io.BytesIO(masked)).convert('RGB').getpixel((1030,510))==(16,21,34)
    editor.locator('#reference').set_input_files(old)
    editor.locator('#comparison').wait_for()
    assert 'changed pixels' in editor.locator('#difference').inner_text()
    assert download('save')==masked, 'Comparison overlay in exported file'
    editor.locator('#format').select_option('JPG')
    assert Image.open(io.BytesIO(download('save'))).format=='JPEG'
    editor.locator('#format').select_option('PDF')
    pdf = PdfReader(io.BytesIO(download('save')))
    assert len(pdf.pages)==2
    rgb=pdf.pages[0].images[0].image.convert('RGB').getpixel((1030,510))
    assert max(abs(v-ref) for v,ref in zip(rgb,(16,21,34)))<5
    print('Edit history, comparison, JPG and redacted two-page PDF passed.')
    data=json.loads(download('bug'))
    assert data['title']==data['url']==''
    assert base64.b64decode(data['image'].split(',')[1])==masked
    editor.locator('#details').check()
    data=json.loads(download('bug'))
    assert data['url']==URL and data['title']==page.title()
    assert 'secret' not in editor.evaluate('issueText(details())')
    if os.environ.get('SNAPLIPI_ATTACHMENT'):
        Path(os.environ['SNAPLIPI_ATTACHMENT']).write_text(json.dumps(data),encoding='utf-8')
    print('Attachment pixel parity and metadata opt-in passed.')
    editor.locator('#clear').click()
    drag('crop',(100,100),(800,500))
    editor.locator('#format').select_option('PNG')
    cropped=Image.open(io.BytesIO(download('save')))
    assert abs(cropped.width-700)<3 and abs(cropped.height-400)<3, cropped.size
    editor.locator('#undo').click()
    assert download('save')==masked
    editor.locator('#copy').click()
    editor.locator('#toast').get_by_text('Image copied').wait_for()
    editor.locator('#markdown').click()
    editor.locator('#toast').get_by_text('Issue template copied',exact=False).wait_for()
    print('Crop, undo and clipboard controls passed.')
    editor.close()
    page.bring_to_front()
    page.evaluate("""() => {
        document.body.style.height='15200px';
        document.querySelector('footer').style.top='15100px';
    }""")
    content_width=page.evaluate("document.documentElement.scrollWidth")
    editor=capture()
    assert editor.locator('#part option').count()==2
    editor.locator('#part').select_option('1')
    editor.locator('#photo[height="1200"]').wait_for()
    last=Image.open(io.BytesIO(download('save')))
    assert last.size==(content_width,1200), (last.size, content_width)
    assert last.convert('RGB').getpixel((content_width-5,1180))==(239,210,119)
    assert not errors,errors
    print('Very long page split and second part verified.')


if __name__=='__main__':
    with sync_playwright() as pw, tempfile.TemporaryDirectory() as tmp:
        context=pw.chromium.launch_persistent_context(
            tmp,executable_path=os.environ.get('SNAPLIPI_CHROMIUM'),channel='chromium',headless=True,
            viewport={'width':1280,'height':820},
            args=['--disable-extensions-except='+str(EXT),'--load-extension='+str(EXT),'--disable-background-networking'])
        context.set_default_timeout(10000)
        try:
            verify(context,tmp)
        finally:
            context.close()
