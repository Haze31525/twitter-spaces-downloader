/** @template {HTMLElement} T @param {string} id @param {new () => T} elementType @returns {T} */
function element(id, elementType) {
  const value = document.getElementById(id);
  if (!(value instanceof elementType)) throw new Error(`Missing popup element: ${id}`);
  return value;
}

/** DOM rendering and event binding, independent from Chrome messaging. */
export class PopupView {
  input = element('spaceUrl', HTMLInputElement);
  button = element('downloadBtn', HTMLButtonElement);
  urlError = element('urlError', HTMLElement);
  progressContainer = element('progressContainer', HTMLElement);
  progressFill = element('progressFill', HTMLElement);
  status = element('statusMessage', HTMLElement);
  errorContainer = element('errorContainer', HTMLElement);
  errorMessage = element('errorMessage', HTMLElement);
  successContainer = element('successContainer', HTMLElement);

  /** @returns {string} */
  get url() {
    return this.input.value;
  }
  /** @param {string} value */
  set url(value) {
    this.input.value = value;
  }

  /** @param {() => void} onDownload @returns {void} */
  bind(onDownload) {
    this.button.addEventListener('click', onDownload);
    this.input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') onDownload();
    });
    this.input.addEventListener('input', () => this.validationError(''));
  }

  /** @param {string} message @returns {void} */
  validationError(message) {
    this.urlError.textContent = message;
    this.input.classList.toggle('error', Boolean(message));
  }

  /** @returns {void} */
  begin() {
    this.validationError('');
    this.#busy(true);
    this.errorContainer.classList.add('hidden');
    this.successContainer.classList.add('hidden');
    this.progressContainer.classList.remove('hidden');
    this.progress('Starting download...', 0);
  }

  /** @param {string} message @param {number} percent @returns {void} */
  progress(message, percent) {
    this.status.textContent = message;
    this.progressFill.style.width = `${Math.max(0, Math.min(100, percent))}%`;
  }

  /** @param {string} [error] @returns {void} */
  finish(error) {
    this.#busy(false);
    this.progressContainer.classList.add('hidden');
    this.errorMessage.textContent = error ?? '';
    this.errorContainer.classList.toggle('hidden', error === undefined);
    this.successContainer.classList.toggle('hidden', error !== undefined);
  }

  /** @param {boolean} busy @returns {void} */
  #busy(busy) {
    this.button.disabled = busy;
    this.button.textContent = busy ? 'Downloading...' : 'Download Audio';
    this.input.disabled = busy;
  }
}
