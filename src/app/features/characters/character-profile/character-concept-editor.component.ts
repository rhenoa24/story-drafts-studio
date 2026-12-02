import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  ViewChild,
  inject,
  SecurityContext,
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

@Component({
  selector: 'app-character-concept-editor',
  standalone: true,
  template: `
    <div class="toolbar" aria-label="Text formatting">
      <button
        type="button"
        class="btn subtle"
        title="Bold"
        (mousedown)="$event.preventDefault()"
        (click)="format('bold')"
      >
        <strong>B</strong>
      </button>
      <button
        type="button"
        class="btn subtle"
        title="Italic"
        (mousedown)="$event.preventDefault()"
        (click)="format('italic')"
      >
        <em>I</em>
      </button>
      <button
        type="button"
        class="btn subtle"
        title="Underline"
        (mousedown)="$event.preventDefault()"
        (click)="format('underline')"
      >
        <u>U</u>
      </button>
      <button
        type="button"
        class="btn subtle"
        title="Bulleted list"
        (mousedown)="$event.preventDefault()"
        (click)="format('insertUnorderedList')"
      >
        List
      </button>
    </div>
    <div
      #editable
      class="editable"
      contenteditable="true"
      role="textbox"
      aria-multiline="true"
      (input)="onInput()"
    ></div>
  `,
  styles: `
    .toolbar {
      display: flex;
      gap: 6px;
      margin-bottom: 8px;
    }
    .editable {
      min-height: 120px;
      padding: 10px 12px;
      border: 1px solid var(--rule);
      border-radius: var(--radius);
      background: var(--paper);
      line-height: 1.6;
    }
    .editable:focus {
      outline: 2px solid var(--scene);
      outline-offset: 1px;
    }
  `,
})
export class CharacterConceptEditorComponent implements OnChanges, AfterViewInit {
  @Input() html = '';
  @Output() htmlChange = new EventEmitter<string>();
  @ViewChild('editable') private editable?: ElementRef<HTMLDivElement>;

  private readonly sanitizer = inject(DomSanitizer);
  private lastEmittedHtml: string | null = null;

  ngOnChanges(): void {
    this.syncFromInput();
  }

  ngAfterViewInit(): void {
    this.syncFromInput();
  }

  format(command: string): void {
    this.editable?.nativeElement.focus();
    document.execCommand(command, false);
    this.onInput();
  }

  onInput(): void {
    const editor = this.editable?.nativeElement;
    if (!editor) return;
    const html = this.sanitize(editor.innerHTML);
    this.lastEmittedHtml = html;
    this.htmlChange.emit(html);
  }

  private syncFromInput(): void {
    const editor = this.editable?.nativeElement;
    if (!editor) return;
    if (this.html === this.lastEmittedHtml) {
      this.lastEmittedHtml = null;
      return;
    }
    const safeHtml = this.sanitize(this.html);
    if (editor.innerHTML !== safeHtml) editor.innerHTML = safeHtml;
  }

  private sanitize(html: string): string {
    return this.sanitizer.sanitize(SecurityContext.HTML, html) ?? '';
  }
}
