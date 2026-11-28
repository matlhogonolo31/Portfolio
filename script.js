(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const storage = {
    get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { showToast('This image is too large to save in this browser. Try a smaller one.'); return false; } }
  };
  let toastTimer;
  function showToast(message) { const toast = $('#toast'); toast.textContent = message; toast.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), 2600); }
  function escapeHtml(value) { return String(value).replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]); }

  // Remember the visitor's preferred theme.
  const root = document.documentElement;
  const themeToggle = $('#themeToggle');
  function setTheme(theme) {
    root.dataset.theme = theme;
    const light = theme === 'light';
    $('.theme-label', themeToggle).textContent = light ? 'Dark mode' : 'Light mode';
    $('.theme-icon', themeToggle).textContent = light ? '☾' : '☼';
    themeToggle.setAttribute('aria-label', `Switch to ${light ? 'dark' : 'light'} mode`);
    $('meta[name="theme-color"]').content = light ? '#f4f5ef' : '#10130f';
  }
  setTheme(storage.get('mm-theme', 'dark'));
  themeToggle.addEventListener('click', () => { const next = root.dataset.theme === 'dark' ? 'light' : 'dark'; setTheme(next); storage.set('mm-theme', next); });

  // Profile photo can be replaced from the page and is kept on this device.
  const profileImage = $('#profileImage');
  const profileUpload = $('#profileUpload');
  const savedProfile = storage.get('mm-profile', null);
  if (savedProfile) profileImage.src = savedProfile;
  $('#editProfile').addEventListener('click', () => profileUpload.click());
  profileUpload.addEventListener('change', () => {
    const file = profileUpload.files[0]; if (!file) return;
    if (file.size > 3 * 1024 * 1024) { showToast('Please choose a profile image under 3 MB.'); profileUpload.value = ''; return; }
    const reader = new FileReader();
    reader.onload = () => { if (storage.set('mm-profile', reader.result)) { profileImage.src = reader.result; profileImage.alt = 'Matlhogonolo Mametse profile portrait'; showToast('Profile image updated on this device.'); } };
    reader.readAsDataURL(file);
  });

  // Project cards and their image previews are editable, with local browser storage.
  const dialog = $('#projectDialog');
  const grid = $('#projectGrid');
  let pendingImage = '';
  let editCard = null;
  function renderProject(project, index) {
    const card = document.createElement('article'); card.className = 'project-slot reveal is-visible';
    const imageStyle = project.image ? `style="background-image:linear-gradient(0deg,rgba(14,18,13,.28),rgba(14,18,13,.04)),url('${project.image}')"` : '';
    card.innerHTML = `<div class="slot-visual" ${imageStyle}><span class="slot-plus">${project.image ? '✦' : '＋'}</span><span class="slot-number mono">PROJECT / ${String(index + 2).padStart(2,'0')}</span><div class="slot-lines"></div></div><div class="slot-copy"><div><span class="slot-status"><i></i> PERSONAL PROJECT</span><h4>${escapeHtml(project.title)}</h4><p>${escapeHtml(project.description)}</p></div><button class="slot-add edit-project" type="button" aria-label="Edit ${escapeHtml(project.title)}">↗</button></div>`;
    const visual = $('.slot-visual', card);
    if (project.image) visual.style.backgroundSize = 'cover';
    $('.edit-project', card).addEventListener('click', () => openProjectDialog(project, card));
    return card;
  }
  function loadProjects() {
    const projects = storage.get('mm-projects', []);
    projects.forEach((project, i) => { const card = renderProject(project, i); card.dataset.savedProject = 'true'; card.dataset.projectIndex = i; grid.append(card); });
  }
  loadProjects();
  function openProjectDialog(project = null, card = null) {
    editCard = card; pendingImage = project?.image || '';
    $('#projectTitle').value = project?.title || '';
    $('#projectDescription').value = project?.description || '';
    $('#projectFileLabel').textContent = project?.image ? 'Image selected · choose another ↗' : 'Choose an image (optional) ↗';
    dialog.showModal();
    $('#projectTitle').focus();
  }
  $('#addProject').addEventListener('click', () => openProjectDialog());
  $$('.slot-add').forEach(button => button.addEventListener('click', () => openProjectDialog()));
  $('#cancelProject').addEventListener('click', () => dialog.close());
  $('#projectImage').addEventListener('change', () => {
    const file = $('#projectImage').files[0]; if (!file) return;
    if (file.size > 3 * 1024 * 1024) { showToast('Please choose a project image under 3 MB.'); $('#projectImage').value = ''; return; }
    const reader = new FileReader(); reader.onload = () => { pendingImage = reader.result; $('#projectFileLabel').textContent = `${file.name} · selected ↗`; }; reader.readAsDataURL(file);
  });
  $('#saveProject').addEventListener('click', () => {
    const title = $('#projectTitle').value.trim(); const description = $('#projectDescription').value.trim();
    if (!title || !description) { showToast('Add a project title and short description first.'); (!title ? $('#projectTitle') : $('#projectDescription')).focus(); return; }
    const projects = storage.get('mm-projects', []);
    const existingIndex = editCard?.dataset.projectIndex;
    const project = { title, description, image: pendingImage };
    if (existingIndex !== undefined) projects[Number(existingIndex)] = project; else projects.push(project);
    if (!storage.set('mm-projects', projects)) return;
    grid.querySelectorAll('[data-saved-project="true"]').forEach(card => card.remove());
    projects.forEach((item, i) => { const card = renderProject(item, i); card.dataset.savedProject = 'true'; card.dataset.projectIndex = i; grid.append(card); });
    dialog.close(); showToast(editCard ? 'Project updated.' : 'Project saved on this device.');
    $('#projectTitle').value = ''; $('#projectDescription').value = ''; $('#projectImage').value = ''; pendingImage = ''; editCard = null;
  });
  dialog.addEventListener('close', () => { editCard = null; });

  // Skill descriptions appear in the quiet status line below the toolkit.
  const skillTip = $('#skillTip');
  $$('.skill-pill').forEach(pill => {
    pill.addEventListener('mouseenter', () => { skillTip.textContent = pill.dataset.tip; skillTip.style.color = 'var(--muted)'; });
    pill.addEventListener('focus', () => { skillTip.textContent = pill.dataset.tip; });
  });
  $$('.skill-pills').forEach(group => group.addEventListener('mouseleave', () => { skillTip.textContent = 'Choose a skill to see how it fits into my toolkit.'; skillTip.style.color = ''; }));

  // Subtle scroll progress and entrance reveals.
  const progress = $('#scrollProgress');
  function updateProgress() { const max = document.documentElement.scrollHeight - innerHeight; progress.style.width = `${max > 0 ? (scrollY / max) * 100 : 0}%`; }
  addEventListener('scroll', updateProgress, { passive: true }); updateProgress();
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); } }), { threshold: .12 });
    $$('.reveal:not(.is-visible)').forEach(element => observer.observe(element));
  } else $$('.reveal').forEach(element => element.classList.add('is-visible'));

  // A restrained pointer tilt gives the featured work some depth on desktop.
  const feature = $('.featured-project');
  if (matchMedia('(hover:hover) and (pointer:fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    feature.addEventListener('mousemove', event => { const rect = feature.getBoundingClientRect(); const x = (event.clientX - rect.left) / rect.width - .5; const y = (event.clientY - rect.top) / rect.height - .5; feature.style.transform = `perspective(1100px) rotateY(${x * 2.4}deg) rotateX(${-y * 2.2}deg)`; });
    feature.addEventListener('mouseleave', () => { feature.style.transform = ''; });
  }
  $('#copyEmail').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText('emkaymametse@gmail.com'); showToast('Email copied to clipboard.'); }
    catch { showToast('Email: emkaymametse@gmail.com'); }
  });
  $('#featuredNote').addEventListener('click', () => showToast('Built with Kotlin, Jetpack Compose, REST APIs, and Git.'));
  $('#year').textContent = new Date().getFullYear();
})();
