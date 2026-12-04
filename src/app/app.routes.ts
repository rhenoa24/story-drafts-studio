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
    data: { bgm: 'music/rain_stops_goodbye.ogg' },
  },
  {
    path: 'characters',
    component: CharacterManagerComponent,
    data: { bgm: 'music/rain_stops_goodbye.ogg' },
  },
  {
    path: 'chapters',
    component: ChapterListComponent,
    data: { bgm: 'music/rain_stops_goodbye.ogg' },
  },
  {
    path: 'codex',
    component: CodexListComponent,
    data: { bgm: 'music/rain_stops_goodbye.ogg' },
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
    data: { bgm: 'music/rain_stops_goodbye.ogg' },
  },
  {
    path: 'characters/:id',
    component: CharacterProfileComponent,
    data: { bgm: 'music/rain_stops_goodbye.ogg' },
  },
  {
    path: 'codex/:id',
    component: CodexArticleComponent,
    data: { bgm: 'music/rain_stops_goodbye.ogg' },
  },
  //
  { path: '**', redirectTo: '' },
];
