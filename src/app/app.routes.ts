import { Routes } from '@angular/router';
import { editModeGuard } from './core/guards/edit-mode.guard';

import { CollectionListComponent } from './features/collections/collection-list/collection-list.component';
import { CharacterManagerComponent } from './features/characters/character-manager/character-manager.component';
import { ChapterListComponent } from './features/chapters/chapter-list/chapter-list.component';
import { WelcomeScreenComponent } from './features/welcome/welcome-screen/welcome-screen.component';
import { CharacterProfileComponent } from './features/characters/character-profile/character-profile.component';
import { CodexListComponent } from './features/codex/codex-list/codex-list.component';
import { CodexArticleComponent } from './features/codex/codex-article/codex-article.component';
import { ChapterEditorComponent } from './features/chapters/chapter-editor/chapter-editor.component';
import { ReadingModeComponent } from './features/reading/reading-mode/reading-mode.component';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    component: WelcomeScreenComponent,
    data: { bgm: 'music/kokoro.ogg' },
  },
  {
    path: 'collections',
    component: CollectionListComponent,
  },
  {
    path: 'characters',
    component: CharacterManagerComponent,
  },
  {
    path: 'chapters',
    component: ChapterListComponent,
  },
  {
    path: 'codex',
    component: CodexListComponent,
  },
  //
  {
    path: 'read/:id',
    component: ReadingModeComponent,
  },
  //
  {
    path: 'chapters/:id/edit',
    canActivate: [editModeGuard],
    component: ChapterEditorComponent,
  },
  {
    path: 'characters/:id',
    component: CharacterProfileComponent
  },
  {
    path: 'codex/:id',
    component: CodexArticleComponent,
  },
  //
  { path: '**', redirectTo: '' },
];
