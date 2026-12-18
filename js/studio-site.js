const header = document.querySelector('.site-head');
const nav = header.querySelector('nav');
const menuButton = header.querySelector('.menu-toggle');
const dropdowns = [...nav.querySelectorAll('details')];
const compact = matchMedia('(max-width: 1000px)');

function closeDropdowns(except) {
  dropdowns.forEach(item => {
    if (item !== except) item.open = false;
  });
}

function setMenu(open) {
  nav.classList.toggle('open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  if (!open) closeDropdowns();
}

menuButton.addEventListener('click', event => {
  const open = !nav.classList.contains('open');
  setMenu(open);
  if (open && event.detail === 0) nav.querySelector('a').focus();
});
compact.addEventListener('change', () => setMenu(false));
document.addEventListener('click', event => {
  if (!header.contains(event.target) || event.target.closest('a')) setMenu(false);
});
header.addEventListener('focusout', event => {
  if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  const expanded = dropdowns.find(item => item.open);
  if (expanded) {
    expanded.open = false;
    expanded.querySelector('summary').focus();
  } else if (nav.classList.contains('open')) {
    setMenu(false);
    menuButton.focus();
  }
});

for (const menu of dropdowns) {
  let leaveTimer;
  let preview = false;
  menu.addEventListener('pointerenter', event => {
    clearTimeout(leaveTimer);
    if (compact.matches || event.pointerType !== 'mouse' || menu.open) return;
    closeDropdowns(menu);
    preview = true;
    menu.open = true;
  });
  menu.addEventListener('pointerleave', () => {
    leaveTimer = setTimeout(() => {
      if (!compact.matches && !menu.matches(':focus-within')) menu.open = false;
    }, 180);
  });
  menu.querySelector('summary').addEventListener('click', event => {
    closeDropdowns(menu);
    // The first mouse click keeps an already visible hover menu open.
    if (preview && menu.open && event.detail > 0 && !compact.matches) event.preventDefault();
    preview = false;
  });
}

let lastY = window.scrollY;
function updateHeader() {
  const y = window.scrollY;
  header.classList.toggle('scrolled', y > 36);
  if (y < 110 || y < lastY) header.classList.remove('away');
  if (y > 110 && y > lastY && !nav.classList.contains('open')) {
    header.classList.add('away');
    closeDropdowns();
  }
  lastY = y;
}
updateHeader();
window.addEventListener('scroll', updateHeader, { passive: true });
document.querySelector('[data-year]').textContent = new Date().getFullYear();

// Keep search local and derive the index from the actual page links.
const search = document.querySelector('.search');
const input = search.querySelector('input');
const results = search.querySelector('.results');
const index = new Map();
for (const link of document.querySelectorAll('#studio-nav a, .foot-grid a')) {
  if (!link.matches('.wordmark, .pair') && !index.has(link.href)) {
    index.set(link.href, link.textContent.trim());
  }
}
for (const client of document.querySelectorAll('#client-gallery article')) {
  index.set('#' + client.id, client.querySelector('h2').textContent);
}
function searchStudio() {
  const query = input.value.trim().toLowerCase();
  results.replaceChildren();
  for (const [url, label] of index) {
    const keywords = label + ' ' + (url.split('#')[1] || '').replaceAll('-', ' ');
    if (!keywords.toLowerCase().includes(query)) continue;
    const link = document.createElement('a');
    link.href = url;
    link.textContent = label;
    link.append(document.querySelector('.pair .arrow').cloneNode());
    results.append(link);
  }
  if (!results.childElementCount) {
    const empty = document.createElement('p');
    empty.textContent = 'No matches. Try a different service or section.';
    results.append(empty);
  }
}
document.querySelector('.search-open').addEventListener('click', () => {
  setMenu(false);
  input.value = '';
  searchStudio();
  search.showModal();
  input.focus();
});
input.addEventListener('input', searchStudio);
input.addEventListener('keydown', event => {
  if (event.key === 'Enter') results.querySelector('a')?.click();
});
search.addEventListener('click', event => {
  if (event.target.closest('.close, a') || event.target === search) search.close();
});

// Both galleries have direct selection, arrow key controls and touch gestures.
function carousel(container, slides, controls, render) {
  let current = 0;
  function show(index) {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      const selected = i === current;
      controls[i].setAttribute('aria-pressed', String(selected));
      render(slide, selected);
    });
  }
  controls.forEach((button, index) => {
    button.addEventListener('click', () => show(index));
    button.addEventListener('keydown', event => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      event.preventDefault();
      show(current + (event.key === 'ArrowRight' ? 1 : -1));
      controls[current].focus();
    });
  });
  let start;
  container.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  container.addEventListener('touchend', event => {
    if (!start) return;
    const dx = start.clientX - event.changedTouches[0].clientX;
    const dy = start.clientY - event.changedTouches[0].clientY;
    if (Math.abs(dx) > 48 && Math.abs(dx) > 1.5 * Math.abs(dy)) show(current + Math.sign(dx));
    start = null;
  }, { passive: true });
  return () => show(current + 1);
}

