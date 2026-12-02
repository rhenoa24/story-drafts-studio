import { DOCUMENT } from '@angular/common';
import { Component, Input, inject } from '@angular/core';
import { readableTextColor } from '../../core/utils/color.util';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-copyable-color-swatch',
  standalone: true,
  templateUrl: './copyable-color-swatch.component.html',
  styleUrl: './copyable-color-swatch.component.scss',
  imports: [IconComponent],
})
export class CopyableColorSwatchComponent {
  @Input({ required: true }) color!: string;
  @Input() showHex = false;

  private readonly document = inject(DOCUMENT);

  get textColor(): string {
    return readableTextColor(this.color);
  }

  async copyColor(): Promise<void> {
    const clipboard = this.document.defaultView?.navigator.clipboard;
    if (!clipboard) {
      console.error('Could not copy color to clipboard: Clipboard API is unavailable.');
      return;
    }

    try {
      await clipboard.writeText(this.color);
    } catch (error) {
      console.error('Could not copy color to clipboard.', error);
    }
  }
}
