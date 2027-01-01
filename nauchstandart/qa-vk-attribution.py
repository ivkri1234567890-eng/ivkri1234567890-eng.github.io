"""Synthetic browser exercise, no external requests or actual goal data."""
import subprocess,sys,time
from urllib.parse import urlencode,urlparse,parse_qs
from playwright.sync_api import sync_playwright
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
BASE='http://127.0.0.1:8872/nauchstandart/'
VK={'utm_source':'vk','utm_medium':'social','utm_campaign':'nauchstandart_vita'}
DIRECT={'utm_source':'yandex','utm_medium':'cpc','utm_campaign':'nauchstandart_search_test','yclid':'Test_123'}
server=subprocess.Popen([sys.executable,'-m','http.server','8872','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(0.5)
 with sync_playwright() as p:
  browser=p.chromium.launch(channel='chrome',headless=True,args=['--no-sandbox'])
  for mobile in (False,True):
   for label,query,expected in [
      ('vk',urlencode(VK|{'email':'synthetic@example.invalid','utm_content':'secret','other':'123'}),VK),
      ('direct',urlencode(DIRECT|{'email':'synthetic@example.invalid'}),DIRECT),
      ('partial','utm_source=vk&utm_medium=social',{}),
      ('duplicate',urlencode(VK)+'&utm_source=vk',{}),
      ('mixed','utm_source=vk&utm_medium=social&utm_campaign=nauchstandart_search_test',{'utm_campaign':'nauchstandart_search_test'}),
      ('dzen','utm_source=dzen&utm_medium=social&utm_campaign=nauchstandart_vita',{}),
      ('arbitrary','utm_source=wrong&utm_medium=bad&utm_campaign=abc&yclid=bad%40email',{}),
      ('direct-old-partial','utm_source=yandex&yclid=ABC',{'utm_source':'yandex','yclid':'ABC'}),
   ]:
    c=browser.new_context(viewport={'width':390 if mobile else 1400,'height':844 if mobile else 900},is_mobile=mobile,has_touch=mobile)
    ext=[]
    def route(r):
     if not r.request.url.startswith('http://127.0.0.1:8872/'):
      ext.append(r.request.url);r.abort()
     else:r.continue_()
    c.route('**/*',route)
    c.add_init_script("window.calls=[];window.ym=(...a)=>window.calls.push(a)")
    page=c.new_page();page.goto(BASE+'?'+query+'#private-fragment',wait_until='load')
    metrica=lambda:[u for u in ext if 'mc.yandex.ru' in u]
    assert not metrica() and page.evaluate('window.calls')==[]
    if label=='vk':
     page.get_by_role('button',name='Не разрешать').click()
     page.reload(wait_until='load')
     assert not metrica() and page.evaluate('window.calls')==[]
     page.get_by_role('button',name='Настройки аналитики').click()
    page.get_by_role('button',name='Разрешить аналитику').click()
    page.wait_for_function('window.calls.length===1')
    args=page.evaluate('window.calls[0]')
    assert args[:2]==[115585443,'init']
    assert parse_qs(urlparse(args[2]['url']).query)=={k:[v] for k,v in expected.items()},(label,args)
    assert urlparse(args[2]['url']).fragment==''
    assert args[2]['referrer']=='' and all(args[2][k] is False for k in ('clickmap','trackLinks','webvisor','ecommerce','accurateTrackBounce'))
    if label=='vk':
     page.locator('#copy').click()
     assert page.evaluate('window.calls').count([115585443,'reachGoal','request_copy'])==1
     page.get_by_role('button',name='Настройки аналитики').click()
     page.get_by_role('button',name='Не разрешать').click();page.wait_for_load_state('load')
     assert page.evaluate('window.calls')==[]
     assert page.evaluate("localStorage.getItem('nauchstandart.analytics.v1')")=='no'
    c.close()
    print('PASS',label,mobile)
  browser.close()
finally:
 server.terminate();server.wait(timeout=10)
