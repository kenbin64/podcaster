(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const dialog = $('podcastSetup');
  if (!dialog || !window.PodcastRecorder) return;

  const input = $('podcastAudioInput');
  const meter = $('podcastSetupMeter');
  const meterFill = $('podcastSetupMeterFill');
  const levelText = $('podcastTestLevel');
  const steps = [...dialog.querySelectorAll('[data-podcast-step]')];
  let sourceType = 'usb-mic';
  let testStream = null;
  let testContext = null;
  let testAnalyser = null;
  let testSource = null;
  let muteGain = null;
  let animationFrame = 0;
  let signalDetected = false;

  function showStep(name) {
    steps.forEach(step => { step.hidden = step.dataset.podcastStep !== name; });
  }

  function selectedLabel() {
    return input.selectedOptions[0]?.textContent || 'selected audio input';
  }

  async function refreshInputs() {
    const previous = input.value;
    input.innerHTML = '<option value="">Looking for inputs…</option>';
    if (!navigator.mediaDevices?.enumerateDevices) {
      input.innerHTML = '<option value="">Audio input list unavailable</option>';
      $('podcastInputStatus').textContent = 'Open this page in Chrome or Edge over localhost or HTTPS to use audio inputs.';
      return;
    }
    try {
      const devices = (await navigator.mediaDevices.enumerateDevices()).filter(device => device.kind === 'audioinput');
      input.replaceChildren();
      if (!devices.length) {
        input.add(new Option('No audio inputs found', ''));
        $('podcastInputStatus').textContent = 'Connect and power on your microphone or audio interface, then choose Refresh.';
        return;
      }
      devices.forEach((device, index) => input.add(new Option(device.label || `Audio input ${index + 1} (name shown after access)`, device.deviceId)));
      const focusrite = devices.find(device => /focusrite|scarlett/i.test(device.label));
      const preferred = focusrite && (sourceType === 'interface-mic' || sourceType === 'line') ? focusrite.deviceId : previous;
      if (preferred && [...input.options].some(option => option.value === preferred)) input.value = preferred;
      if (!$('podcastInputStatus').textContent || $('podcastInputStatus').textContent === 'Select your input, then test it while speaking or playing.') {
        $('podcastInputStatus').textContent = devices.some(device => device.label)
          ? 'Choose the input your microphone or instrument is connected to, then test it.'
          : 'Device names may be hidden until access is allowed. Select an input and test it to reveal its name.';
      }
    } catch (error) {
      input.innerHTML = '<option value="">Could not list inputs</option>';
      $('podcastInputStatus').textContent = `Could not list audio inputs: ${error.message || 'browser error'}`;
    }
  }

  async function stopTest() {
    if (animationFrame) cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    [testSource, testAnalyser, muteGain].forEach(node => { if (node) { try { node.disconnect(); } catch (_) {} } });
    testSource = testAnalyser = muteGain = null;
    if (testStream) testStream.getTracks().forEach(track => track.stop());
    testStream = null;
    if (testContext && testContext.state !== 'closed') { try { await testContext.close(); } catch (_) {} }
    testContext = null;
    $('podcastStopTest').hidden = true;
    meterFill.style.width = '0%';
    meter.setAttribute('aria-valuenow', '0');
    levelText.textContent = 'Not tested yet';
  }

  async function testInput() {
    await stopTest();
    signalDetected = false;
    $('podcastInputNext').disabled = true;
    $('podcastTroubleshoot').hidden = true;
    if (!input.value) {
      $('podcastInputStatus').textContent = 'Choose an audio input first.';
      return;
    }
    $('podcastInputStatus').textContent = 'Allow access, then speak or play so we can check the level.';
    try {
      const useVoiceProcessing = sourceType === 'usb-mic';
      testStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          deviceId: { exact: input.value },
          echoCancellation: useVoiceProcessing,
          noiseSuppression: useVoiceProcessing,
          autoGainControl: useVoiceProcessing,
        },
      });
      const deviceId = input.value;
      await refreshInputs();
      if ([...input.options].some(option => option.value === deviceId)) input.value = deviceId;
      testContext = new (window.AudioContext || window.webkitAudioContext)();
      await testContext.resume();
      testSource = testContext.createMediaStreamSource(testStream);
      testAnalyser = testContext.createAnalyser();
      testAnalyser.fftSize = 1024;
      muteGain = testContext.createGain();
      muteGain.gain.value = 0;
      testSource.connect(testAnalyser);
      testAnalyser.connect(muteGain);
      muteGain.connect(testContext.destination);
      const samples = new Float32Array(testAnalyser.fftSize);
      $('podcastStopTest').hidden = false;
      $('podcastInputStatus').textContent = 'Listening to ' + selectedLabel() + '. Speak at your normal volume.';
      const update = () => {
        if (!testAnalyser) return;
        testAnalyser.getFloatTimeDomainData(samples);
        let sum = 0;
        for (const sample of samples) sum += sample * sample;
        const rms = Math.sqrt(sum / samples.length);
        const db = rms > 0.00001 ? 20 * Math.log10(rms) : -100;
        const percent = Math.max(0, Math.min(100, (db + 66) * 100 / 60));
        meterFill.style.width = `${percent}%`;
        meter.setAttribute('aria-valuenow', String(Math.round(percent)));
        levelText.textContent = `${db.toFixed(0)} dBFS`;
        if (rms > 0.0018) {
          signalDetected = true;
          $('podcastInputNext').disabled = false;
          $('podcastInputStatus').textContent = 'Level detected. If the meter rises when you speak or play, this is the right input.';
        }
        animationFrame = requestAnimationFrame(update);
      };
      update();
    } catch (error) {
      await stopTest();
      const message = error.name === 'NotAllowedError'
        ? 'Allow audio access for this page, then try the input test again.'
        : error.name === 'NotFoundError' || error.name === 'OverconstrainedError'
          ? 'That input is no longer connected. Refresh the list and choose another.'
          : `Could not open the selected input: ${error.message || 'browser error'}`;
      $('podcastInputStatus').textContent = message;
      $('podcastTroubleshoot').hidden = false;
      $('podcastTroubleshoot').textContent = sourceType === 'line'
        ? 'Check that the instrument or line cable is connected to the audio interface, and raise its input gain gradually.'
        : 'If using a Focusrite, make sure the mic is connected to the interface and the interface is connected to the computer by USB. Choose its audio input, not its MIDI device.';
    }
  }

  function openInputStep(type) {
    sourceType = type;
    dialog.querySelectorAll('[data-podcast-source]').forEach(card => card.setAttribute('aria-pressed', String(card.dataset.podcastSource === type)));
    $('podcastInputHelp').textContent = type === 'line'
      ? 'Choose the interface input connected to your instrument or line source. Music Studio-style interfaces may call this Input 1.'
      : type === 'interface-mic'
        ? 'Choose the interface your microphone is plugged into. The original interface sound is kept without automatic noise reduction.'
        : 'Choose your USB microphone. Voice cleanup is enabled to reduce room noise and echoes.';
    $('podcastInputStatus').textContent = 'Select your input, then test it while speaking or playing.';
    $('podcastTroubleshoot').hidden = true;
    $('podcastInputNext').disabled = true;
    showStep('input');
    refreshInputs();
  }

  $('armBtn').addEventListener('click', () => {
    if (!dialog.open) {
      showStep('source');
      dialog.showModal();
    }
  });
  $('podcastSetupClose').addEventListener('click', () => dialog.close());
  dialog.querySelectorAll('[data-podcast-source]').forEach(card => card.addEventListener('click', () => openInputStep(card.dataset.podcastSource)));
  dialog.querySelectorAll('[data-podcast-back]').forEach(button => button.addEventListener('click', async () => {
    await stopTest();
    signalDetected = false;
    $('podcastInputNext').disabled = true;
    showStep(button.dataset.podcastBack);
  }));
  $('podcastRefreshInputs').addEventListener('click', refreshInputs);
  $('podcastAudioInput').addEventListener('change', async () => {
    await stopTest();
    signalDetected = false;
    $('podcastInputNext').disabled = true;
    $('podcastInputStatus').textContent = 'Input changed. Test it before continuing.';
  });
  $('podcastTestInput').addEventListener('click', testInput);
  $('podcastStopTest').addEventListener('click', async () => { await stopTest(); $('podcastInputStatus').textContent = 'Input test stopped. Test again when ready.'; });
  $('podcastInputNext').addEventListener('click', () => {
    if (!signalDetected) return;
    $('podcastReadySummary').textContent = `Recording from ${selectedLabel()}. The input level check passed.`;
    showStep('ready');
  });
  $('podcastStartRecording').addEventListener('click', async () => {
    if (!testStream || !signalDetected) return;
    const activeStream = testStream;
    const activeLabel = selectedLabel();
    testStream = null;
    if (animationFrame) cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    if (testSource) { try { testSource.disconnect(); } catch (_) {} }
    if (testAnalyser) { try { testAnalyser.disconnect(); } catch (_) {} }
    if (muteGain) { try { muteGain.disconnect(); } catch (_) {} }
    testSource = testAnalyser = muteGain = null;
    if (testContext && testContext.state !== 'closed') { try { await testContext.close(); } catch (_) {} }
    testContext = null;
    dialog.close();
    window.PodcastRecorder.useInput(activeStream, activeLabel);
    window.PodcastRecorder.startRecording();
  });
  dialog.addEventListener('cancel', stopTest);
  dialog.addEventListener('close', stopTest);
  window.PodcastSetup = { open: () => { if (!dialog.open) { showStep('source'); dialog.showModal(); } } };
})();
