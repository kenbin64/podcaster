(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const wizard = $('productionWizard');
  if (!wizard) return;

  const projects = {
    podcast: {
      section: 'podcast', prompter: true,
      starts: [
        { id: 'manual', icon: '📝', title: 'Write or paste a script', detail: 'Open the script editor and teleprompter.' },
        { id: 'ai-script', icon: '✨', title: 'Draft with local AI', detail: 'Give it a topic; review and edit the draft.', topic: true, note: 'Script AI uses Ollama running on this computer. No camera starts until you enable it.' },
        { id: 'prepared', icon: '📚', title: 'Use a prepared script + assets', detail: 'Load the demo episode with its graphics already connected.' },
        { id: 'record', icon: '●', title: 'Record without a script', detail: 'Open camera controls and record a free-form take.' }
      ]
    },
    prerecorded: {
      section: 'podcast',
      starts: [
        { id: 'open-video', icon: '🎞️', title: 'Open a prerecorded video', detail: 'Load one clip into the podcast recording and edit view.' },
        { id: 'add-audio', icon: '🎧', title: 'Add podcast audio', detail: 'Import an audio file onto the media timeline.' },
        { id: 'open-folder', icon: '📁', title: 'Open a project folder', detail: 'Load a script and its bundled pictures and graphics.' },
        { id: 'prepared', icon: '📚', title: 'Try the prepared example', detail: 'Open the sample script with its linked visual assets.' }
      ]
    },
    script: {
      section: 'podcast', prompter: true,
      starts: [
        { id: 'manual', icon: '✍️', title: 'Write it myself', detail: 'Open the script editor. Current text stays in place.' },
        { id: 'ai-script', icon: '✨', title: 'AI-assisted first draft', detail: 'Describe the topic and get an editable script.', topic: true, note: 'Script AI uses Ollama running on this computer.' },
        { id: 'hybrid-script', icon: '🧩', title: 'Develop my notes with AI', detail: 'Turn your outline into a timed script.', topic: true, note: 'Add a topic or notes. This uses Ollama running on this computer.' },
        { id: 'prepared', icon: '📚', title: 'Load a script with assets', detail: 'Open the prepared episode and its bundled graphics.' }
      ]
    },
    movie: {
      section: 'podcast', prompter: true,
      starts: [
        { id: 'director', icon: '🎬', title: 'Film scene by scene', detail: 'Use Director to record multiple takes for each scene.' },
        { id: 'street', icon: '🎤', title: 'Man-on-the-street interview', detail: 'Record each answer as a separate scene or take.' },
        { id: 'manual', icon: '📝', title: 'Prepare a script first', detail: 'Write the questions or scene outline.' },
        { id: 'ai-script', icon: '✨', title: 'Draft questions with local AI', detail: 'Describe the interview and review the draft.', topic: true, note: 'Script AI uses Ollama running on this computer.' }
      ]
    },
    video: {
      section: 'video',
      starts: [
        { id: 'add-assets', icon: '📦', title: 'Add clips, images or audio', detail: 'Open the asset picker for the editing timeline.' },
        { id: 'ai-production', icon: '🤖', title: 'Plan a video with AI', detail: 'Draft a script, scenes and title cards from a brief.', topic: true, note: 'Uses a local model when available; without one, the app builds an editable scene scaffold.' },
        { id: 'music-mix', icon: '🎵', title: 'Add a Music Maker mix', detail: 'Open Music Studio, export a mix, then import the WAV here.' },
        { id: 'open-folder', icon: '📁', title: 'Open an existing project', detail: 'Load the whole folder, including its scripts and assets.' }
      ]
    },
    animation: {
      section: 'animation',
      starts: [
        { id: 'add-assets', icon: '🖼️', title: 'Animate my assets', detail: 'Add images, video, text and effects to the timeline.' },
        { id: 'ai-image', icon: '🎨', title: 'Make an AI image', detail: 'Describe a visual to generate locally.', topic: true, note: 'Image generation needs Automatic1111 or Forge running locally.' },
        { id: 'ai-video', icon: '🎞️', title: 'Make an AI video clip', detail: 'Create a Blender animation locally or use an optional hosted video model.', topic: true, note: 'Blender renders stay on this PC. A local image model can create artwork first. Runway needs a key and confirms the estimated cost before sending.' },
        { id: 'prepared', icon: '📚', title: 'Explore a prepared project', detail: 'Load the example script and visual assets.' }
      ]
    },
    '3d': {
      section: '3d',
      starts: [
        { id: 'add-assets', icon: '🧊', title: 'Import 3D models', detail: 'Choose GLB/glTF models and other scene assets.' },
        { id: 'open-folder', icon: '📁', title: 'Open a 3D project folder', detail: 'Load a saved project and its linked resources.' }
      ]
    }
  };

  let projectKey = '';
  let startKey = '';
  let step = 1;
  let lastFocus = null;

  function activeProject() { return projects[projectKey]; }
  function activeStart() { return (activeProject()?.starts || []).find((s) => s.id === startKey); }

  function open() {
    try { localStorage.setItem('bfx_production_wizard_seen', '1'); } catch (_) {}
    lastFocus = document.activeElement;
    step = 1;
    projectKey = '';
    startKey = '';
    wizard.classList.add('open');
    wizard.setAttribute('aria-hidden', 'false');
    document.body.classList.add('pw-open');
    render();
    $('pwTypeChoices').querySelector('button')?.focus();
  }

  function close() {
    wizard.classList.remove('open');
    wizard.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('pw-open');
    lastFocus?.focus?.();
  }

  function render() {
    const one = $('pwStepOne'), two = $('pwStepTwo');
    one.hidden = step !== 1;
    two.hidden = step !== 2;
    $('pwProgressFill').style.width = step === 1 ? '50%' : '100%';
    $('pwStepLabel').textContent = `Step ${step} of 2`;
    $('pwBack').hidden = step === 1;
    $('pwNext').hidden = step !== 1;
    $('pwStart').hidden = step !== 2;
    $('pwTitle').textContent = step === 1 ? 'What are you making?' : 'Choose how to start';
    $('pwSubTitle').textContent = step === 1 ? 'Pick a starting point. You can change direction any time.' : 'The studio will open the tools for this job.';
    $('pwNext').disabled = !projectKey;
    $('pwStart').disabled = !startKey;
    document.querySelectorAll('#pwTypeChoices [data-project]').forEach((b) => {
      b.classList.toggle('selected', b.dataset.project === projectKey);
      b.setAttribute('aria-pressed', b.dataset.project === projectKey ? 'true' : 'false');
    });
    const phone = !!window.PHONE_MODE || window.matchMedia('(max-width: 760px)').matches;
    $('pwDeviceNote').hidden = !phone;
    document.querySelectorAll('#pwTypeChoices [data-project="animation"], #pwTypeChoices [data-project="3d"]').forEach((b) => {
      b.disabled = phone;
      b.title = phone ? 'Open the desktop studio to use animation and 3D editing.' : '';
    });
    if (step !== 2) return;

    const p = activeProject();
    const list = $('pwStartChoices');
    list.replaceChildren();
    (p?.starts || []).forEach((choice) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pw-choice';
      b.dataset.start = choice.id;
      b.setAttribute('aria-pressed', choice.id === startKey ? 'true' : 'false');
      if (choice.id === startKey) b.classList.add('selected');
      const icon = document.createElement('span'); icon.textContent = choice.icon;
      const title = document.createElement('b'); title.textContent = choice.title;
      const detail = document.createElement('small'); detail.textContent = choice.detail;
      b.append(icon, title, detail);
      b.addEventListener('click', () => { startKey = choice.id; render(); });
      list.appendChild(b);
    });
    const selected = activeStart();
    $('pwTopicWrap').hidden = !selected?.topic;
    $('pwTopic').placeholder = selected?.id?.includes('image') ? 'Describe the image' : selected?.id?.includes('video') ? 'Describe the clip' : 'Add a topic or a short brief';
    $('pwPrompterWrap').hidden = !p?.prompter;
    $('pwCapability').textContent = selected?.note || capabilityFor(selected?.id);
    $('pwStart').disabled = !selected;

    let style = 'marquee';
    try { style = localStorage.getItem('bfx_prompter_style') || 'marquee'; } catch (_) {}
    document.querySelectorAll('[data-prompter]').forEach((b) => b.classList.toggle('selected', b.dataset.prompter === style));
  }

  function capabilityFor(id) {
    if (id === 'prepared') return 'This prepared episode includes its cue script and graphics. The example is copied from the app’s project folder.';
    if (id === 'music-mix') return 'Music Maker exports a finished mix. Import that audio file on the media timeline to use it in your video.';
    if (id === 'street') return 'This opens the existing take-based camera tools. It does not automatically identify speakers or switch camera angles.';
    if (id === 'director') return 'Use the current device camera: phone layout is automatic on a phone, and desktop uses the webcam you select.';
    if (id === 'add-assets') return projectKey === '3d' ? 'The asset picker accepts GLB and glTF models, as well as other timeline media.' : 'You can add video, images and audio. Export a finished score from Music Studio and import it as an audio asset.';
    if (id === 'open-video') return 'Choose one recorded clip. The studio opens it in the prerecorded-video workflow.';
    if (id === 'add-audio') return 'The audio file is added to the project timeline; you can combine it with video and titles there.';
    return '';
  }

  function showSection(section) {
    if (typeof window.setStudioTL === 'function') window.setStudioTL(false);
    if (typeof window.setStudioSection === 'function') window.setStudioSection(section);
  }

  function focusAfterOpen(id) {
    window.setTimeout(() => {
      const el = $(id);
      reveal(id);
      el?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
      el?.focus?.();
    }, 180);
  }

  function reveal(id) {
    const el = $(id);
    el?.closest('.panel.collapsed')?.classList.remove('collapsed');
    return el;
  }

  function restoreProjectStart() {
    const input = $('mtlFile');
    const direct = $('mtlDirect');
    if (!input || !direct) return input?.click();
    const old = direct.checked;
    direct.checked = true;
    const restore = () => { direct.checked = old; input.removeEventListener('change', restore); input.removeEventListener('cancel', restore); };
    input.addEventListener('change', restore, { once: true });
    input.addEventListener('cancel', restore, { once: true });
    input.click();
  }

  function applyPrompterChoice() {
    const selected = document.querySelector('[data-prompter].selected');
    if (selected && typeof window.setPrompterStyle === 'function') window.setPrompterStyle(selected.dataset.prompter);
  }

  function launch() {
    const p = activeProject();
    const s = activeStart();
    if (!p || !s) return;
    const topic = $('pwTopic').value.trim();
    if (s.topic && !topic) {
      $('pwTopic').focus();
      $('pwCapability').textContent = 'Add a topic or a short brief before continuing.';
      return;
    }
    applyPrompterChoice();
    showSection(s.id === 'add-audio' ? 'video' : p.section);
    close();

    if (['ai-script', 'hybrid-script'].includes(s.id)) {
      if ($('scriptTopic')) $('scriptTopic').value = topic;
      focusAfterOpen(s.id === 'ai-script' ? 'genAI' : 'genHybrid');
      return;
    }
    if (s.id === 'ai-production') {
      $('mtlAiBrief').value = topic;
      focusAfterOpen('mtlAiGo');
      return;
    }
    if (s.id === 'ai-image') {
      $('imgPrompt').value = topic;
      focusAfterOpen('imgGen');
      return;
    }
    if (s.id === 'ai-video') {
      $('vidPrompt').value = topic;
      focusAfterOpen('vidGen');
      return;
    }
    if (s.id === 'prepared') {
      if (($('script')?.value || '').trim() && !window.confirm('Load the prepared example? This replaces the current script and timeline.')) return;
      reveal('epPick');
      window.setTimeout(() => $('epPick')?.querySelector('button')?.click(), 220);
      return;
    }
    if (s.id === 'manual') { focusAfterOpen('script'); return; }
    if (s.id === 'record') { focusAfterOpen('startCam'); return; }
    if (s.id === 'director') { focusAfterOpen('directorBtn'); return; }
    if (s.id === 'street') { focusAfterOpen('startCam'); return; }
    if (s.id === 'open-video') { reveal('preBtn')?.click(); focusAfterOpen('preBtn'); return; }
    if (s.id === 'open-folder') { reveal('linkFolder')?.click(); focusAfterOpen('linkFolder'); return; }
    if (s.id === 'add-audio' || s.id === 'add-assets') { restoreProjectStart(); focusAfterOpen('mtlFile'); return; }
    if (s.id === 'music-mix') { $('mtlMusicDaw')?.click(); focusAfterOpen('mtlMusicDaw'); return; }
    focusAfterOpen('mediaTL');
  }

  $('newProjectBtn')?.addEventListener('click', open);
  $('pwClose')?.addEventListener('click', close);
  $('pwBack')?.addEventListener('click', () => { step = 1; render(); $('pwTypeChoices').querySelector(`[data-project="${projectKey}"]`)?.focus(); });
  $('pwNext')?.addEventListener('click', () => { if (!projectKey) return; step = 2; startKey = ''; render(); $('pwStartChoices').querySelector('button')?.focus(); });
  $('pwStart')?.addEventListener('click', launch);
  $('pwTypeChoices')?.addEventListener('click', (e) => {
    const button = e.target.closest('[data-project]');
    if (!button) return;
    projectKey = button.dataset.project;
    startKey = '';
    $('pwTopic').value = '';
    render();
  });
  document.querySelectorAll('[data-prompter]').forEach((button) => button.addEventListener('click', () => {
    document.querySelectorAll('[data-prompter]').forEach((b) => b.classList.toggle('selected', b === button));
    if (typeof window.setPrompterStyle === 'function') window.setPrompterStyle(button.dataset.prompter);
  }));
  wizard.addEventListener('click', (e) => { if (e.target === wizard) close(); });
  document.addEventListener('keydown', (e) => {
    if (!wizard.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') {
      const items = [...wizard.querySelectorAll('button:not([disabled]):not([hidden]), input:not([disabled]), select:not([disabled])')].filter((el) => !el.closest('[hidden]'));
      if (!items.length) return;
      if (e.shiftKey && document.activeElement === items[0]) { e.preventDefault(); items.at(-1).focus(); }
      else if (!e.shiftKey && document.activeElement === items.at(-1)) { e.preventDefault(); items[0].focus(); }
    }
  });

  function openForFirstProject() {
    try {
      if (localStorage.getItem('bfx_production_wizard_seen') === '1') return;
      localStorage.setItem('bfx_production_wizard_seen', '1');
      open();
    } catch (_) { open(); }
  }
  try {
    if (localStorage.getItem('bfx_production_wizard_seen') !== '1') {
      if (localStorage.getItem('bfx_setup_done') === '1') {
        window.setTimeout(openForFirstProject, 700);
      } else {
        ['setupDone', 'setupSkip'].forEach((id) => $(id)?.addEventListener('click', () => window.setTimeout(openForFirstProject, 250), { once: true }));
      }
    }
  } catch (_) {}
})();
