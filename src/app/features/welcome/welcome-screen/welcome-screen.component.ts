import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BackgroundMusicService } from '../../../core/services/background-music.service';

@Component({
  selector: 'app-welcome-screen',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './welcome-screen.component.html',
  styleUrl: './welcome-screen.component.scss',
})
export class WelcomeScreenComponent {
  showAudioPrompt = signal(false);
  musicError = signal<string | null>(null);

  constructor(private readonly backgroundMusic: BackgroundMusicService) {
    this.showAudioPrompt.set(!backgroundMusic.hasPromptBeenResolved);
  }

  async enableMusic(): Promise<void> {
    this.musicError.set(null);

    try {
      await this.backgroundMusic.enable();
      this.showAudioPrompt.set(false);
    } catch (error) {
      console.error('Could not play BGM', error);
      this.musicError.set('Music could not be played. Try again or continue without music.');
    }
  }

  continueWithoutMusic(): void {
    this.backgroundMusic.dismissPrompt();
    this.showAudioPrompt.set(false);
  }
}
