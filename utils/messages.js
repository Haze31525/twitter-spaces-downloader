/** @typedef {{type: 'START_DOWNLOAD', spaceUrl: string}} StartDownload */
/** @typedef {{type: 'REQUEST_CAPTURE'}} RequestCapture */
/** @typedef {{type: 'M3U8_FOUND', sessionId: string, url: string}} PlaylistFound */
/** @typedef {{type: 'DOWNLOAD_PROGRESS', sessionId: string, message: string, progress: number}} ProgressMessage */
/** @typedef {{status: 'started', sessionId: string} | {status: 'error', error: string}} StartResponse */
/** @typedef {{active: true, sessionId: string} | {active: false}} CaptureResponse */

/** @param {unknown} value @returns {value is Record<string, unknown>} */
function isRecord(value) {
  return typeof value === 'object' && value !== null;
}

/** @param {unknown} value @returns {value is StartDownload} */
export function isStartDownload(value) {
  return isRecord(value) && value.type === 'START_DOWNLOAD' && typeof value.spaceUrl === 'string';
}

/** @param {unknown} value @returns {value is RequestCapture} */
export function isRequestCapture(value) {
  return isRecord(value) && value.type === 'REQUEST_CAPTURE';
}

/** @param {unknown} value @returns {value is PlaylistFound} */
export function isPlaylistFound(value) {
  return (
    isRecord(value) &&
    value.type === 'M3U8_FOUND' &&
    typeof value.sessionId === 'string' &&
    typeof value.url === 'string'
  );
}

/** @param {unknown} value @returns {value is ProgressMessage} */
export function isProgressMessage(value) {
  return (
    isRecord(value) &&
    value.type === 'DOWNLOAD_PROGRESS' &&
    typeof value.sessionId === 'string' &&
    typeof value.message === 'string' &&
    typeof value.progress === 'number' &&
    Number.isFinite(value.progress)
  );
}
