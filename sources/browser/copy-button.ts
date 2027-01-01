// Runs in the reader's browser: adds a button to a code block that copies its code.
const LABEL = '복사';
const COPIED_LABEL = '복사됨';
const FAILED_LABEL = '복사 실패';
const RESULT_DURATION_MILLISECONDS = 2000;

export const addCopyButton = (buttons: Element, code: string): void => {
  // Browsers leave the clipboard out on pages without HTTPS.
  if (!navigator.clipboard) return;

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'copy-button';
  button.textContent = LABEL;

  // Screen readers announce changes of this element.
  const status = document.createElement('span');
  status.className = 'copy-status';
  status.setAttribute('role', 'status');

  let resetTimer: number | undefined;
  const showResult = (label: string): void => {
    button.textContent = label;
    status.textContent = label;
    // Restarts the wait, so the last of several quick clicks decides when the label returns.
    window.clearTimeout(resetTimer);
    resetTimer = window.setTimeout(() => {
      button.textContent = LABEL;
      status.textContent = '';
    }, RESULT_DURATION_MILLISECONDS);
  };

  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code);
      showResult(COPIED_LABEL);
    } catch (error) {
      console.error('Could not copy a code block', error);
      showResult(FAILED_LABEL);
    }
  });

  buttons.append(button, status);
};
