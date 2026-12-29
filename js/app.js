import { initNavigation, registerPage } from './navigation.js';

function renderNotFound({ root }) {
  const card = document.createElement('section');
  card.className = 'panel fallback-card';

  const code = document.createElement('p');
  code.className = 'fallback-card__code';
  code.textContent = 'Error 404';

  const heading = document.createElement('h2');
  heading.textContent = 'We couldn’t find that page';

  const copy = document.createElement('p');
  copy.textContent =
    'The address may be mistyped, or the page may have moved. Head back to the overview to keep exploring the workspace.';

  const link = document.createElement('a');
  link.className = 'btn btn--primary';
  link.href = '#/overview';
  link.textContent = 'Back to overview';

  card.append(code, heading, copy, link);
  root.append(card);
}

registerPage('not-found', renderNotFound);
initNavigation();
