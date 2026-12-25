interface Skill {
  label: string;
  separator: string;
  content: string;
}

function renderSkillRow({ label, separator, content }: Skill) {
  return `
<div class="skill-row">
  <div class="skill-label"><strong>${label}</strong></div>
  <div class="skill-sep">${separator}</div>
  <div class="skill-content">${content}</div>
</div>`;
}

export function renderSkills(skills: Skill[]) {
  const rows = skills.map(renderSkillRow).join('');
  return `<h2>Technical Skills</h2><div class="resume-heading-list">${rows}</div>\n`;
}
