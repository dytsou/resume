export function initDownloadButton() {
  const button = document.querySelector('.download-resume-button');
  if (!button) return;

  button.addEventListener('click', () => {
    button.setAttribute('aria-busy', 'true');
    window.setTimeout(() => button.removeAttribute('aria-busy'), 500);
  });
}
