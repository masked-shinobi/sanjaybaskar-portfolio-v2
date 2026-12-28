"""Optional local Chromium test: python -m pip install playwright; install chromium.
No production secrets, data, or Sanity login are used. Run from apps/web.
"""
import os
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

FIXTURE = r'''import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {generateKeyPairSync} from 'node:crypto';
import {encryptAdminPasscode} from '../studio/adminPasscodeCrypto.ts';
import {parseTemplate,renderPortfolio,securityPolicy} from './lib/portfolio.mjs';
import {createAdminHandler,createAttemptLimiter} from './lib/admin-access.mjs';
const {publicKey,privateKey}=generateKeyPairSync('rsa',{modulusLength:2048,publicKeyEncoding:{format:'jwk'},privateKeyEncoding:{format:'jwk'}});
const config={enabled:true,encryptedPasscode:await encryptAdminPasscode('012345',JSON.stringify(publicKey))};
const gate=createAdminHandler({getConfig:async()=>config,privateKey:()=>JSON.stringify(privateKey),checkLimit:createAttemptLimiter()});
const t=parseTemplate(await readFile('./public/portfolio.html','utf8')),html=renderPortfolio(t,t.snapshot);
const server=createServer(async(req,res)=>{
  if(req.url==='/'&&req.method==='GET') {res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':securityPolicy(html)});res.end(html);return}
  if(req.url==='/api/admin-access'&&req.method==='POST'){
    const r=await gate(new Request('http://'+req.headers.host+req.url,{method:'POST',headers:req.headers,body:req,duplex:'half'}));
    res.writeHead(r.status,Object.fromEntries(r.headers));res.end(await r.text());return
  }
  if(req.url?.startsWith('/fonts/')||req.url?.startsWith('/favicon.')){
    try{const path=new URL(req.url,'http://local').pathname.slice(1),bytes=await readFile('./public/'+path);res.writeHead(200,{'Content-Type':path.endsWith('.woff2')?'font/woff2':path.endsWith('.woff')?'font/woff':path.endsWith('.svg')?'image/svg+xml':'image/x-icon'});res.end(bytes);return}catch{}
  }
  res.writeHead(404);res.end();
});server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port));'''


def run():
    with subprocess.Popen(['node','--input-type=module','-e',FIXTURE], cwd=Path(__file__).resolve().parents[1], stdout=subprocess.PIPE, text=True) as server:
        try:
            origin = server.stdout.readline().strip()
            assert origin.startswith('http://127.0.0.1:')
            with sync_playwright() as playwright:
                executable = os.environ.get('CHROMIUM_PATH')
                browser = playwright.chromium.launch(executable_path=executable, args=['--no-sandbox'])
                page = browser.new_page(viewport={'width': 1440,'height': 900}, reduced_motion='reduce')
                csp_errors=[]
                page.on('console',lambda msg: csp_errors.append(msg.text) if msg.type=='error' and 'Content Security Policy' in msg.text else None)
                page.route('https://sanjaybaskar-portfolio-studio.vercel.app/**',lambda route: route.fulfill(status=200,body='Test Studio destination'))
                page.goto(origin)
                name=page.locator('#name'); dialog=page.locator('#admin-dialog'); pin=page.locator('#admin-pin')
                for _ in range(9): name.click()
                expect(dialog).not_to_be_visible()
                name.click(); expect(dialog).to_be_visible()
                if os.environ.get('ADMIN_TEST_SCREENSHOT'): page.screenshot(path=os.environ['ADMIN_TEST_SCREENSHOT'])
                page.keyboard.press('Escape'); expect(dialog).not_to_be_visible(); expect(name).to_be_focused()
                for _ in range(10): page.keyboard.press('Space')
                expect(dialog).to_be_visible()
                for digit in '999999': page.locator(f'[data-admin-key="{digit}"]').click()
                expect(page.locator('#admin-message')).to_have_text('Incorrect passcode. Try again.')
                expect(pin).to_have_value('')
                pin.fill('012345'); page.wait_for_url('https://sanjaybaskar-portfolio-studio.vercel.app/')
                expect(page.locator('body')).to_contain_text('Test Studio destination')
                assert not csp_errors, csp_errors
                print('Desktop: nine taps stay hidden; ten taps, Escape, keyboard unlock, wrong PIN and real server redirect passed.')
                mobile=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=2,reduced_motion='reduce')
                mobile.goto(origin)
                for _ in range(10): mobile.locator('#name').tap()
                expect(mobile.locator('#admin-dialog')).to_be_visible()
                if os.environ.get('ADMIN_TEST_MOBILE_SCREENSHOT'): mobile.screenshot(path=os.environ['ADMIN_TEST_MOBILE_SCREENSHOT'])
                assert mobile.locator('#admin-dialog').evaluate('(el)=>el.getBoundingClientRect().width <= innerWidth')
                mobile.locator('#admin-close').tap(); expect(mobile.locator('#admin-dialog')).not_to_be_visible()
                print('Mobile: ten touch taps, responsive dialog and close passed.')
                browser.close()
        finally: server.terminate()


if __name__ == '__main__': run()
