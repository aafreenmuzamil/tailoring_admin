const PRINTS = [
  {
    id: 1,
    time: '07:00',
    title: 'First Kettle',
    ink: 'Fluorescent Orange',
    color: '#F15A29',
    note: 'Steam against cold glass. Munken Pure 240gsm.',
    art: `
      <svg viewBox="0 0 320 400" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="400" fill="#FAF7F0"/>
        <circle cx="160" cy="175" r="92" fill="#F15A29" opacity="0.9"/>
        <path d="M110 285 Q160 215 210 285 Z" fill="#1B1A18" opacity="0.88"/>
        <path d="M145 120 Q165 90 150 60" stroke="#FAF7F0" stroke-width="5" fill="none" stroke-linecap="round"/>
        <path d="M175 130 Q195 95 180 65" stroke="#FAF7F0" stroke-width="4" fill="none" stroke-linecap="round"/>
        <text x="18" y="382" font-family="monospace" font-size="10" fill="#706B63">01 / 05 · 07:00</text>
      </svg>
    `,
  },
  {
    id: 2,
    time: '07:30',
    title: 'Blue Milk',
    ink: 'Cobalt Blue',
    color: '#2347A6',
    note: 'Porch steps before the street wakes. 240gsm.',
    art: `
      <svg viewBox="0 0 320 400" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="400" fill="#FAF7F0"/>
        <rect x="44" y="56" width="232" height="288" fill="#2347A6" opacity="0.92"/>
        <rect x="115" y="135" width="90" height="165" rx="8" fill="#FAF7F0"/>
        <rect x="135" y="105" width="50" height="30" fill="#1B1A18"/>
        <text x="18" y="382" font-family="monospace" font-size="10" fill="#706B63">02 / 05 · 07:30</text>
      </svg>
    `,
  },
  {
    id: 3,
    time: '08:00',
    title: 'Window Dust',
    ink: 'Sunflower Yellow',
    color: '#E2A829',
    note: 'Low sun crossing the floorboards. 240gsm.',
    art: `
      <svg viewBox="0 0 320 400" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="400" fill="#FAF7F0"/>
        <polygon points="40,40 280,140 280,360 40,260" fill="#E2A829" opacity="0.92"/>
        <line x1="160" y1="40" x2="160" y2="360" stroke="#1B1A18" stroke-width="3"/>
        <line x1="40" y1="200" x2="280" y2="200" stroke="#1B1A18" stroke-width="3"/>
        <text x="18" y="382" font-family="monospace" font-size="10" fill="#706B63">03 / 05 · 08:00</text>
      </svg>
    `,
  },
  {
    id: 4,
    time: '08:30',
    title: 'Wet Pavement',
    ink: 'Teal Green',
    color: '#1F7A6E',
    note: 'Last night’s rain drying in patches. 240gsm.',
    art: `
      <svg viewBox="0 0 320 400" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="400" fill="#FAF7F0"/>
        <ellipse cx="160" cy="230" rx="110" ry="70" fill="#1F7A6E" opacity="0.9"/>
        <ellipse cx="145" cy="220" rx="68" ry="38" fill="#FAF7F0" opacity="0.45"/>
        <circle cx="215" cy="115" r="28" fill="#1B1A18" opacity="0.85"/>
        <text x="18" y="382" font-family="monospace" font-size="10" fill="#706B63">04 / 05 · 08:30</text>
      </svg>
    `,
  },
  {
    id: 5,
    time: '09:00',
    title: 'Last Quiet',
    ink: 'Crimson Rose',
    color: '#C62F4A',
    note: 'Coat on the chair, key on the table. 240gsm.',
    art: `
      <svg viewBox="0 0 320 400" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="400" fill="#FAF7F0"/>
        <rect x="64" y="80" width="192" height="240" fill="#C62F4A" opacity="0.92"/>
        <circle cx="160" cy="200" r="54" fill="#FAF7F0"/>
        <circle cx="160" cy="200" r="18" fill="#1B1A18"/>
        <text x="18" y="382" font-family="monospace" font-size="10" fill="#706B63">05 / 05 · 09:00</text>
      </svg>
    `,
  },
];

