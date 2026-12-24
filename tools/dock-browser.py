import os,time,json
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
os.environ['SE_OFFLINE']='true'
opt=webdriver.ChromeOptions()
for a in ['--headless=new','--disable-audio-output','--window-size=1366,768','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1']:opt.add_argument(a)
binary=os.environ.get('PODCASTER_BROWSER_BINARY')
driver=os.environ.get('PODCASTER_WEBDRIVER')
if binary: opt.binary_location=binary
if driver:
 from selenium.webdriver.chrome.service import Service
 d=webdriver.Chrome(options=opt,service=Service(driver))
else:d=webdriver.Chrome(options=opt)
w=WebDriverWait(d,25);checks=[]
def val(js):return d.execute_script('return '+js)
def check(label,condition):
 assert condition,label
 checks.append(label);print('PASS',label,flush=True)
def click(id):
 w.until(lambda d:d.find_element(By.ID,id).is_displayed() and d.find_element(By.ID,id).is_enabled());d.find_element(By.ID,id).click()
def visible(id):
 return val(f"""(()=>{{const e=$('{id}'),r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.top>=0&&r.bottom<=innerHeight&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}})()""")
try:
 d.execute_cdp_cmd('Page.addScriptToEvaluateOnNewDocument',{'source':"localStorage.setItem('bfx_setup_done','1');localStorage.setItem('bfx_production_wizard_seen','1');window.__requests=[];window.__streams=[];window.__contexts=[];window.__deny=false;const gum=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=c=>{window.__requests.push(c);return __deny?Promise.reject(new DOMException('Test permission denied','NotAllowedError')):gum(c).then(s=>(__streams.push(s),s));};const AC=window.AudioContext;window.AudioContext=new Proxy(AC,{construct(t,args){const a=Reflect.construct(t,args);__contexts.push(a);return a;}});"})
 d.get(os.environ.get('PODCASTER_TEST_URL','http://127.0.0.1:8977/studio.html')+'?web=1&test=1')
 w.until(lambda d:val("!!$('transportRecord')&&$('transportRecord').dataset.phase==='idle'"))
 d.execute_script("window.setStudioTL(false);window.setStudioSection('podcast');document.getElementById('script').value='{section | Long test} This is a microphone test. We will read this text slowly and verify that the script advances when the recording begins. The microphone must be connected and the countdown visible. Every control on screen should remain visible during capture and after playback.';buildPrompter();")
 w.until(lambda d:visible('transportRecord') and visible('transportStop'))
 check('Record and Stop are directly clickable at 1366x768',True)
 time.sleep(1.1)
 check('Idle studio opens neither microphone nor speaker audio context',val('__requests.length===0&&__contexts.length===0'))
 d.execute_script("window.scrollTo(0,document.documentElement.scrollHeight)")
 w.until(lambda d:visible('transportRecord') and visible('transportStop'))
 check('Record and Stop remain visible after scrolling to page bottom',True)
 d.execute_script("window.setStudioTL(true)")
 w.until(lambda d:visible('transportRecord') and visible('transportStop'))
 check('Compact view preserves the same single Record and Stop buttons',val("document.querySelectorAll('#transportRecord').length===1&&$('transportRow').parentElement===document.body"))
 d.execute_script("window.setStudioTL(false);window.setStudioSection('podcast');window.scrollTo(0,0);")
 w.until(lambda d:visible('transportRecord') and visible('transportStop'))
 d.execute_script("__deny=true")
 click('transportTestMic')
 w.until(lambda d:val("!micStarting && $('transportAudioStatus').textContent.includes('Test permission denied')"))
 check('Denied microphone shows an error in the visible dock and Record recovers',val("!$('transportRecord').disabled && !promptOn"))
 d.execute_script("__deny=false")
 click('transportTestMic')
 w.until(lambda d:val("!micStarting && inputReady() && $('transportMicLevel').value>0"))
 check('Test mic connects the selected microphone and shows a live input level',val("__requests.at(-1).video===false && !recording && !promptOn"))
 requests=val('__requests.length')
 click('transportTestMic')
 w.until(lambda d:val("!micStarting && inputReady() && $('transportMicLevel').value>0"))
 check('Second Test mic reuses the healthy stream without opening another device',val('__requests.length')==requests)
 click('transportRecord');w.until(lambda d:val("slateActive&&$('transportRecord').dataset.phase==='countdown'"))
 before=val('pIndex');d.execute_script('startPrompter()');time.sleep(1.0)
 check('Prompter cannot start early even if Start is clicked during countdown',val("!promptOn && pIndex===0") and before==0)
 check('Record and Stop stay clickable during countdown',visible('transportRecord') and visible('transportStop'))
 w.until(lambda d:val("recording&&$('transportRecord').dataset.phase==='recording'"))
 w.until(lambda d:val('pIndex>0'))
 check('Prompter begins moving only after actual recorder start',val("promptOn && recording && pIndex>0"))
 check('Record and Stop stay clickable during actual recording',visible('transportRecord') and visible('transportStop'))
 click('transportStop');w.until(lambda d:val("!recording && $('transportRecord').dataset.phase==='idle' && lastCapturedBlob?.size>2000"))
 w.until(lambda d:val("lastCapturedRange?.waveform?.length>0"))
 check('Stop preserves a real take and keeps controls available',visible('transportRecord') and visible('transportStop') and val("!promptOn"))
 w.until(lambda d:val("__streams.flatMap(s=>s.getTracks()).every(t=>t.readyState==='ended')&&__contexts.every(c=>c.state==='closed')"))
 check('Stop releases every captured input and real-time audio context',val("!camStream&&!monCtx&&!ambientSession"))
 click('transportTestMic');w.until(lambda d:val("!micStarting&&inputReady()"))
 w.until(lambda d:val("!camStream&&!monCtx&&__streams.flatMap(s=>s.getTracks()).every(t=>t.readyState==='ended')"))
 check('Idle mic test automatically releases all input tracks and audio contexts',val("__contexts.every(c=>c.state==='closed')"))

 d.set_window_size(390,844)
 w.until(lambda d:visible('transportRecord') and visible('transportStop'))
 check('Narrow touchscreen-size viewport keeps Record and Stop visible',True)
 print(json.dumps({'passed':len(checks),'checks':checks}),flush=True)
finally:d.quit()
