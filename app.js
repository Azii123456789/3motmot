(() => {
  const get = id => document.getElementById(id);
  const chapters = [...document.querySelectorAll('.chapter')];
  const labels = ['Opening', 'Our Love Story', 'Our Precious Memories', 'Our Little Movie', 'A Letter From My Heart', 'Final Surprise'];
  const state = window.LOVE_STORY;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const player = get('movie-player');
  player.addEventListener('volumechange', () => {
    if (!player.muted) player.muted = true;
  });
  const lightbox = get('lightbox');
  let chapter = 0;
  let openingTimer;
  let photoIndex = 0;
  let photoTrigger;
  let slideshowTimer;
  let photos = [];

  function element(tag, className, value) {
    const item = document.createElement(tag);
    if (className) item.className = className;
    if (value) item.textContent = value;
    return item;
  }

  const chapterButtons = labels.map((label, index) => {
    const button = element('button');
    button.type = 'button';
    button.title = label;
    button.setAttribute('aria-label', label);
    button.addEventListener('click', () => showChapter(index));
    get('chapter-dots').append(button);
    return button;
  });

  function showChapter(index, { updateHash = true, focus = true } = {}) {
    if (index < 0 || index >= chapters.length) return;
    clearTimeout(openingTimer);
    get('open-heart').disabled = false;
    chapters[0].classList.remove('is-opening');
    if (chapter === 3 && index !== 3) player.pause();
    chapter = index;
    chapters.forEach((section, current) => {
      section.hidden = current !== index;
      chapterButtons[current].removeAttribute('aria-current');
    });
    chapterButtons[index].setAttribute('aria-current', 'step');
    get('previous').disabled = index === 0;
    get('next').disabled = index === chapters.length - 1;
    get('chapter-count').textContent = (index + 1) + ' / ' + chapters.length + ' · ' + labels[index];
    const hash = '#' + chapters[index].id;
    if (updateHash && location.hash !== hash) history.pushState(null, '', hash);
    if (focus) {
      chapters[index].querySelector('h1,h2').focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }

  function loadHash(focus) {
    if (location.hash === '#reasons') history.replaceState(null, '', '#surprise');
    const index = chapters.findIndex(section => '#' + section.id === location.hash);
    showChapter(Math.max(0, index), { updateHash: false, focus });
  }

  function turnCard(front, body) {
    const button = element('button', 'flip');
    const closed = element('span', 'flip-face flip-front');
    const open = element('span', 'flip-face flip-back');
    button.type = 'button';
    button.setAttribute('aria-pressed', 'false');
    closed.append(element('strong', '', front));
    open.append(element('strong', '', front), element('span', '', body));
    open.setAttribute('aria-hidden', 'true');
    button.append(closed, open);
    const flip = revealed => {
      button.setAttribute('aria-pressed', String(revealed));
      closed.setAttribute('aria-hidden', String(revealed));
      open.setAttribute('aria-hidden', String(!revealed));
    };
    button.addEventListener('click', () => flip(button.getAttribute('aria-pressed') === 'false'));
    return button;
  }

  state.months.forEach(([title, note]) => get('story-cards').append(turnCard(title, note)));
  state.letter.forEach((paragraph, index) => {
    const line = element('p', '', paragraph);
    line.style.setProperty('--order', index);
    get('love-letter').append(line);
  });

  get('open-heart').addEventListener('click', () => {
    get('open-heart').disabled = true;
    chapters[0].classList.add('is-opening');
    openingTimer = setTimeout(() => showChapter(1), reduceMotion.matches ? 0 : 760);
  });
  get('previous').addEventListener('click', () => showChapter(chapter - 1));
  get('next').addEventListener('click', () => showChapter(chapter + 1));
  document.querySelector('[data-go]').addEventListener('click', () => showChapter(0));
  window.addEventListener('hashchange', () => loadHash(true));

  function displayPhoto(index) {
    photoIndex = (index + photos.length) % photos.length;
    const photo = photos[photoIndex];
    const image = get('full-photo');
    image.src = photo.src;
    image.alt = photo.title;
    get('photo-caption').textContent = photo.title + ' · ' + (photoIndex + 1) + ' / ' + photos.length;
    if (!reduceMotion.matches) image.animate([{opacity: 0.4}, {opacity: 1}], 350);
  }

  function setSlideshow(playing) {
    clearInterval(slideshowTimer);
    slideshowTimer = playing ? setInterval(() => displayPhoto(photoIndex + 1), 3300) : undefined;
    get('toggle-slideshow').textContent = playing ? 'Pause slideshow' : 'Play slideshow';
  }

  function openAlbum(index, trigger, autoplay = false) {
    photoTrigger = trigger;
    displayPhoto(index);
    lightbox.showModal();
    document.documentElement.style.overflow = 'hidden';
    get('close-photo').focus();
    setSlideshow(autoplay && photos.length > 1);
  }

  function memoryCard(photo, index) {
    const card = element('button', 'polaroid');
    const image = element('img');
    const frame = element('span', 'photo-space');
    card.type = 'button';
    image.loading = 'lazy';
    image.decoding = 'async';
    image.alt = '';
    image.src = photo.src;
    frame.append(image);
    card.append(frame, element('span', 'polaroid-caption', photo.title));
    card.addEventListener('click', () => openAlbum(index, card));
    return card;
  }

  function addPhotos(items) {
    photos = items;
    const album = get('photo-grid');
    const highlights = get('story-photos');
    album.replaceChildren();
    highlights.replaceChildren();
    highlights.hidden = get('album-actions').hidden = !items.length;
    get('start-slideshow').textContent = items.length > 1 ? 'Play slideshow' : 'Open photo';
    get('photo-total').textContent = items.length + (items.length === 1 ? ' photo' : ' photos');
    if (items.length) {
      album.append(...items.map((photo, index) => memoryCard(photo, index)));
      const picks = [...new Set([0, Math.floor(items.length / 2), items.length - 1])];
      highlights.append(...picks.map(index => memoryCard(items[index], index)));
    } else {
      for (let index = 0; index < 3; index += 1) {
        const card = element('figure', 'polaroid');
        card.append(element('span', 'photo-space'), element('figcaption', 'polaroid-caption', 'A space for us'));
        album.append(card);
      }
    }
    get('previous-photo').hidden = get('next-photo').hidden = get('toggle-slideshow').hidden = items.length < 2;
  }

  get('start-slideshow').addEventListener('click', event => openAlbum(0, event.currentTarget, true));
  get('toggle-slideshow').addEventListener('click', () => setSlideshow(!slideshowTimer));
  get('previous-photo').addEventListener('click', () => displayPhoto(photoIndex - 1));
  get('next-photo').addEventListener('click', () => displayPhoto(photoIndex + 1));
  get('close-photo').addEventListener('click', () => lightbox.close());
  lightbox.addEventListener('click', event => { if (event.target === lightbox) lightbox.close(); });
  lightbox.addEventListener('close', () => {
    if (lightbox.open) return;
    setSlideshow(false);
    document.documentElement.style.overflow = '';
    photoTrigger?.focus();
  });

  function addVideos(items) {
    const choices = get('movie-choices');
    choices.replaceChildren();
    if (!items.length) return;
    function selectVideo(index) {
      player.src = items[index].src;
      player.setAttribute('aria-label', items[index].title);
      get('movie-note').textContent = items[index].title;
      get('movie-note').hidden = false;
      [...choices.children].forEach((choice, position) => choice.setAttribute('aria-pressed', String(position === index)));
      player.hidden = false;
      get('movie-empty').hidden = true;
    }
    items.forEach((video, index) => {
      const choice = element('button', 'secondary', video.title);
      choice.type = 'button';
      choice.addEventListener('click', () => selectVideo(index));
      choices.append(choice);
    });
    choices.hidden = items.length === 1;
    selectVideo(0);
  }


  document.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || event.altKey || event.ctrlKey || event.metaKey
      || event.target.closest?.('video, audio, input, textarea, select')) return;
    const step = event.key === 'ArrowLeft' ? -1 : 1;
    if (lightbox.open) { event.preventDefault(); if (photos.length > 1) displayPhoto(photoIndex + step); }
    else { event.preventDefault(); showChapter(chapter + step); }
  });

  let touchStart;
  const experience = get('experience');
  experience.addEventListener('touchstart', event => {
    const touch = event.touches[0];
    touchStart = event.touches.length === 1 && !event.target.closest('button, video, a')
      ? { x: touch.clientX, y: touch.clientY } : null;
  }, { passive: true });
  experience.addEventListener('touchend', event => {
    if (!touchStart) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - touchStart.x;
    const dy = touch.clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dx) > 75 && Math.abs(dx) > Math.abs(dy) * 1.5) showChapter(chapter + (dx < 0 ? 1 : -1));
  }, { passive: true });
  experience.addEventListener('touchcancel', () => { touchStart = null; });

  if (!reduceMotion.matches) {
    for (let index = 0; index < 13; index += 1) {
      const petal = element('span', 'petal');
      petal.style.setProperty('--x', (index * 37 % 100) + '%');
      petal.style.setProperty('--size', (5 + index * 3 % 11) + 'px');
      petal.style.setProperty('--duration', (17 + index % 8) + 's');
      petal.style.setProperty('--delay', (-index * 2.1) + 's');
      petal.style.setProperty('--drift', (index % 2 ? 122 : -105) + 'px');
      get('petals').append(petal);
    }
  }

  addPhotos(window.LOVE_MEDIA.photos);
  loadHash(false);
  addVideos(window.LOVE_MEDIA.videos);
})();
