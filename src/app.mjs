export function getMesaLabel(search) {
  const raw = new URLSearchParams(search).get('mesa');
  if (!raw || !/^\d+$/.test(raw)) return '';
  const number = Number(raw);
  if (!Number.isInteger(number) || number < 1 || number > 999) return '';
  return `Mesa ${number}`;
}

export function activateSection(doc, id) {
  for (const section of doc.querySelectorAll('[data-section]')) {
    section.hidden = section.id !== id;
  }
  for (const button of doc.querySelectorAll('[data-nav] button')) {
    if (button.dataset.target === id) {
      button.setAttribute('aria-current', 'true');
    } else {
      button.removeAttribute('aria-current');
    }
  }
  doc.getElementById(id)?.scrollIntoView?.({ block: 'start' });
}

export function bootstrap(doc) {
  const mesa = getMesaLabel(doc.defaultView?.location?.search ?? '');
  const mesaLabel = doc.querySelector('[data-mesa]');
  if (mesaLabel) mesaLabel.textContent = mesa;

  const nav = doc.querySelector('[data-nav]');
  const sections = [...doc.querySelectorAll('[data-section]')];
  if (nav && sections.length) {
    nav.hidden = false;
    nav.replaceChildren();
    for (const section of sections) {
      const button = doc.createElement('button');
      button.type = 'button';
      button.textContent = section.querySelector('h2')?.textContent ?? section.id;
      button.dataset.target = section.id;
      button.addEventListener('click', () => activateSection(doc, section.id));
      nav.appendChild(button);
    }
    activateSection(doc, sections[0].id);
  }

  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
}

if (typeof document !== 'undefined') bootstrap(document);
