function escapeMarkdownText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\u00a0/g, ' ')
    .replace(/([\\`*_{}\[\]#|])/g, '\\$1')
    .replace(/^(\s*\d+)\.(?=\s)/gm, '$1\\.')
    .replace(/^(\s*)([-+])(?=\s)/gm, '$1\\$2');
}

function convertChildren(node: Node): string {
  return Array.from(node.childNodes, convertNode).join('');
}

function normalizeColor(color: string): string {
  const rgb = color.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (!rgb) return color;
  return `#${rgb
    .slice(1, 4)
    .map((channel) => Number(channel).toString(16).padStart(2, '0'))
    .join('')}`;
}

function convertNode(node: Node): string {
  if (node.nodeType === 3) return escapeMarkdownText(node.textContent ?? '');
  if (node.nodeType !== 1) return '';

  const element = node as HTMLElement;
  const content = convertChildren(element);
  switch (element.tagName) {
    case 'P':
      return `${content.trim()}\n\n`;
    case 'DIV':
      return `${content}\n`;
    case 'BR':
      return '\n';
    case 'STRONG':
    case 'B':
      return `**${content}**`;
    case 'EM':
    case 'I':
      return `*${content}*`;
    case 'U':
      return `<u>${content}</u>`;
    case 'S':
    case 'DEL':
    case 'STRIKE':
      return `~~${content}~~`;
    case 'SPAN': {
      const color = element.style.color;
      return color ? `<span style=\"color:${normalizeColor(color)}\">${content}</span>` : content;
    }
    case 'LI':
      return `- ${content.trim()}\n`;
    case 'UL':
    case 'OL':
      return `\n${content}\n`;
    case 'BLOCKQUOTE':
      return (
        content
          .trim()
          .split('\n')
          .map((line) => `> ${line}`)
          .join('\n') + '\n\n'
      );
    case 'H1':
    case 'H2':
    case 'H3':
    case 'H4':
    case 'H5':
    case 'H6':
      return `${'#'.repeat(Number(element.tagName[1]))} ${content.trim()}\n\n`;
    default:
      return content;
  }
}

export function legacyHtmlToMarkdown(html: string, documentRef: Document): string {
  const container = documentRef.createElement('div');
  container.innerHTML = html;
  return convertChildren(container)
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
