import os,time,json
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.support.ui import WebDriverWait
os.environ['SE_OFFLINE']='true'
opt=webdriver.ChromeOptions()
for a in ['--headless=new','--window-size=1800,1200','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1']:opt.add_argument(a)
d=webdriver.Chrome(options=opt);w=WebDriverWait(d,25)
checks=[]
def check(name,condition):
 assert condition,name
 checks.append(name);print('PASS',name,flush=True)
def val(js):return d.execute_script('return '+js)
def click(id):w.until(lambda d:d.find_element(By.ID,id).is_displayed() and d.find_element(By.ID,id).is_enabled());d.find_element(By.ID,id).click()
def number(id,v,button):
 el=d.find_element(By.ID,id);el.clear();el.send_keys(str(v));click(button)
try:
 d.execute_cdp_cmd('Page.addScriptToEvaluateOnNewDocument',{'source':"localStorage.setItem('bfx_setup_done','1');localStorage.setItem('bfx_production_wizard_seen','1');window.__requests=[];const gum=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=c=>{window.__requests.push(c);return gum(c);};"})
 d.get(os.environ.get('PODCASTER_TEST_URL','http://127.0.0.1:8977/studio.html')+'?web=1&test=1')
 w.until(lambda d:val("!!document.getElementById('transportRecord') && document.getElementById('transportRecord').dataset.phase==='idle'"))
 ids=['transportRecord','transportStop','transportRewind','transportBack','transportForward','transportPlay','transportSeekGo','transportCellGo']
 check('All eight transport buttons exist once',all(len(d.find_elements(By.ID,i))==1 for i in ids))
 d.execute_script("document.getElementById('script').value='{section | Test} Hello, this is a recording test. Read these words slowly and naturally. Keep reading until the Stop button is pressed. We are testing microphone capture and timeline synchronization.';buildPrompter()")
 check('No device requested before Record',val('__requests.length')==0)
 check('Microphone, speaker, meter, replay and download controls present',all(len(d.find_elements(By.ID,i))==1 for i in ['transportMic','transportSpeaker','transportMicLevel','transportTestMic','transportReplay','transportDownload']))
 click('transportRecord')
 w.until(lambda d:val("slateActive && $('transportRecord').dataset.phase==='countdown'"))
 check('Record requests only microphone and begins countdown',val("__requests.length===1 && __requests[0].video===false && $('count').style.display==='flex'"))
 start=val('mtlPlayhead');time.sleep(1.0)
 check('Countdown visible, amber dot, stationary timeline and prompter',val("slateActive && !recording && !promptOn && $('transportRecord').dataset.phase==='countdown'") and val('mtlPlayhead')==start)
 w.until(lambda d:val("ambientSession?.current?.ready===true"))
 w.until(lambda d:val("recording && recorder?.state==='recording' && $('transportRecord').dataset.phase==='recording'"))
 check('Actual start sets red dot and enables marquee',val("promptOn && !$('prompter').classList.contains('hidden') && $('count').style.display==='none' && getComputedStyle($('transportRecord').querySelector('.record-dot')).color==='rgb(255, 32, 32)'"))
 check('Recording uses sampled ambient track',val("recorder.stream.getAudioTracks()[0].id!==camStream.getAudioTracks()[0].id"))
 time.sleep(2.0)
 check('Recording advances timeline and words after zero',val('mtlPlayhead')>start and val('pIndex')>0)
 click('transportStop')
 w.until(lambda d:val("!recording && $('transportRecord').dataset.phase==='idle' && takes.some(t=>t.attempts.some(a=>a.blob?.size>2000))"))
 check('Stop ends actual capture, resets red dot, pauses words',val("!promptOn && takes.flatMap(t=>t.attempts).at(-1).blob.size>2000 && ambientSession===null"))
 size=val('takes.flatMap(t=>t.attempts).at(-1).blob.size')
 w.until(lambda d:val("takes.flatMap(t=>t.attempts).at(-1).audioVerified===true"))
 check('Captured audio decoded and contains non-silent sample data',val("!!mtlAudioBuf[takes.flatMap(t=>t.attempts).at(-1).assetKey]"))
 check('Microphone input and speaker choices populated',val("$('transportMic').options.length>0 && $('transportSpeaker').options.length>0"))
 check('Replay and Download are enabled',val("!$('transportReplay').disabled && !$('transportDownload').disabled"))
 if os.environ.get('PODCASTER_EXPECT_SAVE')=='1':
  w.until(lambda d:val("!!takes.flatMap(t=>t.attempts).at(-1).savedPath"))
  path=val("takes.flatMap(t=>t.attempts).at(-1).savedPath")
  check('Recorded file persisted on disk',os.path.isfile(path) and os.path.getsize(path)==size)
 click('transportReplay')
 check('Replay uses audible capture',val("!!$('takePlayer').src && !$('takePlayer').muted"))
 click('transportStop')
 click('transportRecord');w.until(lambda d:val('slateActive'));before=val('mtlPlayhead');click('transportStop');time.sleep(.4)
 check('Stop cancels countdown without making another take',val("!slateActive&&!recording&&!promptOn&&takes.flatMap(t=>t.attempts).at(-1).blob.size")==size and val('mtlPlayhead')==before)
 click('transportRewind');check('Rewind returns to frame zero',val('mtlPlayhead')==0)
 click('transportForward');check('Forward jumps 5 seconds / 150 frames',val('mtlPlayhead')==150)
 click('transportBack');check('Back jumps 5 seconds',val('mtlPlayhead')==0)
 number('transportSeekTime','0:03','transportSeekGo');check('Go to time seeks to 3 seconds',val('mtlPlayhead')==90)
 number('transportCell','42','transportCellGo');check('Go to cell seeks to exact frame 42',val('mtlPlayhead')==42)
 number('transportCell','-2','transportCellGo');check('Invalid negative cell stays at previous frame',val('mtlPlayhead')==42 and val("document.getElementById('transportCell').getAttribute('aria-invalid')")=='true')
 el=d.find_element(By.ID,'transportCell');el.clear();el.send_keys('60',Keys.ENTER);check('Enter key submits cell input',val('mtlPlayhead')==60)
 click('transportRewind');click('transportPlay');w.until(lambda d:val('mtlPlaying'));time.sleep(.8);check('Play advances the media timeline',val('mtlPlayhead')>0);click('transportStop');w.until(lambda d:val('!mtlPlaying'));f=val('mtlPlayhead');time.sleep(.4);check('Stop halts playback at current frame',val('mtlPlayhead')==f)
 print(json.dumps({'passed':len(checks),'recordingBytes':size,'checks':checks}),flush=True)
finally:d.quit()
