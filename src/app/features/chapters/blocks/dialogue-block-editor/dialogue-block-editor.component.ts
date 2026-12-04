import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DialogueBlock, Character } from '../../../../core/models';
import { ColorPickerComponent } from '../../../../shared/color-picker/color-picker.component';
import { MarkdownEditorComponent } from '../../../../shared/markdown-editor/markdown-editor.component';

@Component({
  selector: 'app-dialogue-block-editor',
  standalone: true,
  imports: [FormsModule, ColorPickerComponent, MarkdownEditorComponent],
  templateUrl: './dialogue-block-editor.component.html',
  styleUrl: './dialogue-block-editor.component.scss',
})
export class DialogueBlockEditorComponent {
  @Input({ required: true }) block!: DialogueBlock;
  @Input({ required: true }) characters!: Character[];
  @Output() patch = new EventEmitter<Partial<DialogueBlock>>();
}
