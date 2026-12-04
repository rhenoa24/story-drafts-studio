import { DOCUMENT } from '@angular/common';
import { Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { StoryDataService } from './core/services/story-data.service';
import { EditModeService } from './core/services/edit-mode.service';
import { BackgroundMusicService } from './core/services/background-music.service';
import { WelcomeScreenComponent } from './features/welcome/welcome-screen/welcome-screen.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly document = inject(DOCUMENT);

  isWelcomeScreen = false;
  editKeywordInvalid = false;

  constructor(
    private readonly store: StoryDataService,
    readonly editMode: EditModeService,
    private readonly backgroundMusic: BackgroundMusicService,
    private readonly router: Router,
  ) {
    this.router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event instanceof NavigationEnd) {
        this.scrollToTop();
        let activatedRoute = this.router.routerState.snapshot.root;
        while (activatedRoute.firstChild) {
          activatedRoute = activatedRoute.firstChild;
        }
        const track = activatedRoute.data['bgm'];
        this.backgroundMusic.setTrack(typeof track === 'string' ? track : null);
      }
    });
  }

  private scrollToTop(): void {
    const view = this.document.defaultView;
    if (!view) return;

    view.requestAnimationFrame(() => {
      const main = this.document.querySelector<HTMLElement>('.shell-main');
      if (main) {
        main.scrollTop = 0;
        main.scrollLeft = 0;
      }
      view.scrollTo(0, 0);
    });
  }

  submitEditUnlock(event: Event, keyword: string): void {
    event.preventDefault();
    this.editKeywordInvalid = !this.editMode.unlockEditModeToggle(keyword);
  }

  toggleEditMode(): void {
    this.editMode.toggleEditMode();
    if (!this.editMode.isEditModeEnabled() && this.router.url.includes('/edit')) {
      void this.router.navigate(['/chapters']);
    }
  }

  onRouteActivate(component: unknown): void {
    this.isWelcomeScreen = component instanceof WelcomeScreenComponent;
  }

  export(): void {
    void this.store.exportProjectFiles().catch((err) => console.error('Export failed', err));
  }
}
