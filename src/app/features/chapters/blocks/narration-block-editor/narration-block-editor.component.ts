import { Component, EventEmitter, Input, Output } from '@angular/core';
import { NarrationBlock } from '../../../../core/models';
import { MarkdownEditorComponent } from '../../../../shared/markdown-editor/markdown-editor.component';

@Component({
  selector: 'app-narration-block-editor',
  standalone: true,
  imports: [MarkdownEditorComponent],
  templateUrl: './narration-block-editor.component.html',
  styleUrl: './narration-block-editor.component.scss',
})
export class NarrationBlockEditorComponent {
  @Input({ required: true }) block!: NarrationBlock;
  @Output() patch = new EventEmitter<Partial<NarrationBlock>>();
}
