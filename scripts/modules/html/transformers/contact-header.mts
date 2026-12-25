import { renderContact } from '../components/contact.mts';
import { cleanText, replaceIconMacros } from '../helpers.mts';

function cleanTabular(tabular: string) {
  return replaceIconMacros(
    tabular
      .replaceAll('\n', ' ')
      .replace(/>\s*[Xlcrp@{}]+(?=\s|<)/g, ' ')
      .replace(/<span class="vspace"[^>]*><\/span>/g, ' ')
      .replaceAll('<span class="macro macro-uline"></span>', '')
      .replace(/\s{2,}/g, ' ')
      .trim()
  );
}

function extractName(header: string) {
  const match = header.match(/<span class="textsize-Huge">([\s\S]*?)<\/span>/);
  return match ? match[1].trim() : '';
}

/**
 * Splits the line below the name at the first LaTeX column separator (&)
 */
function extractColumns(header: string) {
  const [primary, ...rest] = header
    .replace(/^[\s\S]*?<br class="linebreak">\s*/, '')
    .split('&#x26;');
  return { primary, secondary: rest.join('&#x26;') };
}

function wrapMobileNumber(html: string) {
  return html.replace(
    /(<i class="fas fa-(?:mobile|mobile-alt|phone)"><\/i>)\s*([-+\d\s]+)/g,
    '<span class="contact-mobile">$1 $2</span>'
  );
}

/**
 * Converts tabular contact header to grid layout
 */
export function processContactHeader(html: string) {
  return html.replace(
    /<div class="environment tabular[*x]">([\s\S]*?)<\/div>(?=\s*<h2>)/,
    (_, tabular: string) => {
      const header = cleanTabular(tabular);
      const { primary, secondary } = extractColumns(header);
      return renderContact({
        name: extractName(header),
        primary: wrapMobileNumber(cleanText(primary)),
        secondary: cleanText(secondary),
      });
    }
  );
}
