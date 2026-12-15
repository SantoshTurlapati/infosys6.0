from playwright.sync_api import sync_playwright
import pathlib
with sync_playwright() as pw:
 b=pw.chromium.launch()
 p=b.new_page();p.set_default_timeout(1800);errors=[];p.on('pageerror',lambda e:errors.append(e))
 p.goto(pathlib.Path('docs/index.html').resolve().as_uri())
 def click(t):p.get_by_text(t,exact=True).first.click()
 print(p.locator('body').inner_text()[:250])
 p.screenshot(path='screen.png')
 click('Try demo')
 click('＋ Add shipment')
 for k,v in dict(farmer='<b>test</b>',product='Mango',location='AP',quantity='1400').items():p.fill('[name='+k+']',v)
 click('Save shipment');p.reload();click('Open');click('Edit');p.select_option('[name=stage]','Packed');click('Save shipment');click('Open');assert 'Packed' in p.locator('dialog').inner_text()
 click('Close');click('Shipments');p.fill('#search','mango');assert p.locator('tbody tr').count()==1
 with p.expect_download() as dl:click('↓ Export CSV')
 assert 'Mango' in dl.value.path().read_text()
 click('Open');click('Delete');click('Confirm deletion')
 p.set_viewport_size({'width':375,'height':810})
 for name in ['Overview','Insights','Crop data','Shipments']:
  click(name);assert p.evaluate('document.body.scrollWidth')<=375
  if name in ('Insights','Crop data'):assert p.locator('progress').count()>=4
 assert not errors,errors
 print('PASS')
