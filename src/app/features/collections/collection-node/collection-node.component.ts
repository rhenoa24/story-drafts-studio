import { Component, EventEmitter, Input, Output, effect, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Collection, Chapter } from '../../../core/models';
import { StoryDataService } from '../../../core/services/story-data.service';
import { BackgroundMusicService } from '../../../core/services/background-music.service';
import { EditModeService } from '../../../core/services/edit-mode.service';
import { readableTextColor } from '../../../core/utils/color.util';
import { IconComponent } from '../../../shared/icon/icon.component';
import { ColorPickerComponent } from '../../../shared/color-picker/color-picker.component';

@Component({
  selector: 'app-collection-node',
  standalone: true,
  imports: [RouterLink, CollectionNodeComponent, IconComponent, ColorPickerComponent],
  templateUrl: './collection-node.component.html',
  styleUrl: './collection-node.component.scss',
})
export class CollectionNodeComponent {
  @Input({ required: true }) collection!: Collection;
  @Input() rootIndex?: number;
  @Input() rootCount = 0;
  @Output() changed = new EventEmitter<void>();

  private readonly _isEditingThisNode = signal(false);
  readonly isEditingThisNode = this._isEditingThisNode.asReadonly();

  constructor(
    private readonly store: StoryDataService,
    readonly editMode: EditModeService,
    private readonly backgroundMusic: BackgroundMusicService,
  ) {
    effect(() => {
      if (!this.editMode.isEditModeEnabled()) this._isEditingThisNode.set(false);
    });
  }

  enableMusicForRead(chapterId: string): void {
    const track = this.initialSceneTrack(chapterId);
    void this.backgroundMusic.enable(track ? `music/${track}` : undefined).catch((error) => {
      console.error('Could not enable BGM before reading', error);
    });
  }

  private initialSceneTrack(chapterId: string): string | undefined {
    const chapter = this.store.chapter(chapterId);
    if (!chapter) return undefined;

    let index = 0;
    let track: string | undefined;
    while (index < chapter.blocks.length) {
      const block = chapter.blocks[index];
      if (!block || block.type !== 'scene') break;
      track = block.musicFilename?.trim() || undefined;
      index++;
    }

    return track;
  }

  toggleNodeEdit(): void {
    this._isEditingThisNode.update((editing) => !editing);
  }

  updateSpineColor(spineColor: string): void {
    this.store.setCollectionSpineColor(this.collection.id, spineColor);
    this.changed.emit();
  }

  spineTextColor(color: string): string {
    return readableTextColor(color);
  }

  get chapters(): Chapter[] {
    return this.store.chaptersIn(this.collection.id);
  }

  get children(): Collection[] {
    return this.store.childCollectionsOf(this.collection.id);
  }

  rename(): void {
    const name = prompt('Rename collection to?', this.collection.name);
    if (!name || name === this.collection.name) return;
    this.store.renameCollection(this.collection.id, name);
    this.changed.emit();
  }

  addSubCollection(): void {
    const name = prompt('New sub-collection name?', 'New Collection');
    if (!name) return;
    this.store.addCollection(name, this.collection.id);
    this.changed.emit();
  }

  addChapter(): void {
    const title = prompt('New chapter title?', 'Untitled Chapter');
    if (!title) return;
    this.store.addChapter(title, this.collection.id);
    this.changed.emit();
  }

  remove(): void {
    if (!confirm(`Delete "${this.collection.name}"? Chapters are kept but unlinked.`)) return;
    this.store.deleteCollection(this.collection.id);
    this.changed.emit();
  }

  moveChapterUp(index: number): void {
    if (index <= 0) return;
    this.store.moveChapterInCollection(this.collection.id, index, index - 1);
    this.changed.emit();
  }

  moveChapterDown(index: number): void {
    if (index >= this.chapters.length - 1) return;
    this.store.moveChapterInCollection(this.collection.id, index, index + 1);
    this.changed.emit();
  }

  moveSubCollectionUp(index: number): void {
    if (index <= 0) return;
    this.store.moveCollectionInParent(this.collection.id, index, index - 1);
    this.changed.emit();
  }

  moveSubCollectionDown(index: number): void {
    if (index >= this.children.length - 1) return;
    this.store.moveCollectionInParent(this.collection.id, index, index + 1);
    this.changed.emit();
  }

  moveRootCollectionUp(): void {
    if (this.rootIndex === undefined || this.rootIndex <= 0) return;
    this.store.moveCollectionInParent(null, this.rootIndex, this.rootIndex - 1);
    this.changed.emit();
  }

  moveRootCollectionDown(): void {
    if (this.rootIndex === undefined || this.rootIndex >= this.rootCount - 1) return;
    this.store.moveCollectionInParent(null, this.rootIndex, this.rootIndex + 1);
    this.changed.emit();
  }
}
