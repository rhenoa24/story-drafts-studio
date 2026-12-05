import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';
import { SceneBlock } from '../models';
import { BackgroundMusicService } from './background-music.service';
import { publicAssetUrl } from '../utils/public-asset-url.util';

@Injectable({ providedIn: 'root' })
export class SceneMediaService {
  private readonly document = inject(DOCUMENT);
  private readonly backgroundMusic = inject(BackgroundMusicService);

  setScene(scene: SceneBlock | undefined): void {
    const backgroundFilename = scene?.backgroundLabel?.trim();
    if (backgroundFilename) {
      const imageUrl = publicAssetUrl(
        `images/${backgroundFilename}`,
        this.document.baseURI,
      );
      this.document.body.style.setProperty('--app-background-image', `url("${imageUrl}")`);
      const opacity = scene?.backgroundOpacity ?? 20;
      const safeOpacity = Number.isFinite(opacity) ? Math.min(100, Math.max(0, opacity)) : 20;
      this.document.body.style.setProperty('--app-background-opacity', `${safeOpacity}%`);
    } else {
      this.clearBackgroundImage();
    }

    const musicFilename = scene?.musicFilename?.trim();
    this.backgroundMusic.setSceneTrack(musicFilename ? `music/${musicFilename}` : null);
  }

  clearScene(): void {
    this.clearBackgroundImage();
    this.backgroundMusic.setSceneTrack(null);
  }

  private clearBackgroundImage(): void {
    this.document.body.style.removeProperty('--app-background-image');
    this.document.body.style.removeProperty('--app-background-opacity');
  }
}
