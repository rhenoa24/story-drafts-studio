import { Component } from '@angular/core';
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
  isWelcomeScreen = false;
  editKeywordInvalid = false;

  constructor(
    private readonly store: StoryDataService,
    readonly editMode: EditModeService,
    private readonly backgroundMusic: BackgroundMusicService,
    router: Router,
  ) {
    router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event instanceof NavigationEnd) {
        let activatedRoute = router.routerState.snapshot.root;
        while (activatedRoute.firstChild) {
          activatedRoute = activatedRoute.firstChild;
        }
        const track = activatedRoute.data['bgm'];
        this.backgroundMusic.setTrack(typeof track === 'string' ? track : null);
      }
    });
  }

  submitEditUnlock(event: Event, keyword: string): void {
    event.preventDefault();
    this.editKeywordInvalid = !this.editMode.enableWithKeyword(keyword);
  }

  onRouteActivate(component: unknown): void {
    this.isWelcomeScreen = component instanceof WelcomeScreenComponent;
  }

  export(): void {
    void this.store.exportProjectFiles().catch((err) => console.error('Export failed', err));
  }
}
