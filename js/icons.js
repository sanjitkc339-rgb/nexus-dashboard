const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

/**
 * Builds an SVG icon that references a symbol from the inline sprite.
 * Only pass trusted, string-literal icon names — never user input.
 */
export function createIcon(name, className = 'icon') {
  const svg = document.createElementNS(SVG_NAMESPACE, 'svg');
  svg.setAttribute('class', className);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');

  const use = document.createElementNS(SVG_NAMESPACE, 'use');
  use.setAttribute('href', `#icon-${name}`);
  svg.append(use);

  return svg;
}
