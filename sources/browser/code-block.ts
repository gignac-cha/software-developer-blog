// Runs in the reader's browser: wraps each code block in an element that holds its buttons.
import { addCopyButton } from './copy-button.ts';
import { addWrapButton } from './wrap-button.ts';

const addButtons = (codeElement: Element, code: string): void => {
  const preElement = codeElement.parentElement;
  if (!preElement) return;

  // The buttons stay outside the pre element, so they keep their place when the code scrolls sideways.
  const wrapper = document.createElement('div');
  wrapper.className = 'code-block';
  const buttons = document.createElement('div');
  buttons.className = 'code-block-buttons';
  preElement.replaceWith(wrapper);
  wrapper.append(buttons, preElement);

  addWrapButton(buttons, preElement, codeElement);
  addCopyButton(buttons, code);
};

export const addCodeBlockButtons = (codeElements: Element[], codes: string[]): void => {
  codeElements.forEach((codeElement, index) => addButtons(codeElement, codes[index]));
};
