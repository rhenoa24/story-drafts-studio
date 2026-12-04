import {
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';

import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { StoryDataService } from '../../../core/services/story-data.service';
import { SceneMediaService } from '../../../core/services/scene-media.service';
import { EditModeService } from '../../../core/services/edit-mode.service';
import { Block, DialogueBlock, SceneBlock } from '../../../core/models';
import { IconComponent } from '../../../shared/icon/icon.component';
import { readableTextColor } from '../../../core/utils/color.util';
import { MarkdownService } from '../../../core/services/markdown.service';

@Component({
  selector: 'app-reading-mode',
  standalone: true,
  imports: [RouterLink, IconComponent],
  templateUrl: './reading-mode.component.html',
  styleUrl: './reading-mode.component.scss',
})
export class ReadingModeComponent implements OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly store = inject(StoryDataService);
  private readonly sceneMedia = inject(SceneMediaService);
  readonly markdown = inject(MarkdownService);
  readonly editMode = inject(EditModeService);

  /** Reactive route param - updates even when Angular reuses this component instance across /read/:id navigations. */
  private readonly paramMap = toSignal(this.route.paramMap);
  private readonly chapterId = computed(() => this.paramMap()?.get('id') ?? '');

  /** Number of blocks revealed so far. Blocks accumulate in the feed rather than replacing one another. */
  readonly revealedCount = signal(1);

  @ViewChild('scroller') private scroller?: ElementRef<HTMLDivElement>;

  constructor() {
    // Whenever the chapter changes (including a "Continue" link reusing this
    // same component instance), reset progress and jump the feed back to the top.
    effect(() => {
      this.chapterId();
      this.revealedCount.set(this.normalizeCount(1));
      const el = this.scroller?.nativeElement;
      if (el) el.scrollTop = 0;
    });

    effect(() => {
      this.sceneMedia.setScene(this.activeScene());
    });
  }

  ngOnDestroy(): void {
    this.sceneMedia.clearScene();
  }

  /**
   * Scene blocks render no card of their own in the feed - they only set the
   * backdrop strip - so they shouldn't cost a click or sit alone on screen.
   * Given a candidate reveal count, extends it forward past any scene block
   * (or run of consecutive scene blocks) that would otherwise be the last
   * thing revealed, so a scene always arrives together with the block after it.
   */
  private normalizeCount(count: number): number {
    const chapter = this.chapter();
    if (!chapter) return count;
    let n = count;
    while (n < chapter.blocks.length && chapter.blocks[n - 1]?.type === 'scene') {
      n++;
    }
    return n;
  }

  chapter() {
    return this.store.chapter(this.chapterId());
  }

  revealedBlocks(): Block[] {
    const chapter = this.chapter();
    if (!chapter) return [];
    return chapter.blocks.slice(0, this.revealedCount());
  }

  isComplete(): boolean {
    const chapter = this.chapter();
    return !!chapter && this.revealedCount() >= chapter.blocks.length;
  }

  /** The most recent Scene Block among the revealed blocks sets the active backdrop. */
  activeScene = computed<SceneBlock | undefined>(() => {
    const chapter = this.chapter();
    if (!chapter) return undefined;
    let scene: SceneBlock | undefined;
    for (let i = 0; i < this.revealedCount() && i < chapter.blocks.length; i++) {
      const b = chapter.blocks[i];
      if (b.type === 'scene') scene = b;
    }
    return scene;
  });

  nextChapterId(): string | undefined {
    const chapter = this.chapter();
    if (!chapter || chapter.collectionIds.length === 0) return undefined;
    const collection = this.store.collections().find((c) => c.id === chapter.collectionIds[0]);
    if (!collection) return undefined;
    const i = collection.chapterIds.indexOf(chapter.id);
    if (i === -1 || i === collection.chapterIds.length - 1) return undefined;
    return collection.chapterIds[i + 1];
  }

  advance(): void {
    const chapter = this.chapter();
    if (!chapter) return;
    if (this.revealedCount() < chapter.blocks.length) {
      this.revealedCount.update((n) => this.normalizeCount(n + 1));
      this.scrollToBottom();
    }
  }

  private scrollToBottom(): void {
    requestAnimationFrame(() => {
      const el = this.scroller?.nativeElement;
      if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    });
  }

  dialogueName(block: DialogueBlock): string {
    if (block.isUnknown) return '???';
    if (block.useCustomSpeaker) return block.speakerName?.trim() || 'Unknown';
    return this.characterName(block.characterId);
  }

  private characterName(id?: string): string {
    return (id ? this.store.characterMap().get(id)?.name : undefined) ?? 'Unknown';
  }

  private characterColor(id?: string): string {
    return (id ? this.store.characterMap().get(id)?.nameplateColor : undefined) ?? '#3A5A6E';
  }

  nameplateColor(block: DialogueBlock): string {
    return block.useCustomSpeaker ? block.nameplateColor || '#3A5A6E' : this.characterColor(block.characterId);
  }

  nameplateTextColor(block: DialogueBlock): string {
    return readableTextColor(this.nameplateColor(block));
  }

}
