document.querySelectorAll('[data-gallery]').forEach(gallery => {
  const slides = Array.from(gallery.querySelectorAll('[data-gallery-slide]'));
  const thumbnails = Array.from(gallery.querySelectorAll('[data-gallery-thumb]'));
  if (slides.length < 2) return;

  const controls = gallery.querySelector('[data-gallery-controls]');
  const thumbnailList = gallery.querySelector('[data-gallery-thumbnails]');
  const counter = gallery.querySelector('[data-gallery-counter]');
  let current = 0;

  function show(index) {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => { slide.hidden = i !== current; });
    thumbnails.forEach((button, i) => { button.setAttribute('aria-pressed', String(i === current)); });
    counter.textContent = `${current + 1} / ${slides.length}`;
  }

  gallery.querySelector('[data-gallery-prev]').addEventListener('click', () => show(current - 1));
  gallery.querySelector('[data-gallery-next]').addEventListener('click', () => show(current + 1));
  thumbnails.forEach((button, index) => button.addEventListener('click', () => show(index)));
  show(0);
  controls.hidden = false;
  thumbnailList.hidden = false;
});
