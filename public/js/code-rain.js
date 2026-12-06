const canvas = document.querySelector('.hero-code-rain');
const hero = canvas.parentElement;
const context = canvas.getContext('2d');
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<>{}/+=';
const columnWidth = 19;
let drops = [];
let timer = null;
let visible = true;

function resizeRain() {
  const { width, height } = hero.getBoundingClientRect();
  canvas.width = Math.ceil(width);
  canvas.height = Math.ceil(height);
  drops = Array.from({ length: Math.ceil(width / columnWidth) }, () => Math.random() * height);
}

function drawRain() {
  context.globalCompositeOperation = 'destination-out';
  context.fillStyle = 'rgba(0, 0, 0, 0.12)';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.globalCompositeOperation = 'source-over';
  context.font = '14px monospace';
  context.fillStyle = '#00d4ff';
  drops.forEach((y, index) => {
    const character = characters[Math.floor(Math.random() * characters.length)];
    context.fillText(character, index * columnWidth, y);
    drops[index] = y > canvas.height && Math.random() > 0.97 ? 0 : y + columnWidth;
  });
}

function updateRain() {
  const shouldAnimate = visible && !document.hidden && !motionPreference.matches;
  if (shouldAnimate && timer === null) {
    drawRain();
    timer = window.setInterval(drawRain, 70);
  } else if (!shouldAnimate && timer !== null) {
    window.clearInterval(timer);
    timer = null;
  }
  if (motionPreference.matches) context.clearRect(0, 0, canvas.width, canvas.height);
}

resizeRain();
window.addEventListener('resize', resizeRain);
document.addEventListener('visibilitychange', updateRain);
motionPreference.addEventListener('change', updateRain);
if ('ResizeObserver' in window) new ResizeObserver(resizeRain).observe(hero);
if ('IntersectionObserver' in window) {
  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    updateRain();
  }).observe(hero);
} else {
  updateRain();
}
