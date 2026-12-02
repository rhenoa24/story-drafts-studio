import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, Input, inject, signal } from '@angular/core';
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
  private readonly destroyRef = inject(DestroyRef);
  private copyFeedbackTimer: ReturnType<typeof setTimeout> | undefined;
  readonly copied = signal(false);

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.copyFeedbackTimer !== undefined) clearTimeout(this.copyFeedbackTimer);
    });
  }

  get textColor(): string {
    return readableTextColor(this.color);
  }

  async copyColor(): Promise<void> {
    this.showCopiedFeedback();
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

  private showCopiedFeedback(): void {
    if (this.copied()) return;
    this.copied.set(true);
    if (this.copyFeedbackTimer !== undefined) clearTimeout(this.copyFeedbackTimer);
    this.copyFeedbackTimer = setTimeout(() => {
      this.copied.set(false);
      this.copyFeedbackTimer = undefined;
    }, 1000);
  }
}
