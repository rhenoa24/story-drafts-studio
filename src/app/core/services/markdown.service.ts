import { Injectable } from '@angular/core';
import { marked, type Token } from 'marked';

const MARKDOWN_OPTIONS = { gfm: true, breaks: true, async: false } as const;

interface HighlightContext {
  spans: Array<string | null>;
  underlineDepth: number;
}

interface ColorSpanPair {
  start: number;
  closeStart: number;
  color: string;
}

interface SourceRange {
  start: number;
  end: number;
}

@Injectable({ providedIn: 'root' })
export class MarkdownService {
  /** Returns HTML for normal Angular [innerHTML] sanitization; callers must not trust the result. */
  render(markdown: string): string {
    return marked.parse(this.renderableColorSpans(markdown), MARKDOWN_OPTIONS);
  }

  highlightSource(markdown: string): string {
    return this.renderTokens(marked.lexer(markdown, MARKDOWN_OPTIONS), {
      spans: [],
      underlineDepth: 0,
    });
  }

  // Angular strips inline style attributes, so render validated colors as safe font color attributes.
  private renderableColorSpans(markdown: string): string {
    const tags = /<\/?span\b[^>]*>/gi;
    const stack: Array<{ start: number; color: string | null }> = [];
    const pairs: ColorSpanPair[] = [];
    const codeRanges = this.findCodeRanges(markdown);

    for (const match of markdown.matchAll(tags)) {
      const start = match.index;
      if (codeRanges.some((range) => start >= range.start && start < range.end)) continue;
      const tag = match[0];
      if (/^<\/span/i.test(tag)) {
        const opening = stack.pop();
        if (opening?.color) {
          pairs.push({
            start: opening.start,
            closeStart: start,
            color: opening.color,
          });
        }
      } else {
        stack.push({
          start,
          color: this.colorFromSpan(tag),
        });
      }
    }

    const replacements = new Map<number, string>();
    for (const pair of pairs) {
      replacements.set(pair.start, `<font color=\"${pair.color}\">`);
      replacements.set(pair.closeStart, '</font>');
    }

    let result = '';
    let cursor = 0;
    for (const match of markdown.matchAll(tags)) {
      const start = match.index;
      const replacement = replacements.get(start);
      if (replacement === undefined) continue;
      result += markdown.slice(cursor, start) + replacement;
      cursor = start + match[0].length;
    }
    return result + markdown.slice(cursor);
  }

