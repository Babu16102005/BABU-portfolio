export const RESUME_URL =
  'https://drive.google.com/file/d/1tlJcANeT0l4APKkre1EJV6MULfBIEhLB/view?usp=drive_link';

// Ordered exactly as the sections appear in the page.
// `num` drives the nav index, the scrolled readout and the sector-splice bands.
export const SECTORS = [
  { id: 'home', num: '00', label: 'START', nav: 'HOME', sub: 'BABU B — FULL STACK DEVELOPER' },
  { id: 'about', num: '01', label: 'ABOUT', nav: 'ABOUT', sub: 'SYSTEM OVERVIEW' },
  { id: 'skills', num: '02', label: 'STACK', nav: 'STACK', sub: 'TECHNICAL STACK' },
  { id: 'projects', num: '03', label: 'WORK', nav: 'WORK', sub: 'CODE & SYSTEMS' },
  { id: 'achievements', num: '04', label: 'CREDENTIALS', nav: 'CREDENTIALS', sub: 'ACHIEVEMENTS' },
  { id: 'contact', num: '05', label: 'CONTACT', nav: 'CONTACT', sub: "WHAT'S NEXT?" },
];

export const NAV_SECTORS = SECTORS.slice(1);

export const sectorIndex = (id) => Math.max(0, SECTORS.findIndex((s) => s.id === id));
