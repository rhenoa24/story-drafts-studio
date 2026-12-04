import { DOCUMENT } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Character } from '../../../core/models';
import { StoryDataService } from '../../../core/services/story-data.service';
import { readableTextColor } from '../../../core/utils/color.util';
import { EditModeService } from '../../../core/services/edit-mode.service';
import { IconComponent } from '../../../shared/icon/icon.component';
import { publicAssetUrl } from '../../../core/utils/public-asset-url.util';

@Component({
  selector: 'app-character-manager',
  standalone: true,
  imports: [RouterLink, IconComponent],
  templateUrl: './character-manager.component.html',
  styleUrl: './character-manager.component.scss',
})
export class CharacterManagerComponent {
  private readonly document = inject(DOCUMENT);

  constructor(
    readonly store: StoryDataService,
    readonly editMode: EditModeService,
  ) { }

  add(): void {
    const name = prompt('New character name?', 'New Character');
    if (!name) return;
    this.store.addCharacter(name);
  }

  remove(character: Character): void {
    if (!confirm(`Delete "${character.name}"? This cannot be undone.`)) return;
    this.store.deleteCharacter(character.id);
  }

  nameplateTextColor(color: string): string {
    return readableTextColor(color);
  }

  profilePhotoUrl(filename: string): string | null {
    const safeFilename = filename.trim();
    if (!safeFilename || safeFilename.includes('/') || safeFilename.includes('\\')) return null;
    return publicAssetUrl(`images/profile/${safeFilename}`, this.document.baseURI);
  }
}
