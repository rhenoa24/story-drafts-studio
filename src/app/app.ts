import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { StoryDataService } from './core/services/story-data.service';
import { EditModeService } from './core/services/edit-mode.service';
import { WelcomeScreenComponent } from './features/welcome/welcome-screen/welcome-screen.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  isWelcomeScreen = false;

  constructor(
    private readonly store: StoryDataService,
    readonly editMode: EditModeService,
  ) {}

  onRouteActivate(component: unknown): void {
    this.isWelcomeScreen = component instanceof WelcomeScreenComponent;
  }

  export(): void {
    void this.store.exportProjectFiles().catch((err) => console.error('Export failed', err));
  }
}
