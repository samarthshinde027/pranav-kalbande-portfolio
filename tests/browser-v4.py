"""4.0 UI smoke test. Requires the mock Drive server, isolated data directory and Chromium."""
import os
from playwright.sync_api import sync_playwright
base=os.environ.get('BASE_URL','http://127.0.0.1:5175')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 page=b.new_page(viewport={'width':1280,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(base+'/admin',wait_until='domcontentloaded')
 page.get_by_label('Admin password').fill(os.environ['ADMIN_PASSWORD']);page.get_by_role('button',name='Sign in').click()
 page.get_by_role('button',name='Edit',exact=True).first.click()
 page.get_by_label('Visibility').select_option('draft')
 page.get_by_role('button',name='Add media',exact=True).first.click()
 row=page.locator('.media-editor').first
 row.get_by_label('Link 1').fill('https://drive.google.com/file/d/demo-image-123456789/view')
 row.get_by_label('Caption').fill('First render')
 page.get_by_role('button',name='Add media',exact=True).first.click()
 row.get_by_label('Link 2').fill('/images/project-2.webp')
 row.get_by_label('Caption').last.fill('Second render')
 row.get_by_role('button',name='Project gallery move 2 up').click()
 page.get_by_role('button',name='Save changes').click();page.get_by_text('Project saved.',exact=True).wait_for(timeout=45000)
 public=b.new_page();public.goto(base);public.wait_for_function("document.querySelectorAll('.project-card').length===4")
 page.get_by_role('button',name='Edit',exact=True).first.click();page.get_by_label('Visibility').select_option('published')
 page.get_by_role('button',name='Save changes').click();page.get_by_text('Project saved.',exact=True).wait_for(timeout=45000)
 page.get_by_role('button',name='Website content').click()
 page.get_by_label('Hero Title').fill('Updated hero')
 page.get_by_role('button',name='Publish website content').click();page.get_by_text('Website content saved and published.').wait_for()
 public.goto(base);public.get_by_text('Updated hero',exact=True).wait_for();public.locator('.project-card').first.click();public.get_by_role('link',name='Open full project').click()
 public.get_by_role('heading',name='Project gallery',exact=True).wait_for()
 public.get_by_role('button',name='Project gallery image 2').click()
 public.get_by_role('button',name='Floor plan zoom in').click();public.get_by_text('125% · Drag to pan').wait_for()
 public.get_by_label('Day and night comparison').fill('70')
 public.get_by_role('button',name='3D model',exact=True).click();public.locator('.viewer-stage canvas').wait_for(timeout=25000)
 public.get_by_label('Exploded model separation').fill('0.75')
 assert public.get_by_label('Exploded model separation').input_value()=='0.75'
 page.get_by_role('button',name='Analytics',exact=True).click();page.get_by_role('heading',name='Portfolio analytics').wait_for()
 page.get_by_role('button',name='Backup & restore').click();page.get_by_role('link',name='Download backup').wait_for()
 assert page.request.get(base+'/api/admin/backup').status==200
 assert not errors,errors
 print('PASS: 4.0 browser CMS, gallery ordering, draft/publish, public content, floor plan zoom, day/night, exploded view, analytics and backup UI.')
 b.close()