  private findCodeRanges(markdown: string): SourceRange[] {
    const ranges: SourceRange[] = [];
    const backtickSpans = /(`+)(?!`)[\s\S]*?\1(?!`)/g;
    const tildeFences = /^ {0,3}(~{3,})[^\r\n]*\r?\n[\s\S]*?^ {0,3}\1[~]*[ \t]*$/gm;

    for (const pattern of [backtickSpans, tildeFences]) {
      for (const match of markdown.matchAll(pattern)) {
        ranges.push({ start: match.index, end: match.index + match[0].length });
      }
    }
    return ranges;
  }

  private colorFromSpan(tag: string): string | null {
    const style = /\bstyle\s*=\s*(?:\"([^\"]*)\"|'([^']*)'|([^\s>]+))/i.exec(tag);
    const styleValue = style?.[1] ?? style?.[2] ?? style?.[3] ?? '';
    const value = /(?:^|;)\s*color\s*:\s*([^;]+)/i.exec(styleValue)?.[1]?.trim();
    if (!value) return null;

    const hex = value.match(/^#([\da-f]{3}|[\da-f]{6})$/i);
    if (hex) {
      const digits =
        hex[1].length === 3 ? [...hex[1]].map((digit) => digit + digit).join('') : hex[1];
      return `#${digits.toLowerCase()}`;
    }

    const rgb = value.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if (!rgb) return null;
    const channels = rgb.slice(1, 4).map((channel) => Number(channel));
    if (channels.some((channel) => channel > 255)) return null;
    return `#${channels.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
  }

  private renderTokens(tokens: Token[], context: HighlightContext): string {
    return tokens.map((token) => this.renderToken(token, context)).join('');
  }

  private renderToken(token: Token, context: HighlightContext): string {
    if (token.type === 'strong' || token.type === 'em' || token.type === 'del') {
      if (!('tokens' in token) || !token.tokens) return this.highlightText(token.raw, context);
      const tag = token.type === 'del' ? 'del' : token.type;
      return this.renderDelimited(token.raw, token.tokens, tag, context);
    }

    if (token.type === 'codespan') {
      const contentStart = token.raw.indexOf(token.text);
      if (contentStart < 0) return this.highlightText(token.raw, context);
      return (
        this.syntax(token.raw.slice(0, contentStart)) +
        `<code>${this.escapeHtml(token.text)}</code>` +
        this.syntax(token.raw.slice(contentStart + token.text.length))
      );
    }

    if (token.type === 'html') return this.renderHtmlToken(token.raw, context);

    if (token.type === 'list' && 'items' in token) {
      return token.items
        .map((item: Token) => {
          const tokens = 'tokens' in item ? item.tokens : undefined;
          return this.renderWithChildren(item.raw, tokens ?? [], context);
        })
        .join('');
    }

    if (token.type === 'heading') {
      if (!('tokens' in token) || !token.tokens) return this.highlightText(token.raw, context);
      return this.renderWithChildren(token.raw, token.tokens, context, 'markdown-heading');
    }

    if (token.type === 'link') {
      if (!('tokens' in token) || !token.tokens) return this.highlightText(token.raw, context);
      return this.renderDelimited(token.raw, token.tokens, 'span', context, 'markdown-link');
    }

    if ('tokens' in token && token.tokens) {
      return this.renderWithChildren(token.raw, token.tokens, context);
    }

    return this.highlightText(token.raw, context);
  }

  private renderDelimited(
    raw: string,
    tokens: Token[],
    tag: string,
    context: HighlightContext,
    className?: string,
  ): string {
    const innerRaw = tokens.map((token) => token.raw).join('');
    const innerStart = raw.indexOf(innerRaw);
    if (!innerRaw || innerStart < 0) return this.highlightText(raw, context);

    const opening = this.syntax(raw.slice(0, innerStart));
    const closing = this.syntax(raw.slice(innerStart + innerRaw.length));
    const content = this.renderTokens(tokens, context);
    const wrapped = className
      ? `<span class=\"${className}\">${content}</span>`
      : `<${tag}>${content}</${tag}>`;
    return `${opening}${wrapped}${closing}`;
  }

  private renderWithChildren(
    raw: string,
    tokens: Token[],
    context: HighlightContext,
    className?: string,
  ): string {
    let result = '';
    let cursor = 0;

    for (const token of tokens) {
      const start = raw.indexOf(token.raw, cursor);
      if (start < 0) return this.highlightText(raw, context);
      result += this.highlightText(raw.slice(cursor, start), context);
      result += this.renderToken(token, context);
      cursor = start + token.raw.length;
    }

    result += this.highlightText(raw.slice(cursor), context);
    return className ? `<span class=\"${className}\">${result}</span>` : result;
  }

  private renderHtmlToken(raw: string, context: HighlightContext): string {
    const tags = /<\/?(span|u)\b[^>]*>/gi;
    let result = '';
    let cursor = 0;

    for (const match of raw.matchAll(tags)) {
      const start = match.index;
      const tag = match[0];
      const name = match[1].toLowerCase();
      const closing = /^<\//.test(tag);
      result += this.highlightText(raw.slice(cursor, start), context);

      if (name === 'span') {
        if (closing) context.spans.pop();
        else context.spans.push(this.colorFromSpan(tag));
      } else if (closing) {
        context.underlineDepth = Math.max(0, context.underlineDepth - 1);
      } else {
        context.underlineDepth++;
      }
      result += this.syntax(tag);
      cursor = start + tag.length;
    }

    return result + this.highlightText(raw.slice(cursor), context);
  }

  private highlightText(raw: string, context: HighlightContext): string {
    let result = this.escapeHtml(raw);
    const color = [...context.spans].reverse().find((span) => span !== null);
    if (color) result = `<font color=\"${color}\">${result}</font>`;
    if (context.underlineDepth > 0) result = `<u>${result}</u>`;
    return result;
  }

  private syntax(raw: string): string {
    return `<span class=\"markdown-syntax\">${this.escapeHtml(raw)}</span>`;
  }

  private escapeHtml(value: string): string {
    return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
}
