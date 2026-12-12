from pathlib import Path
from playwright.sync_api import sync_playwright
import os, json
p=Path(os.environ.get('BEATBOX_HTML',str(Path(__file__).resolve().parents[1]/'drum-tutor.html')))
results=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':1366,'height':768}); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(p.read_text()); page.clock.install()
 assert page.locator('#mic-listen').is_visible(), 'Drum Studio microphone control missing'
 assert page.locator('#mic-status').inner_text() == 'Mic off'
 labels=page.evaluate('[classifyDrumEnergy(.8,.2,.1),classifyDrumEnergy(.1,.8,.2),classifyDrumEnergy(.1,.2,.8)]')
 assert labels == ['kick / low drum','snare / mid drum','cymbal / hi-hat'], labels
 page.evaluate("tap('kick / low drum')")
 assert 'Mic heard: likely kick' in page.locator('#feedback').inner_text()
 for tempo in (60,90,120,160):
  for name in ('First beat','Rock groove','Paradiddle'):
   page.locator('#pattern').select_option(label=name)
   page.locator('#tempo').evaluate('(el,v)=>{el.value=v;el.dispatchEvent(new Event("input"))}',tempo)
   page.locator('#loop').uncheck()
   page.locator('#play').click()
   # Virtual clock: move to each unique beat, deliver a synthetic timing event via real UI.
   strikes=page.evaluate('[...new Set(events().map(e=>e.beat))].sort((a,b)=>a-b)')
   for target in strikes:
    delta=page.evaluate('(target)=>(target-nowBeat())*60000/bpm',target)
    if delta>0:page.clock.run_for(round(delta)+1)
    page.locator('#tap').evaluate('(b)=>b.click()')
   hits=page.evaluate('hits'); results.append({'tempo':tempo,'exercise':name,'expected':len(strikes),'matched':hits});assert hits==len(strikes),(name,tempo,hits,strikes)
   page.locator('#reset').click()
 assert not errors,errors
 b.close()
print(json.dumps(results,indent=2))
