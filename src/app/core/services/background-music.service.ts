import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';
import { publicAssetUrl } from '../utils/public-asset-url.util';

@Injectable({ providedIn: 'root' })
export class BackgroundMusicService {
  private readonly document = inject(DOCUMENT);
  private bgm: HTMLAudioElement | null = null;
  private activeTrack: string | null = null;
  private pageTrack: string | null = null;
  private sceneTrack: string | null = null;
  private readonly volume = 0.15;
  private readonly fadeOutDelay = 0;
  private fadeFrame: number | null = null;
  private fadeOutTimeout: ReturnType<typeof setTimeout> | null = null;
  private transitionId = 0;
  private isEnabled = false;
  private promptResolved = false;

  get hasPromptBeenResolved(): boolean {
    return this.promptResolved;
  }

  async enable(track?: string): Promise<void> {
    if (track) {
      this.sceneTrack = track;
      if (this.isEnabled) {
        this.applyTrack(track);
        return;
      }
    } else if (this.isEnabled) {
      return;
    }

    const selectedTrack = this.sceneTrack ?? this.pageTrack ?? this.activeTrack;
    if (!selectedTrack) {
      this.isEnabled = true;
      this.promptResolved = true;
      return;
    }

    const transitionId = ++this.transitionId;
    this.cancelFadeOutDelay();
    this.cancelFade();

    const bgm = this.createAudio(selectedTrack);
    this.bgm = bgm;
    this.activeTrack = selectedTrack;
    this.isEnabled = true;

    try {
      await this.playWithRetry(bgm, transitionId);
    } catch (error) {
      if (this.bgm === bgm) {
        this.isEnabled = false;
        this.cancelFadeOutDelay();
        this.cancelFade();
        this.bgm = null;
        this.activeTrack = this.sceneTrack ?? this.pageTrack;
      }
      throw error;
    }

    this.promptResolved = true;
    if (transitionId === this.transitionId && this.bgm === bgm) {
      this.fadeTo(this.volume);
    }
  }

  dismissPrompt(): void {
    this.promptResolved = true;
  }

  setTrack(track: string | null): void {
    this.pageTrack = track;
    this.applyTrack(this.sceneTrack ?? track);
  }

  setSceneTrack(track: string | null): void {
    this.sceneTrack = track;
    this.applyTrack(track ?? this.pageTrack);
  }

  private applyTrack(track: string | null): void {
    const transitionId = ++this.transitionId;
    this.cancelFadeOutDelay();

    if (!this.isEnabled) {
      this.activeTrack = track;
      return;
    }

    if (track === this.activeTrack) {
      if (this.bgm) this.fadeTo(this.volume);
      return;
    }

    if (!this.bgm) {
      this.activeTrack = track;
      if (track) this.startTrack(track, transitionId);
      return;
    }

    this.cancelFade();
    this.fadeOutTimeout = setTimeout(() => {
      this.fadeOutTimeout = null;
      if (transitionId !== this.transitionId) return;

      this.fadeTo(0, 300, () => {
        if (transitionId !== this.transitionId) return;
        this.bgm?.pause();
        this.bgm = null;
        this.activeTrack = null;
        if (track) this.startTrack(track, transitionId);
      });
    }, this.fadeOutDelay);
  }

  private createAudio(track: string): HTMLAudioElement {
    const bgm = new Audio(publicAssetUrl(track, this.document.baseURI));
    bgm.loop = true;
    bgm.volume = 0;
    return bgm;
  }

  private startTrack(track: string, transitionId: number): void {
    const bgm = this.createAudio(track);
    this.bgm = bgm;
    this.activeTrack = track;

    void this.playWithRetry(bgm, transitionId)
      .then(() => {
        if (transitionId === this.transitionId && this.bgm === bgm) {
          this.fadeTo(this.volume);
        }
      })
      .catch((error) => {
        console.error('Could not play BGM', error);
        if (this.bgm === bgm) {
          this.bgm = null;
          this.activeTrack = null;
        }
      });
  }

  private async playWithRetry(bgm: HTMLAudioElement, transitionId: number): Promise<void> {
    const maxRetries = 2;

    for (let retry = 0; ; retry++) {
      try {
        await bgm.play();
        return;
      } catch (error) {
        if (retry >= maxRetries || !this.isRetryablePlaybackError(error, bgm, transitionId)) {
          throw error;
        }

        await new Promise((resolve) => setTimeout(resolve, 250 * (retry + 1)));
        if (transitionId !== this.transitionId || this.bgm !== bgm) return;
        bgm.load();
      }
    }
  }

  private isRetryablePlaybackError(
    error: unknown,
    bgm: HTMLAudioElement,
    transitionId: number,
  ): boolean {
    if (transitionId !== this.transitionId || this.bgm !== bgm) return false;
    return (
      bgm.error?.code === MediaError.MEDIA_ERR_NETWORK ||
      (error instanceof Error && error.name === 'NetworkError')
    );
  }

  private cancelFadeOutDelay(): void {
    if (this.fadeOutTimeout !== null) {
      clearTimeout(this.fadeOutTimeout);
      this.fadeOutTimeout = null;
    }
  }

  private cancelFade(): void {
    if (this.fadeFrame !== null) {
      cancelAnimationFrame(this.fadeFrame);
      this.fadeFrame = null;
    }
  }

  private fadeTo(targetVolume: number, duration = 600, onComplete?: () => void): void {
    this.cancelFade();

    const bgm = this.bgm;
    if (!bgm) {
      onComplete?.();
      return;
    }

    const startingVolume = bgm.volume;
    const startTime = performance.now();

    const updateVolume = (currentTime: number): void => {
      if (this.bgm !== bgm) return;

      const progress = Math.max(0, Math.min((currentTime - startTime) / duration, 1));
      const nextVolume = startingVolume + (targetVolume - startingVolume) * progress;
      bgm.volume = Math.max(0, Math.min(nextVolume, 1));

      if (progress < 1) {
        this.fadeFrame = requestAnimationFrame(updateVolume);
      } else {
        this.fadeFrame = null;
        onComplete?.();
      }
    };

    this.fadeFrame = requestAnimationFrame(updateVolume);
  }
}
