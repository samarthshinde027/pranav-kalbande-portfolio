"""Optional browser test. Set CHROMIUM_PATH and start server with isolated test data."""
import os
from playwright.sync_api import sync_playwright
base=os.environ.get('BASE_URL','http://127.0.0.1:5173')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 page=b.new_page(viewport={'width':1440,'height':1000})
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(base,wait_until='domcontentloaded')
 page.locator('.project-card').first.wait_for()
 assert page.locator('.project-card').count()==5
 page.get_by_role('button',name='Cultural',exact=True).click()
 assert page.locator('.project-card').count()==1
 page.locator('.project-card').first.click()
 page.get_by_role('dialog').wait_for()
 page.get_by_role('link',name='Open full project').click()
 page.wait_for_url('**/projects/art-cultural-centre')
 assert page.locator('h1').inner_text()=='Art & Cultural Interaction Centre'
 page.goto(base);page.get_by_label('Sketch to render comparison').fill('70')
 assert page.get_by_label('Sketch to render comparison').input_value()=='70'
 page.get_by_role('button',name='3D model',exact=True).click()
 page.locator('.viewer-stage canvas').wait_for(timeout=20000)
 page.get_by_role('button',name='Rotate left').click()
 page.get_by_role('button',name='Zoom in').click()
 page.get_by_role('button',name='360° walkthrough').click()
 page.locator('.viewer-stage canvas').wait_for()
 page.get_by_role('button',name='Rotate right').click()
 page.get_by_role('button',name='Reset',exact=True).click()
 page.get_by_role('button',name='Sketch to render').click()
 page.get_by_role('button',name='Open portfolio assistant').click()
 page.get_by_role('button',name='What software does Pranav use?').click()
 page.get_by_text('Local knowledge assistant').wait_for()
 assert 'AutoCAD' in page.locator('.chat-message.assistant').inner_text()
 page.get_by_role('button',name='Close assistant',exact=True).click()
 page.locator('input[name=name]').fill('Browser Test')
 page.locator('input[name=email]').fill('test@example.com')
 page.locator('input[name=subject]').fill('Smoke test')
 page.locator('textarea[name=message]').fill('Testing the contact form locally.')
 page.get_by_role('button',name='Send inquiry').click()
 page.get_by_text('Your inquiry was saved.').wait_for()
 page.goto(base+'/admin')
 page.get_by_label('Admin password').fill(os.environ['ADMIN_PASSWORD'])
 page.get_by_role('button',name='Sign in').click()
 page.get_by_role('button',name='Inquiry inbox').click()
 page.get_by_text('Smoke test',exact=True).wait_for()
 page.get_by_role('button',name='Projects (5)').click()
 page.get_by_role('button',name='Edit',exact=True).first.click()
 page.get_by_label('subtitle',exact=True).fill('Updated smoke test')
 page.get_by_role('button',name='Save changes').click()
 page.get_by_text('Project saved.',exact=True).wait_for()
 assert page.request.get(base+'/api/projects').json()[0]['subtitle']=='Updated smoke test'
 page.get_by_role('button',name='Sign out').click()
 page.get_by_label('Admin password').wait_for()
 assert page.request.get(base+'/api/admin/messages').status==401
 assert page.request.get(base+'/downloads/profile-draft.pdf').status==200
 assert page.request.get(base+'/downloads/portfolio-draft.pdf').status==200
 mobile=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
 mobile.goto(base,wait_until='domcontentloaded')
 mobile.get_by_role('button',name='Open navigation menu').click()
 mobile.locator('nav').get_by_text('Projects',exact=True).click()
 assert mobile.evaluate('document.documentElement.scrollWidth-innerWidth')==0
 assert not errors,errors
 print('PASS: browser projects, filter, modal, detail route, slider, 3D, 360, assistant, inquiry, admin update, auth, PDFs and mobile.')
 b.close()