const hero = document.querySelector('.hero');
if (hero) {
  const next = carousel(hero, hero.querySelectorAll('.slide'), hero.querySelectorAll('.slide-tabs button'), (slide, active) => {
    slide.classList.toggle('is-current', active);
    slide.setAttribute('aria-hidden', String(!active));
  });
  if ('IntersectionObserver' in window) {
    const visibility = new IntersectionObserver(([entry]) => {
      hero.classList.toggle('offscreen', !entry.isIntersecting);
    });
    visibility.observe(hero);
  }
  const playback = hero.querySelector('.playback');
  playback.addEventListener('click', () => {
    const paused = hero.classList.toggle('paused');
    playback.setAttribute('aria-label', paused ? 'Play slides' : 'Pause slides');
  });
  // The progress bar is the clock, so pausing and reduced motion also stop auto-advance.
  hero.addEventListener('animationend', event => {
    if (event.animationName === 'progress') next();
  });
  carousel(document.querySelector('.briefs'), document.querySelectorAll('.briefs article'),
    document.querySelectorAll('.dots button'), (brief, active) => { brief.hidden = !active; });
}

if (document.querySelector('.catalogue')) {
  function revealService(hash) {
    const card = document.getElementById(hash.slice(1));
    if (!card?.matches('details.service-card')) return;
    card.open = true;
    card.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
  revealService(location.hash);
  window.addEventListener('hashchange', () => revealService(location.hash));
  document.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (link?.href === location.href) revealService(link.hash);
  });
}

// Carry a service enquiry into either channel without sending anything on the visitor's behalf.
const service = new URLSearchParams(location.search).get('service');
const serviceLinks = document.querySelectorAll('.directory a:not(.button, .directory-title)');
if (service && [...serviceLinks].some(link => link.textContent === service)) {
  const message = encodeURIComponent('Hi Creatiobs Studio, I’d like to discuss ' + service + ' for my brand.');
  document.querySelectorAll('a[href^="mailto:"]').forEach(link => {
    link.search = '?subject=' + encodeURIComponent('Studio enquiry – ' + service) + '&body=' + message;
  });
  document.querySelectorAll('a[href^="https://wa.me/"]').forEach(link => {
    link.search = '?text=' + message;
  });
}

const gallery = document.querySelector('#client-gallery');
if (gallery) {
  const options = document.querySelector('.view-options');
  options.hidden = false;
  options.addEventListener('click', event => {
    const selected = event.target.closest('button');
    if (!selected) return;
    gallery.dataset.layout = selected.dataset.layout;
    options.querySelectorAll('button').forEach(button => {
      button.setAttribute('aria-pressed', String(selected === button));
    });
  });
}

if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('enter');
      reveal.unobserve(entry.target);
    }
  });
  document.querySelectorAll('.overview, .grid, .studio-story, .industry-body, .why-copy, .contact').forEach(section => {
    if (section.getBoundingClientRect().top > window.innerHeight) reveal.observe(section);
  });
}
