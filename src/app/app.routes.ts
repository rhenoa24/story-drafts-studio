import { Routes } from '@angular/router';
import { editModeGuard } from './core/guards/edit-mode.guard';

import { CollectionListComponent } from './features/collections/collection-list/collection-list.component';
import { CharacterManagerComponent } from './features/characters/character-manager/character-manager.component';
import { ChapterListComponent } from './features/chapters/chapter-list/chapter-list.component';
import { WelcomeScreenComponent } from './features/welcome/welcome-screen/welcome-screen.component';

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
    path: 'characters/:id',
    loadComponent: () =>
      import('./features/characters/character-profile/character-profile.component').then(
        (component) => component.CharacterProfileComponent,
      ),
  },
  {
    path: 'chapters',
    component: ChapterListComponent,
  },
  {
    path: 'chapters/:id/edit',
    canActivate: [editModeGuard],
    loadComponent: () =>
      import('./features/chapters/chapter-editor/chapter-editor.component').then(
        (component) => component.ChapterEditorComponent,
      ),
  },
  {
    path: 'read/:id',
    loadComponent: () =>
      import('./features/reading/reading-mode/reading-mode.component').then(
        (component) => component.ReadingModeComponent,
      ),
  },
  { path: '**', redirectTo: '' },
];
