import { DOCUMENT } from '@angular/common';
import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  Output,
  inject,
} from '@angular/core';
import { StoryDataService } from '../../core/services/story-data.service';
import { IconComponent } from '../icon/icon.component';
import { CopyableColorSwatchComponent } from '../copyable-color-swatch/copyable-color-swatch.component';

interface ColorPreset {
  color: string;
  characterNames: string[];
}

function normalizeHexColor(value: string): string | null {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim());
  if (!match) return null;

  const hex =
    match[1].length === 3
      ? [...match[1]].map((digit) => digit + digit).join('')
      : match[1];
  return `#${hex.toUpperCase()}`;
}

@Component({
  selector: 'app-color-picker',
  standalone: true,
  templateUrl: './color-picker.component.html',
  styleUrl: './color-picker.component.scss',
  host: {
    '[class.open]': 'isOpen',
  },
  imports: [IconComponent, CopyableColorSwatchComponent],
})
export class ColorPickerComponent {
  @Input({ required: true }) color!: string;
  @Input() ariaLabel = 'Color';
  @Output() colorChange = new EventEmitter<string>();

  isOpen = false;
  activeTab: 'custom' | 'preset' = 'custom';
  clipboardError = '';

  private readonly document = inject(DOCUMENT);
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly store = inject(StoryDataService);

  get presets(): ColorPreset[] {
    const namesByColor = new Map<string, string[]>();
    for (const character of this.store.characters()) {
      const color = normalizeHexColor(character.nameplateColor ?? '');
      if (!color) continue;

      const names = namesByColor.get(color) ?? [];
      names.push(character.name);
      namesByColor.set(color, names);
    }

    return [...namesByColor].map(([color, characterNames]) => ({ color, characterNames }));
  }

  toggleOpen(): void {
    this.isOpen = !this.isOpen;
    this.clipboardError = '';
  }

  close(): void {
    this.isOpen = false;
  }

  @HostListener('document:click', ['$event'])
  closeOnOutsideClick(event: MouseEvent): void {
    if (this.isOpen && !event.composedPath().includes(this.host.nativeElement)) this.close();
  }

  @HostListener('document:keydown.escape')
  closeOnEscape(): void {
    this.close();
  }

  setCustomColor(event: Event): void {
    this.setColor((event.currentTarget as HTMLInputElement).value);
  }

  selectPreset(color: string): void {
    this.setColor(color);
    this.close();
  }

  async pasteFromClipboard(): Promise<void> {
    this.clipboardError = '';
    const clipboard = this.document.defaultView?.navigator.clipboard;
    if (!clipboard) {
      this.clipboardError = 'Clipboard access is unavailable in this browser context.';
      console.error('Could not read color from clipboard: Clipboard API is unavailable.');
      return;
    }

    try {
      const color = normalizeHexColor(await clipboard.readText());
      if (!color) {
        this.clipboardError = 'Clipboard text is not a valid hex color.';
        return;
      }
      this.setColor(color);
    } catch (error) {
      this.clipboardError = 'Could not read the clipboard. Check browser permissions.';
      console.error('Could not read color from clipboard.', error);
    }
  }

  private setColor(color: string): void {
    this.clipboardError = '';
    this.colorChange.emit(color);
  }
}
