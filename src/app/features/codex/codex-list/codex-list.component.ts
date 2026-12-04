import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CodexArticle } from '../../../core/models';
import { EditModeService } from '../../../core/services/edit-mode.service';
import { StoryDataService } from '../../../core/services/story-data.service';
import { IconComponent } from '../../../shared/icon/icon.component';

@Component({
  selector: 'app-codex-list',
  standalone: true,
  imports: [RouterLink, IconComponent],
  templateUrl: './codex-list.component.html',
  styleUrl: './codex-list.component.scss',
})
export class CodexListComponent {
  readonly store = inject(StoryDataService);
  readonly editMode = inject(EditModeService);

  addArticle(): void {
    const title = prompt('New article title?', 'Untitled Article');
    if (!title?.trim()) return;
    this.store.addCodexArticle(title.trim());
  }

  remove(article: CodexArticle): void {
    if (!confirm(`Delete "${article.title}"? This cannot be undone.`)) return;
    this.store.deleteCodexArticle(article.id);
  }
}
