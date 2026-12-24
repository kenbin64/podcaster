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
        { id: 'prepared', icon: '📚', title: 'Load a script with assets', detail: 'Open the prepared episode and its bundled graphics.' }
      ]
    },
    movie: {
      section: 'podcast', prompter: true,
      starts: [
        { id: 'director', icon: '🎬', title: 'Film scene by scene', detail: 'Use Director to record multiple takes for each scene.' },
        { id: 'street', icon: '🎤', title: 'Man-on-the-street interview', detail: 'Record each answer as a separate scene or take.' },
        { id: 'manual', icon: '📝', title: 'Prepare a script first', detail: 'Write the questions or scene outline.' }
      ]
    },
    video: {
      section: 'video',
      starts: [
        { id: 'add-assets', icon: '📦', title: 'Add clips, images or audio', detail: 'Open the asset picker for the editing timeline.' },
        { id: 'music-mix', icon: '🎵', title: 'Add a Music Maker mix', detail: 'Open Music Studio, export a mix, then import the WAV here.' },
        { id: 'open-folder', icon: '📁', title: 'Open an existing project', detail: 'Load the whole folder, including its scripts and assets.' }
      ]
    },
    animation: {
      section: 'animation',
      starts: [
        { id: 'add-assets', icon: '🖼️', title: 'Animate my assets', detail: 'Add images, video, text and effects to the timeline.' },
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
  let mode = 'project';
  let selectedFeatures = new Set();
  let lastFocus = null;
  let importedScript = null, scriptReadVersion = 0, importingScript = false;
  const importChoice = {id:'import-script',icon:'📄',title:'Import my script',detail:'Select a TXT, Markdown, Word, HTML or saved Podcaster script.'};
  function projectStarts(){const p=activeProject();return p?.prompter?[importChoice,...p.starts]:p?.starts||[];}
  function scriptReady(){return startKey!=='import-script'||(!!importedScript&&!importingScript);}

  const toolFeatures = [
    { id: 'files', title: 'Files', detail: 'Open, save and organize projects.' },
    { id: 'script', title: 'Script & Prompter', detail: 'Write a script and read it on camera.' },
    { id: 'camera', title: 'Camera & Voice', detail: 'Record from a camera and monitor voice.' },
    { id: 'look', title: 'Studio look', detail: 'Set the visual style, lights and intro.' },
    { id: 'director', title: 'Director & Scenes', detail: 'Manage scenes, takes and delivery.' },
    { id: 'edit', title: 'Editing', detail: 'Trim and arrange recorded media.' },
    { id: 'assets', title: 'Assets', detail: 'Bring in pictures, clips and narration.' },
    { id: 'music', title: 'Music & Score', detail: 'Create music, scores and intro audio.' }
  ];

  function activeProject() { return projects[projectKey]; }
  function activeStart() { return projectStarts().find((s) => s.id === startKey); }

  function open(nextMode = 'project') {
    try { localStorage.setItem('bfx_production_wizard_seen', '1'); } catch (_) {}
    lastFocus = document.activeElement;
    mode = nextMode;
    step = mode === 'admin' ? 3 : 1;
    projectKey = '';
    startKey = '';
    importedScript=null;scriptReadVersion++;importingScript=false;$('pwScriptFile').value='';$('pwScriptStatus').textContent='Select a local script. The original stays unchanged.';
    selectedFeatures = new Set(mode === 'admin' && typeof window.getWorkspaceFeatures === 'function' ? window.getWorkspaceFeatures() : []);
    wizard.classList.add('open');
    wizard.setAttribute('aria-hidden', 'false');
    document.body.classList.add('pw-open');
    render();
    if (mode === 'admin') $('pwFeatureChoices').querySelector('input')?.focus();
    else $('pwTypeChoices').querySelector('button')?.focus();
  }

  function close() {
    scriptReadVersion++;importingScript=false;
    wizard.classList.remove('open');
    wizard.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('pw-open');
    lastFocus?.focus?.();
  }

  function render() {
    const one = $('pwStepOne'), two = $('pwStepTwo'), three = $('pwStepThree');
    one.hidden = step !== 1;
    two.hidden = step !== 2;
    three.hidden = step !== 3;
    $('pwProgressFill').style.width = `${step * 100 / 3}%`;
    $('pwStepLabel').textContent = mode === 'admin' ? 'Admin settings' : `Step ${step} of 3`;
    $('pwBack').hidden = step === 1 || mode === 'admin';
    $('pwNext').hidden = step === 3 || mode === 'admin';
    $('pwStart').hidden = step !== 3;
    $('pwNext').textContent = step === 1 ? 'Continue →' : 'Choose tools →';
    $('pwStart').textContent = mode === 'admin' ? 'Save workspace' : 'Open this workspace →';
    $('pwTitle').textContent = mode === 'admin' ? 'Workspace tools' : step === 1 ? 'What are you making?' : step === 2 ? 'Choose how to start' : 'Choose your tools';
    $('pwSubTitle').textContent = mode === 'admin' ? 'Show only the tools that fit your workflow. You can change this any time.' : step === 1 ? 'Pick a starting point. You can change direction any time.' : step === 2 ? 'The studio will recommend tools for this job. You can adjust them next.' : 'Choose which tool groups to show in this workspace.';
    $('pwNext').disabled = step === 1 ? !projectKey : !startKey || !scriptReady();
    $('pwStart').disabled = mode !== 'admin' && !startKey;
    document.querySelectorAll('#pwTypeChoices [data-project]').forEach((b) => {
      b.classList.toggle('selected', b.dataset.project === projectKey);
      b.setAttribute('aria-pressed', b.dataset.project === projectKey ? 'true' : 'false');
    });
    const phone = !!window.PHONE_MODE || window.matchMedia('(max-width: 760px)').matches;
    $('pwDeviceNote').hidden = !phone;
    if (step === 3) {
      renderFeatureChoices();
      return;
    }
    if (step !== 2) return;

    const p = activeProject();
    const list = $('pwStartChoices');
    list.replaceChildren();
    projectStarts().forEach((choice) => {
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
    $('pwScriptWrap').hidden = selected?.id!=='import-script';
    $('pwTopicWrap').hidden = !selected?.topic;
    $('pwTopic').placeholder = selected?.id?.includes('image') ? 'Describe the image' : selected?.id?.includes('video') ? 'Describe the clip' : 'Add a topic or a short brief';
    $('pwPrompterWrap').hidden = !p?.prompter;
    $('pwCapability').textContent = selected?.note || capabilityFor(selected?.id);
    $('pwStart').disabled = !selected;

    let style = 'marquee';
    try { style = localStorage.getItem('bfx_prompter_style') || 'marquee'; } catch (_) {}
    document.querySelectorAll('[data-prompter]').forEach((b) => b.classList.toggle('selected', b.dataset.prompter === style));
  }

  function renderFeatureChoices() {
    const list = $('pwFeatureChoices');
    list.replaceChildren();
    toolFeatures.forEach((feature) => {
      const label = document.createElement('label');
      label.className = 'pw-feature-option';
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = selectedFeatures.has(feature.id);
      input.addEventListener('change', () => {
        if (input.checked) selectedFeatures.add(feature.id);
        else selectedFeatures.delete(feature.id);
      });
      const copy = document.createElement('span');
      copy.className = 'pw-feature-copy';
      const title = document.createElement('b');
      title.textContent = feature.title;
      const detail = document.createElement('small');
      detail.textContent = feature.detail;
      copy.append(title, detail);
      label.append(input, copy);
      list.appendChild(label);
    });
  }

  function suggestedFeatures(projectId, startId) {
    const suggestions = {
      podcast: ['files', 'script', 'camera', 'look'],
      prerecorded: ['files', 'edit', 'assets'],
      script: ['files', 'script', 'assets'],
      movie: ['files', 'script', 'camera', 'director', 'edit', 'assets']
    };
    const result = new Set(suggestions[projectId] || ['files', 'assets']);
    if (startId === 'prepared') { result.add('script'); result.add('assets'); }
    if (startId === 'music-mix') result.add('music');
    if (startId === 'add-audio') { result.add('assets'); result.add('edit'); }
    return [...result];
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
    if (mode === 'admin') {
      if (typeof window.applyWorkspaceFeatures === 'function') window.applyWorkspaceFeatures([...selectedFeatures]);
      close();
      return;
    }
    const p = activeProject();
    const s = activeStart();
    if (!p || !s || !scriptReady()) return;
    if (s.id==='import-script' && (typeof takes!=='undefined'&&takes.some(t=>t.attempts?.length)) && !window.confirm('Replace the current script? Existing takes may need to be saved first.')) return;
    const topic = $('pwTopic').value.trim();
    if (s.topic && !topic) {
      $('pwTopic').focus();
      $('pwCapability').textContent = 'Add a topic or a short brief before continuing.';
      return;
    }
    applyPrompterChoice();
    if (typeof window.applyWorkspaceFeatures === 'function') window.applyWorkspaceFeatures([...selectedFeatures]);
    showSection(s.id === 'add-audio' ? 'video' : p.section);
    close();

    if (s.id === 'prepared') {
      if (($('script')?.value || '').trim() && !window.confirm('Load the prepared example? This replaces the current script and timeline.')) return;
      reveal('epPick');
      window.setTimeout(() => $('epPick')?.querySelector('button')?.click(), 220);
      return;
    }
    if (s.id === 'import-script') { $('script').value=importedScript.text;buildPrompter();focusAfterOpen('script');return; }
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
  $('workspaceAdminBtn')?.addEventListener('click', () => open('admin'));
  $('pwClose')?.addEventListener('click', close);
  $('pwBack')?.addEventListener('click', () => {
    if (mode === 'admin') return;
    if (step === 3) step = 2;
    else if (step === 2) step = 1;
    render();
    if (step === 1) $('pwTypeChoices').querySelector(`[data-project="${projectKey}"]`)?.focus();
    else $('pwStartChoices').querySelector(`[data-start="${startKey}"]`)?.focus();
  });
  $('pwNext')?.addEventListener('click', () => {
    if (step === 1) {
      if (!projectKey) return;
      step = 2;
      startKey = '';
      render();
      $('pwStartChoices').querySelector('button')?.focus();
      return;
    }
    if (step === 2 && startKey && scriptReady()) {
      selectedFeatures = new Set(suggestedFeatures(projectKey, startKey));
      step = 3;
      render();
      $('pwFeatureChoices').querySelector('input')?.focus();
    }
  });
  $('pwScriptFile')?.addEventListener('change', async e=>{
    const file=e.target.files[0];if(!file)return;
    const version=++scriptReadVersion;importedScript=null;importingScript=true;render();$('pwScriptStatus').textContent='Reading '+file.name+'…';
    try {
      let text;
      if (/\.(bfxproj|json)$/i.test(file.name)) {
        const project=JSON.parse(await file.text());text=project.apps?.podcaster?.settings?.script ?? project.settings?.script;
        if(typeof text!=='string')throw Error('This saved project does not contain a script.');
      } else text=await readScriptFileText(file);
      if(version!==scriptReadVersion)return;
      if(!text?.trim())throw Error('The script is empty.');
      importedScript={name:file.name,text};$('pwScriptStatus').textContent='Loaded: '+file.name+' ('+parseScript(text).words.length+' spoken words). Ready to open.';
    }catch(error){if(version===scriptReadVersion)$('pwScriptStatus').textContent='Could not load script: '+error.message;}
    finally{if(version===scriptReadVersion){importingScript=false;render();}e.target.value='';}
  });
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
