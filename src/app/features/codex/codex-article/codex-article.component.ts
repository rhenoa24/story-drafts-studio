import { DOCUMENT } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  CodexArticle,
  CodexPhotoSection,
  CodexSection,
  CodexTextSection,
} from '../../../core/models';
import { EditModeService } from '../../../core/services/edit-mode.service';
import { MarkdownService } from '../../../core/services/markdown.service';
import { StoryDataService } from '../../../core/services/story-data.service';
import { publicAssetUrl } from '../../../core/utils/public-asset-url.util';
import { ColorPickerComponent } from '../../../shared/color-picker/color-picker.component';
import { IconComponent } from '../../../shared/icon/icon.component';
import { MarkdownEditorComponent } from '../../../shared/markdown-editor/markdown-editor.component';

@Component({
  selector: 'app-codex-article',
  standalone: true,
  imports: [FormsModule, RouterLink, IconComponent, MarkdownEditorComponent, ColorPickerComponent],
  templateUrl: './codex-article.component.html',
  styleUrl: './codex-article.component.scss',
})
export class CodexArticleComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly routeParams = toSignal(this.route.paramMap);
  private readonly routeQueryParams = toSignal(this.route.queryParamMap);

  readonly store = inject(StoryDataService);
  readonly editMode = inject(EditModeService);
  readonly markdown = inject(MarkdownService);
  readonly isEditing = signal(false);
  readonly article = computed(() => {
    const id = this.routeParams()?.get('id');
    return this.store.codex().find((item) => item.id === id);
  });

  constructor() {
    effect(() => {
      if (!this.editMode.isEditModeEnabled()) {
        this.isEditing.set(false);
      } else if (this.routeQueryParams()?.get('edit') === 'true') {
        this.isEditing.set(true);
      }
    });
  }

  toggleEditing(): void {
    if (!this.editMode.isEditModeEnabled()) return;
    this.isEditing.update((editing) => !editing);
  }

  updateArticle(id: string, patch: Partial<CodexArticle>): void {
    this.store.updateCodexArticle(id, patch);
  }

  setNameplateColor(id: string, nameplateColor: string): void {
    this.updateArticle(id, { nameplateColor });
  }

  addTextSection(article: CodexArticle): void {
    this.updateArticle(article.id, {
      sections: [...article.sections, { type: 'text', heading: '', markdown: '' }],
    });
  }

  addPhotoSection(article: CodexArticle): void {
    this.updateArticle(article.id, {
      sections: [...article.sections, { type: 'photo', filename: '', caption: '' }],
    });
  }

  updateTextSection(article: CodexArticle, index: number, patch: Partial<CodexTextSection>): void {
    const sections = [...article.sections];
    const section = sections[index];
    if (!section || section.type !== 'text') return;
    sections[index] = { ...section, ...patch };
    this.updateArticle(article.id, { sections });
  }

  updatePhotoSection(
    article: CodexArticle,
    index: number,
    patch: Partial<CodexPhotoSection>,
  ): void {
    const sections = [...article.sections];
    const section = sections[index];
    if (!section || section.type !== 'photo') return;
    sections[index] = { ...section, ...patch };
    this.updateArticle(article.id, { sections });
  }

  moveSection(article: CodexArticle, index: number, offset: -1 | 1): void {
    const target = index + offset;
    if (!Number.isInteger(index) || index < 0 || target < 0 || target >= article.sections.length) {
      return;
    }

    const sections = [...article.sections];
    [sections[index], sections[target]] = [sections[target], sections[index]];
    this.updateArticle(article.id, { sections });
  }

  removeSection(article: CodexArticle, index: number): void {
    this.updateArticle(article.id, {
      sections: article.sections.filter((_, sectionIndex) => sectionIndex !== index),
    });
  }

  hasSectionContent(section: CodexSection): boolean {
    if (section.type === 'text') return !!section.heading.trim() || !!section.markdown.trim();
    return !!section.filename.trim();
  }

  photoUrl(filename: string): string | null {
    const safeFilename = filename.trim();
    if (!safeFilename || safeFilename.includes('/') || safeFilename.includes('\\')) return null;
    return publicAssetUrl(`images/${safeFilename}`, this.document.baseURI);
  }

  deleteArticle(article: CodexArticle): void {
    if (!confirm(`Delete "${article.title}"? This cannot be undone.`)) return;
    this.store.deleteCodexArticle(article.id);
    void this.router.navigate(['/codex']);
  }
}