const railViewport = document.getElementById('railViewport');
const railTrack = document.getElementById('railTrack');
const clockDisplay = document.getElementById('clockDisplay');
const timelineTrack = document.getElementById('timelineTrack');
const timelineTicks = document.getElementById('timelineTicks');
const timelineThumb = document.getElementById('timelineThumb');

// Build 2 copies of the 5 prints for seamless endless looping
const allCardsData = [...PRINTS, ...PRINTS];
railTrack.innerHTML = allCardsData
  .map(
    (p) => `
    <article class="print-card">
      <div class="print-art">${p.art}</div>
      <div class="print-meta">
        <span>${p.time}</span>
        <span style="color: ${p.color}; font-weight: 700;">${p.ink}</span>
      </div>
      <h2 class="print-title">${p.title}</h2>
      <p class="print-note">${p.note}</p>
    </article>
  `
  )
  .join('');

// Build timeline ticks (25 ticks = every 5 minutes from 07:00 to 09:00)
for (let i = 0; i <= 24; i += 1) {
  const tick = document.createElement('div');
  tick.className = i % 6 === 0 ? 'tick major' : 'tick';
  timelineTicks.appendChild(tick);
}

let loopWidth = 0;
let scrollX = 0;
let targetX = 0;
let velocity = 0;
let isDragging = false;
let dragStartX = 0;
let dragStartScroll = 0;

const measureLoop = () => {
  const cards = railTrack.querySelectorAll('.print-card');
  if (cards.length >= PRINTS.length) {
    const first = cards[0].getBoundingClientRect();
    const sixth = cards[PRINTS.length].getBoundingClientRect();
    loopWidth = sixth.left - first.left;
  }
};

window.addEventListener('resize', measureLoop);
measureLoop();

const formatMorningTime = (progress) => {
  const totalMinutes = Math.round(progress * 120); // 07:00 (0) to 09:00 (120)
  const hours = 7 + Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
};

const animate = () => {
  const prevX = scrollX;
  scrollX += (targetX - scrollX) * 0.1;
  velocity = scrollX - prevX;

  if (loopWidth > 0) {
    const wrapped = ((scrollX % loopWidth) + loopWidth) % loopWidth;
    railTrack.style.transform = `translate3d(${-wrapped}px, 0, 0)`;

    const progress = wrapped / loopWidth;
    clockDisplay.textContent = formatMorningTime(progress);
    timelineThumb.style.left = `${progress * 100}%`;
    timelineTrack.setAttribute('aria-valuenow', String(Math.round(progress * 120)));
  }

  // Subtle physical paper lean into motion
  const leanDeg = Math.max(-4.5, Math.min(4.5, -velocity * 0.12));
  const cards = railTrack.children;
  for (let i = 0; i < cards.length; i += 1) {
    cards[i].style.transform = `skewX(${leanDeg}deg)`;
  }

  requestAnimationFrame(animate);
};

requestAnimationFrame(animate);

// Wheel & trackpad scroll
window.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    targetX += delta * 1.1;
  },
  { passive: false }
);

// Drag on rail
railViewport.addEventListener('pointerdown', (e) => {
  isDragging = true;
  dragStartX = e.clientX;
  dragStartScroll = targetX;
});

window.addEventListener('pointermove', (e) => {
  if (!isDragging) return;
  const dx = e.clientX - dragStartX;
  targetX = dragStartScroll - dx * 1.4;
});

window.addEventListener('pointerup', () => {
  isDragging = false;
});

// Jump to any minute on the bottom timeline
const jumpToTimelinePosition = (clientX) => {
  if (loopWidth <= 0) return;
  const rect = timelineTrack.getBoundingClientRect();
  const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  targetX = ratio * loopWidth;
};

let scrubbing = false;
timelineTrack.addEventListener('pointerdown', (e) => {
  scrubbing = true;
  jumpToTimelinePosition(e.clientX);
});

window.addEventListener('pointermove', (e) => {
  if (scrubbing) jumpToTimelinePosition(e.clientX);
});

window.addEventListener('pointerup', () => {
  scrubbing = false;
});
