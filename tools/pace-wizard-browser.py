import os,time,json,tempfile,pathlib
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
os.environ['SE_OFFLINE']='true'
opt=webdriver.ChromeOptions()
for a in ['--headless=new','--disable-audio-output','--window-size=1366,768','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1']:opt.add_argument(a)
d=webdriver.Chrome(options=opt);w=WebDriverWait(d,25);checks=[]
def val(js):return d.execute_script('return '+js)
def check(name,condition):
 assert condition,name
 checks.append(name);print('PASS',name,flush=True)
def click(id):
 w.until(lambda d:d.find_element(By.ID,id).is_displayed() and d.find_element(By.ID,id).is_enabled());d.find_element(By.ID,id).click()
try:
 d.execute_cdp_cmd('Page.addScriptToEvaluateOnNewDocument',{'source':"localStorage.setItem('bfx_setup_done','1');localStorage.setItem('bfx_production_wizard_seen','1');window.__voiceStarts=0;window.__voiceStops=0;class FakeSR{start(){__voiceStarts++}stop(){__voiceStops++}};window.SpeechRecognition=FakeSR;window.webkitSpeechRecognition=FakeSR;"})
 d.get(os.environ.get('PODCASTER_TEST_URL','http://127.0.0.1:8977/studio.html')+'?web=1&test=1')
 w.until(lambda d:val("!!$('transportRecord')"))
 d.execute_script("window.setStudioTL(false);window.setStudioSection('podcast')")
 click('newProjectBtn');d.find_element(By.CSS_SELECTOR,'[data-project=podcast]').click();click('pwNext');d.find_element(By.CSS_SELECTOR,'[data-start=import-script]').click()
 check('Wizard offers Import my script and waits for a file',val("!$('pwScriptWrap').hidden&&$('pwNext').disabled"))
 with tempfile.TemporaryDirectory() as t:
  file=pathlib.Path(t)/'sample.txt';file.write_text('One two three four five six seven eight nine ten eleven twelve.',encoding='utf-8')
  d.find_element(By.ID,'pwScriptFile').send_keys(str(file));w.until(lambda d:val("$('pwScriptStatus').textContent.startsWith('Loaded:')"))
  check('Wizard reads chosen script before workspace opens',val("!$('pwNext').disabled&&$('productionWizard').classList.contains('open')"))
  click('pwNext');click('pwStart');w.until(lambda d:val("!$('productionWizard').classList.contains('open')"))
  check('Imported script reaches editor and prompter on launch',val("$('script').value.startsWith('One two')&&pWords.length===12"))
  check('Original file remains unchanged',file.read_text(encoding='utf-8').startswith('One two'))
 d.execute_script("window.setStudioTL(false);window.setStudioSection('podcast')")
 click('transportVoiceAdvance');d.switch_to.alert.accept();w.until(lambda d:val('voiceFollowRequested'))
 check('Voice-follow can be armed before recording without starting recognition',val("__voiceStarts===0&&!vadOn&&$('transportSpeechRate').textContent==='Ready'"))
 click('transportRecord');w.until(lambda d:val('slateActive'))
 check('Speech recognition does not start during quiet countdown',val('__voiceStarts===0'))
 w.until(lambda d:val('recording&&vadOn&&promptOn'))
 check('Recognition starts only after recorder starts',val('__voiceStarts===1'))
 d.execute_script("voiceAdvance('one two',false)");check('Current highlighted word is the heard word',val("$('pscroll').querySelector('.cur').textContent.trim().toLowerCase()==='two'"))
 w.until(lambda d:val("$('transportSpeechRate').textContent.includes('WPM')"))
 check('Pace meter displays measured WPM',val("$('transportSpeechMeter').value>0"))
 time.sleep(2.25);check('Pause holds yellow word and shows Paused',val("pIndex===1&&$('transportSpeechRate').textContent==='Paused'"))
 d.execute_script("voiceAdvance('three four five six',false)");check('Fast speech highlights latest recognized word',val("$('pscroll').querySelector('.cur').textContent.trim().toLowerCase()==='six'&&$('transportSpeechMeter').value>0"))
 check('Meter derives differing rates at different speech densities',val("(()=>{const slow=new SpeechTempoMeter(),fast=new SpeechTempoMeter();slow.reset(0);fast.reset(0);slow.note([0,1],2000);fast.note([0,1,2,3],2000);return slow.read(2000).wpm===60&&fast.read(2000).wpm===120;})()"))
 click('transportStop');w.until(lambda d:val('!recording'))
 check('Stop releases speech recognition and mic while preserving armed mode',val('__voiceStops===1&&!camStream&&!vadOn&&voiceFollowRequested'))
 click('transportVoiceAdvance');check('Voice-follow off returns to fixed speed',val("!voiceFollowRequested&&!vadOn&&$('transportSpeechRate').textContent==='Off'"))
 d.set_window_size(390,844);w.until(lambda d:val("$('transportRecord').getBoundingClientRect().height>0"));check('Record, stop and speech meter are present on narrow viewport',val("['transportRecord','transportStop','transportSpeechMeter'].every(id=>$(id).getBoundingClientRect().height>0)"))
 print(json.dumps({'passed':len(checks),'checks':checks}),flush=True)
finally:d.quit()
