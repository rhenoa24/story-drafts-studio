import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  Output,
  ViewChild,
  inject,
} from '@angular/core';
import { MarkdownService } from '../../core/services/markdown.service';
import { IconComponent } from '../icon/icon.component';
import { ColorPickerComponent } from '../color-picker/color-picker.component';

interface SelectionRange {
  start: number;
  end: number;
}

interface ColorSpanRange extends SelectionRange {
  openEnd: number;
  closeStart: number;
}

@Component({
  selector: 'app-markdown-editor',
  standalone: true,
  imports: [IconComponent, ColorPickerComponent],
  templateUrl: './markdown-editor.component.html',
  styleUrl: './markdown-editor.component.scss',
})
export class MarkdownEditorComponent {
  @Input() markdown = '';
  @Input() label = 'Markdown';
  @Input() rows = 5;
  @Output() markdownChange = new EventEmitter<string>();
  @ViewChild('source') private source?: ElementRef<HTMLTextAreaElement>;

  private readonly markdownService = inject(MarkdownService);
  @ViewChild('highlight') private highlight?: ElementRef<HTMLDivElement>;
  isFocused = false;
  private savedSelection: SelectionRange | null = null;
  selectedColor = '#E8F8FF';

  highlightSource(): string {
    return this.markdownService.highlightSource(this.markdown);
  }

  syncScroll(event: Event): void {
    const source = event.target as HTMLTextAreaElement;
    const highlight = this.highlight?.nativeElement;
    if (!highlight) return;
    highlight.scrollTop = source.scrollTop;
    highlight.scrollLeft = source.scrollLeft;
  }

  onInput(event: Event): void {
    this.markdownChange.emit((event.target as HTMLTextAreaElement).value);
  }

  formatBold(): void {
    this.wrapSelection('**', '**');
  }

  formatItalic(): void {
    this.wrapSelection('*', '*');
  }

  formatUnderline(): void {
    this.wrapSelection('<u>', '</u>');
  }

  saveSelection(): void {
    this.savedSelection = this.getSelection();
  }

  setTextColor(color: string): void {
    this.selectedColor = color;
    const selection = this.savedSelection;
    this.savedSelection = null;
    if (!selection || selection.start === selection.end) return;
    this.wrapSelection(`<span style=\"color:${this.selectedColor}\">`, '</span>', selection);
  }

  clearTextColor(): void {
    const source = this.source?.nativeElement;
    const selection = this.getSelection();
    if (!source || !selection || selection.start === selection.end) return;

    const spans = this.findColorSpans(source.value).filter(
      (span) => selection.start < span.closeStart + '</span>'.length && selection.end > span.start,
    );
    if (!spans.length) return;

    const tags = spans
      .flatMap((span) => [
        { start: span.start, end: span.openEnd },
        { start: span.closeStart, end: span.closeStart + '</span>'.length },
      ])
      .sort((left, right) => right.start - left.start);

    let value = source.value;
    let start = selection.start;
    let end = selection.end;
    for (const tag of tags) {
      if (tag.start < selection.start) start -= tag.end - tag.start;
      if (tag.start < selection.end) end -= tag.end - tag.start;
      value = value.slice(0, tag.start) + value.slice(tag.end);
    }

    source.value = value;
    this.markdownChange.emit(value);
    this.selectedColor = '#E8F8FF';
    this.restoreSelection({ start, end });
  }

  private wrapSelection(open: string, close: string, saved?: SelectionRange): void {
    const source = this.source?.nativeElement;
    if (!source) return;

    const selection = saved ?? this.getSelection();
    if (!selection) return;

    const selectedText = source.value.slice(selection.start, selection.end);
    const value =
      source.value.slice(0, selection.start) +
      open +
      selectedText +
      close +
      source.value.slice(selection.end);
    const start = selection.start + open.length;
    const end = start + selectedText.length;

    source.value = value;
    this.markdownChange.emit(value);
    this.restoreSelection({ start, end });
  }

  private getSelection(): SelectionRange | null {
    const source = this.source?.nativeElement;
    if (!source) return null;
    return { start: source.selectionStart, end: source.selectionEnd };
  }

  private restoreSelection(selection: SelectionRange): void {
    const source = this.source?.nativeElement;
    if (!source) return;
    requestAnimationFrame(() => {
      source.focus();
      source.setSelectionRange(selection.start, selection.end);
    });
  }

  private findColorSpans(value: string): ColorSpanRange[] {
    const tags = /<\/?span\b[^>]*>/gi;
    const stack: Array<SelectionRange & { openEnd: number; isColor: boolean }> = [];
    const spans: ColorSpanRange[] = [];

    for (const match of value.matchAll(tags)) {
      const start = match.index;
      const tag = match[0];
      if (/^<\/span/i.test(tag)) {
        const opening = stack.pop();
        if (opening?.isColor) {
          spans.push({
            start: opening.start,
            openEnd: opening.openEnd,
            closeStart: start,
            end: start + tag.length,
          });
        }
      } else {
        const style = /\bstyle\s*=\s*(?:\"([^\"]*)\"|'([^']*)'|([^\s>]+))/i.exec(tag);
        const styleValue = style?.[1] ?? style?.[2] ?? style?.[3] ?? '';
        stack.push({
          start,
          end: start + tag.length,
          openEnd: start + tag.length,
          isColor: /(?:^|;)\s*color\s*:/i.test(styleValue),
        });
      }
    }
    return spans;
  }
}
