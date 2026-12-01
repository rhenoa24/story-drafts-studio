import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SceneBlock } from '../../../../core/models';

@Component({
  selector: 'app-scene-block-editor',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './scene-block-editor.component.html',
  styleUrl: './scene-block-editor.component.scss'
})
export class SceneBlockEditorComponent {
  readonly backgroundOptions = [
    'city.jpg',
    'creek.jpg',
    'forest.jpg',
    'lab.jpg',
    'menu.jpg',
    'ruins.jpg',
    'sunrise.jpg',
    'sunset.jpg',
    'underwater.jpg',
  ];
  readonly musicOptions = [
    'argyll.ogg',
    'atlas.ogg',
    'gladius.ogg',
    'kokoro.ogg',
    'niro.ogg',
    'nona.ogg',
    'octavio.ogg',
    'saburo.ogg',
    'ventus.ogg',
  ];

  @Input({ required: true }) block!: SceneBlock;
  @Output() patch = new EventEmitter<Partial<SceneBlock>>();
}
