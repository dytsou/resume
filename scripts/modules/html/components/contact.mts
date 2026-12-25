interface Contact {
  name: string;
  primary: string;
  secondary: string;
}

export function renderContact({ name, primary, secondary }: Contact) {
  const alignmentClass = secondary ? 'contact dual' : 'contact centered';
  const rightColumn = secondary
    ? `<div class="contact-right">${secondary}</div>`
    : '';

  return `
<div class="${alignmentClass}">
  <div class="contact-left">
    <div class="contact-name">${name}</div>
    <div class="contact-links">${primary}</div>
  </div>
  ${rightColumn}
</div>`;
}
