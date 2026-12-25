/**
 * Resume entry layouts: projects (trio), experiences (quad-details), education (quad).
 */

interface Trio {
  title: string;
  tech: string;
  link: string;
  role: string;
}

interface QuadDetails {
  link: string;
  dateRange: string;
  role: string;
}

interface Quad {
  school: string;
  location: string;
  degree: string;
  dateRange: string;
}

export function renderTrio({ title, tech, link, role }: Trio) {
  return `
<div class="trio">
  <div class="trio-title"><strong>${title}</strong></div>
  <div class="trio-tech"><em>${tech}</em></div>
  <div class="trio-link">${link}</div>
</div>
<div class="role"><em>${role}</em></div>`;
}

export function renderQuadDetails({ link, dateRange, role }: QuadDetails) {
  return `
<div class="quad-details">
  <div class="row"><div class="left">${link}</div><div class="right"><span class="date">${dateRange}</span></div></div>
  <div class="row"><div class="left role"><em>${role}</em></div><div class="right"></div></div>
</div>`;
}

export function renderQuad({ school, location, degree, dateRange }: Quad) {
  return `
<div class="quad">
  <div class="row"><div class="left"><strong>${school}</strong></div><div class="right">${location}</div></div>
  <div class="row"><div class="left"><em>${degree}</em></div><div class="right"><em>${dateRange}</em></div></div>
</div>`;
}
