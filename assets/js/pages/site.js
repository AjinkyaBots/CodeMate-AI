// Shared behaviour for marketing pages (landing, guide, settings).
document.querySelector('[data-nav-toggle]')?.addEventListener('click', () => {
  document.getElementById('navLinks')?.classList.toggle('open');
});
