// Runs in the reader's browser: adds a button to a code block that wraps its long lines.
const LABEL = '줄 바꿈';

export const addWrapButton = (buttons: Element, preElement: Element, codeElement: Element): void => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'wrap-button';
  button.textContent = LABEL;
  button.hidden = true;
  button.setAttribute('aria-pressed', 'false');

  let isWrapped = false;
  // Wrapped code no longer overflows, so the button stays while wrapping is on. Otherwise it could not be turned off.
  const updateVisibility = (): void => {
    button.hidden = !isWrapped && preElement.scrollWidth <= preElement.clientWidth;
  };

  button.addEventListener('click', () => {
    isWrapped = !isWrapped;
    button.setAttribute('aria-pressed', String(isWrapped));
    preElement.classList.toggle('wrapped', isWrapped);
    updateVisibility();
  });

  buttons.append(button);
  // Also runs once right after this call, which sets the first state.
  new ResizeObserver(updateVisibility).observe(preElement);
  // Coloring replaces the code without resizing the pre element, but bold text can change the line width.
  new MutationObserver(updateVisibility).observe(codeElement, { childList: true });
};
