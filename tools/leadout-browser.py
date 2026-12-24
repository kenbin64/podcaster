import os,time,json
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
os.environ['SE_OFFLINE']='true'
opt=webdriver.ChromeOptions()
for a in ['--headless=new','--disable-audio-output','--window-size=1366,768','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1']:opt.add_argument(a)
if os.environ.get('PODCASTER_BROWSER_BINARY'):opt.binary_location=os.environ['PODCASTER_BROWSER_BINARY']
if os.environ.get('PODCASTER_WEBDRIVER'):
 from selenium.webdriver.chrome.service import Service
 d=webdriver.Chrome(options=opt,service=Service(os.environ['PODCASTER_WEBDRIVER']))
else:d=webdriver.Chrome(options=opt)
w=WebDriverWait(d,25);checks=[]
def val(js):return d.execute_script('return '+js)
def check(name,condition):
 assert condition,name
 checks.append(name);print('PASS',name,flush=True)
def click(id):
 w.until(lambda d:d.find_element(By.ID,id).is_displayed() and d.find_element(By.ID,id).is_enabled());d.find_element(By.ID,id).click()
try:
 d.execute_cdp_cmd('Page.addScriptToEvaluateOnNewDocument',{'source':"localStorage.setItem('bfx_setup_done','1');localStorage.setItem('bfx_production_wizard_seen','1');"})
 d.get(os.environ.get('PODCASTER_TEST_URL','http://127.0.0.1:8977/studio.html')+'?web=1&test=1')
 w.until(lambda d:val("!!$('transportRecord')&&$('transportRecord').dataset.phase==='idle'"))
 d.execute_script("window.setStudioTL(false);window.setStudioSection('podcast');$('script').value='One two three four five.';$('speed').value='240';buildPrompter();")
 click('transportRecord');w.until(lambda d:val('recording&&promptOn'))
 # Exercise the same deterministic transcript handler as the speech recognizer, without contacting a speech service.
 d.execute_script("vadOn=true;pIndex=0;renderWord();")
 time.sleep(0.8);check('Voice-follow holds the current word during a pause',val('pIndex===0&&recording'))
 d.execute_script("voiceAdvance('one two',true)");check('Voice-follow advances one word at a slow pace',val('pIndex===1'))
 d.execute_script("voiceAdvance('three four',true)");check('Voice-follow advances multiple words at a quick pace',val('pIndex===3'))
 d.execute_script("window.__endAt=performance.now();const r=recorder;r.addEventListener('stop',()=>window.__stopAt=performance.now(),{once:true});voiceAdvance('five',true)")
 check('Final word does not stop recording immediately',val('recording&&recorder.state===\'recording\'&&!promptOn&&pIndex===pWords.length-1'))
 time.sleep(1);check('Mic remains live through lead-out and the final word remains visible',val("recording&&recorder.state==='recording'&&camStream.getAudioTracks().some(t=>t.readyState==='live')&&pIndex===pWords.length-1"))
 w.until(lambda d:val('!recording&&!!window.__stopAt'))
 check('Automatic lead-out lasts at least two seconds',val('__stopAt-__endAt>=1990'))
 w.until(lambda d:val('lastCapturedRange?.waveform?.length>0'))
 check('Recorded file contains verified audio for the extended take',val('lastCapturedBlob.size>2000&&lastCapturedRange.duration>=2'))
 check('Automated finish releases the input device',val('!camStream&&!monCtx&&!ambientSession'))
 click('transportRecord');w.until(lambda d:val('recording&&promptOn'))
 # Timed mode ends naturally, then Stop overrides the lead-out immediately.
 w.until(lambda d:val('!promptOn&&recording'))
 check('Timed mode also keeps recording at script end',val('recorder.state===\'recording\''))
 click('transportStop');w.until(lambda d:val('!recording'))
 check('Manual Stop can finish lead-out immediately',val('!camStream&&!promptOn'))
 print(json.dumps({'passed':len(checks),'checks':checks}),flush=True)
finally:d.quit()
