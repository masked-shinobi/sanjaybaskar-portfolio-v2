"""Local browser check for the CMS-rendered themes; no live CMS credentials."""
import os
import re
import runpy
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
FIXTURE = runpy.run_path(str(Path(__file__).with_name('admin-access.browser.py')))['FIXTURE']

def run():
    with subprocess.Popen(['node','--input-type=module','-e',FIXTURE], cwd=ROOT, stdout=subprocess.PIPE, text=True) as server:
        try:
            origin = server.stdout.readline().strip()
            assert origin.startswith('http://127.0.0.1:')
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox'])
                for width,height in [(1440,900),(390,844)]:
                    page = browser.new_page(viewport={'width':width,'height':height}, has_touch=width<700, reduced_motion='reduce', color_scheme='light')
                    errors=[]
                    page.on('pageerror',lambda err: errors.append(str(err)))
                    page.add_init_script("window.cspViolations=[];document.addEventListener('securitypolicyviolation',e=>cspViolations.push(e.violatedDirective))")
                    response=page.goto(origin,wait_until='domcontentloaded')
                    assert response.status==200 and 'content-security-policy' in response.headers
                    expect(page.locator('#name')).to_have_text('Sanjay Baskar')
                    expect(page.locator('#projects .pbtn').first).to_be_visible()
                    expect(page.locator('body')).to_have_attribute('data-design','liquid')
                    def check_pin(design, radius=None):
                        page.get_by_role('button',name='Home',exact=True).click()
                        for _ in range(10):
                            page.locator('#name').click()
                        dialog=page.locator('#admin-dialog')
                        expect(dialog).to_be_visible()
                        expect(page.locator('body')).to_have_attribute('data-design',design)
                        if radius is not None:
                            assert dialog.evaluate('el=>getComputedStyle(el).borderTopLeftRadius')==radius
                            assert dialog.evaluate('''el=>{
                              const probe=document.createElement('span');
                              probe.style.backgroundColor='var(--card)'; el.append(probe);
                              const equal=getComputedStyle(probe).backgroundColor===getComputedStyle(el).backgroundColor;
                              probe.remove();return equal;
                            }''')
                        expect(page.locator('#admin-pin')).to_have_value('')
                        page.locator('#admin-close').click()
                        expect(dialog).not_to_be_visible()
                    check_pin('liquid')
                    page.locator('#design-btn').click()
                    page.get_by_role('button',name='Google',exact=True).click()
                    check_pin('google','28px')
                    expect(page.locator('body')).to_have_attribute('data-design','google')
                    expect(page.locator('#wall')).not_to_be_visible()
                    expect(page.locator('.switchrow')).not_to_be_visible()
                    page.get_by_role('switch',name='Dark mode').click()
                    expect(page.locator('body')).to_have_class(re.compile(r'\bdark\b'))
                    page.locator('.gpick input').fill('#2366c8')
                    expect(page.locator('body')).to_have_attribute('data-theme','2')
                    assert page.locator('body').evaluate("el=>el.style.getPropertyValue('--p')").startswith('rgb(')
                    page.reload(wait_until='domcontentloaded')
                    expect(page.locator('body')).to_have_attribute('data-design','google')
                    expect(page.locator('body')).to_have_attribute('data-theme','2')
                    expect(page.locator('.gpick input')).to_have_value('#2366c8')
                    expect(page.get_by_role('switch',name='Dark mode')).to_have_attribute('aria-checked','true')
                    page.get_by_role('button',name='Work',exact=True).click()
                    expect(page.get_by_role('button',name='Work',exact=True)).to_have_attribute('aria-current','true')
                    page.locator('#projects .pbtn').last.click()
                    expect(page.locator('#projects .pbtn').last).to_have_attribute('aria-pressed','true')
                    check_pin('google','28px')
                    page.locator('#design-btn').click()
                    page.get_by_role('button',name='Windows 11',exact=True).click()
                    expect(page.locator('body')).to_have_attribute('data-design','windows')
                    expect(page.locator('#wall')).not_to_be_visible()
                    expect(page.locator('.switchrow')).not_to_be_visible()
                    check_pin('windows','8px')
                    page.get_by_role('switch',name='Dark mode').click()
                    expect(page.get_by_role('switch',name='Dark mode')).to_have_attribute('aria-checked','false')
                    check_pin('windows','8px')
                    page.locator('.gpick input').fill('#8d38b0')
                    expect(page.locator('body')).to_have_attribute('data-theme','2')
                    page.reload(wait_until='domcontentloaded')
                    expect(page.locator('body')).to_have_attribute('data-design','windows')
                    expect(page.locator('.gpick input')).to_have_value('#8d38b0')
                    check_pin('windows','8px')
                    page.locator('#design-btn').click()
                    page.get_by_role('button',name='Liquid Glass',exact=True).click()
                    expect(page.locator('body')).to_have_attribute('data-design','liquid')
                    page.get_by_role('button',name='Home',exact=True).click()
                    expect(page.locator('.switchrow')).to_be_visible()
                    page.locator('.switch').click()
                    expect(page.locator('.switch')).to_have_attribute('aria-checked','false')
                    page.locator('.switch').click()
                    expect(page.locator('.switch')).to_have_attribute('aria-checked','true')
                    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
                    assert page.evaluate('cspViolations')==[], page.evaluate('cspViolations')
                    assert not errors, errors
                    print(f'{width}px: CMS hero, theme switching, dark mode, custom palette persistence, dock, project tabs, glass toggle, themed PIN dialogs and CSP passed.')
                    page.close()
                browser.close()
        finally: server.terminate()

if __name__ == '__main__': run()
