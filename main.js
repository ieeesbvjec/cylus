const nav = document.querySelector('nav');
const indicator = nav.querySelector('.indicator');
const home = nav.querySelector('.home');
const dialog = document.querySelector('dialog');
const heading = dialog.querySelector('h2');
const content = dialog.querySelector('.panel-content');
const activities = [...document.querySelectorAll('.activities button')];

const details = {
  about: 'IEEE presents CYLUS 2025. Explore engineering at the technical talks, head outdoors for trekking and a treasure hunt, and celebrate at prom night.',
  schedule: 'The date, venue and event times will be announced here.',
  contact: 'Organizer contact details have yet to be announced.',
  tickets: 'Ticket information will be announced here once registration opens.',
  talks: 'Explore engineering ideas and the technology behind them. Speakers and session times will be announced here.',
  trek: 'Join the CYLUS trek. The route, meeting point and start time will be announced here.',
  hunt: 'Follow the clues in the CYLUS treasure hunt. The starting point and rules will be announced here.',
  prom: 'Celebrate CYLUS at prom night. The time and venue will be announced here.'
};

function underline(button) {
  indicator.style.transform = `translateX(${button.offsetLeft}px)`;
  indicator.style.width = `${button.offsetWidth}px`;
}

for (const button of nav.querySelectorAll('button')) {
  button.addEventListener('pointerenter', () => underline(button));
  button.addEventListener('focus', () => underline(button));
}
nav.addEventListener('pointerleave', () => underline(home));
nav.addEventListener('focusout', () => underline(home));
new ResizeObserver(() => underline(home)).observe(home);

function openPanel(button) {
  const key = button.dataset.panel;
  heading.textContent = button.lastChild.textContent.trim() || button.textContent.trim();
  content.replaceChildren();
  if (key === 'events') {
    for (const activity of activities) {
      const item = activity.cloneNode(true);
      item.addEventListener('click', () => openPanel(activity));
      content.append(item);
    }
  } else {
    const description = document.createElement('p');
    description.textContent = details[key];
    content.append(description);
  }
  if (!dialog.open) dialog.showModal();
  else dialog.querySelector('.close').focus();
}

for (const button of document.querySelectorAll('[data-panel]')) {
  button.setAttribute('aria-haspopup', 'dialog');
  button.addEventListener('click', () => openPanel(button));
}
home.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'instant' });
  underline(home);
});
dialog.querySelector('.close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const { top, right, bottom, left } = dialog.getBoundingClientRect();
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close();
});
dialog.addEventListener('close', () => underline(home));
