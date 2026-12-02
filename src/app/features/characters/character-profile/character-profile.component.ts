import { DOCUMENT } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  Character,
  CharacterColorCategory,
  CharacterConceptSection,
  CharacterProfileField,
  CharacterRelationship,
} from '../../../core/models';
import { EditModeService } from '../../../core/services/edit-mode.service';
import { StoryDataService } from '../../../core/services/story-data.service';
import { publicAssetUrl } from '../../../core/utils/public-asset-url.util';
import { IconComponent } from '../../../shared/icon/icon.component';
import { MarkdownEditorComponent } from '../../../shared/markdown-editor/markdown-editor.component';
import { CopyableColorSwatchComponent } from '../../../shared/copyable-color-swatch/copyable-color-swatch.component';
import { MarkdownService } from '../../../core/services/markdown.service';
import { ColorPickerComponent } from '../../../shared/color-picker/color-picker.component';

type FieldCollection = 'information' | 'battle';

@Component({
  selector: 'app-character-profile',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    IconComponent,
    MarkdownEditorComponent,
    CopyableColorSwatchComponent,
    ColorPickerComponent,
  ],
  templateUrl: './character-profile.component.html',
  styleUrl: './character-profile.component.scss',
})
export class CharacterProfileComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly routeParams = toSignal(this.route.paramMap);

  readonly store = inject(StoryDataService);
  readonly editMode = inject(EditModeService);
  readonly markdown = inject(MarkdownService);
  readonly isEditing = signal(false);
  readonly character = computed(() => {
    const id = this.routeParams()?.get('id');
    return this.store.characters().find((item) => item.id === id);
  });

  constructor() {
    effect(() => {
      if (!this.editMode.isEditModeEnabled()) this.isEditing.set(false);
    });
  }

  toggleProfileEditing(): void {
    if (!this.editMode.isEditModeEnabled()) return;
    this.isEditing.update((editing) => !editing);
  }

  updateCharacter(id: string, patch: Partial<Character>): void {
    this.store.updateCharacter(id, patch);
  }

  deleteCharacter(id: string): void {
    this.store.deleteCharacter(id);
    void this.router.navigate(['/characters']);
  }

  profilePhotoUrl(filename: string): string | null {
    const safeFilename = filename.trim();
    if (!safeFilename || safeFilename.includes('/') || safeFilename.includes('\\')) return null;
    return publicAssetUrl(`images/profile/${safeFilename}`, this.document.baseURI);
  }

  hasAnyColor(character: Character): boolean {
    return character.colorSheet.some((category) => category.colors.length > 0);
  }

  hasInformation(character: Character): boolean {
    return (
      character.information.some((field) => field.label.trim() && field.value.trim()) ||
      character.relationships.some((relationship) =>
        this.relatedCharacter(relationship.characterId),
      )
    );
  }

  hasBattle(character: Character): boolean {
    return character.battle.some((field) => field.label.trim() && field.value.trim());
  }

  hasConcept(character: Character): boolean {
    return character.concept.some(
      (section) => section.heading.trim() || this.hasMarkdownContent(section.markdown),
    );
  }

  hasMarkdownContent(markdown: string): boolean {
    return markdown.trim().length > 0;
  }

  relatedCharacter(id: string): Character | undefined {
    return this.store.characters().find((item) => item.id === id);
  }

  addColorCategory(character: Character): void {
    this.updateCharacter(character.id, {
      colorSheet: [...character.colorSheet, { name: 'New category', colors: [] }],
    });
  }

  updateColorCategory(
    character: Character,
    index: number,
    patch: Partial<CharacterColorCategory>,
  ): void {
    const colorSheet = [...character.colorSheet];
    colorSheet[index] = { ...colorSheet[index], ...patch };
    this.updateCharacter(character.id, { colorSheet });
  }

  removeColorCategory(character: Character, index: number): void {
    this.updateCharacter(character.id, {
      colorSheet: character.colorSheet.filter((_, itemIndex) => itemIndex !== index),
    });
  }

  addColor(character: Character, categoryIndex: number): void {
    const colorSheet = [...character.colorSheet];
    colorSheet[categoryIndex] = {
      ...colorSheet[categoryIndex],
      colors: [...colorSheet[categoryIndex].colors, '#ffffff'],
    };
    this.updateCharacter(character.id, { colorSheet });
  }

  updateColor(
    character: Character,
    categoryIndex: number,
    colorIndex: number,
    color: string,
  ): void {
    const colorSheet = [...character.colorSheet];
    const colors = [...colorSheet[categoryIndex].colors];
    colors[colorIndex] = color;
    colorSheet[categoryIndex] = { ...colorSheet[categoryIndex], colors };
    this.updateCharacter(character.id, { colorSheet });
  }

  removeColor(character: Character, categoryIndex: number, colorIndex: number): void {
    const colorSheet = [...character.colorSheet];
    colorSheet[categoryIndex] = {
      ...colorSheet[categoryIndex],
      colors: colorSheet[categoryIndex].colors.filter((_, itemIndex) => itemIndex !== colorIndex),
    };
    this.updateCharacter(character.id, { colorSheet });
  }

  addField(character: Character, collection: FieldCollection): void {
    this.updateCharacter(character.id, {
      [collection]: [...character[collection], { label: 'New field', value: '' }],
    });
  }

  updateField(
    character: Character,
    collection: FieldCollection,
    index: number,
    patch: Partial<CharacterProfileField>,
  ): void {
    const fields = [...character[collection]];
    fields[index] = { ...fields[index], ...patch };
    this.updateCharacter(character.id, { [collection]: fields });
  }

  moveField(
    character: Character,
    collection: FieldCollection,
    index: number,
    offset: -1 | 1,
  ): void {
    this.updateCharacter(character.id, {
      [collection]: this.moveItem(character[collection], index, offset),
    });
  }

  removeField(character: Character, collection: FieldCollection, index: number): void {
    this.updateCharacter(character.id, {
      [collection]: character[collection].filter((_, itemIndex) => itemIndex !== index),
    });
  }

  addRelationship(character: Character): void {
    this.updateCharacter(character.id, {
      relationships: [...character.relationships, { characterId: '', type: '' }],
    });
  }

  updateRelationship(
    character: Character,
    index: number,
    patch: Partial<CharacterRelationship>,
  ): void {
    const relationships = [...character.relationships];
    relationships[index] = { ...relationships[index], ...patch };
    this.updateCharacter(character.id, { relationships });
  }

  removeRelationship(character: Character, index: number): void {
    this.updateCharacter(character.id, {
      relationships: character.relationships.filter((_, itemIndex) => itemIndex !== index),
    });
  }

  moveRelationship(character: Character, index: number, offset: -1 | 1): void {
    this.updateCharacter(character.id, {
      relationships: this.moveItem(character.relationships, index, offset),
    });
  }

  addConcept(character: Character): void {
    this.updateCharacter(character.id, {
      concept: [...character.concept, { heading: 'New section', markdown: '' }],
    });
  }

  updateConcept(
    character: Character,
    index: number,
    patch: Partial<CharacterConceptSection>,
  ): void {
    const concept = [...character.concept];
    concept[index] = { ...concept[index], ...patch };
    this.updateCharacter(character.id, { concept });
  }

  removeConcept(character: Character, index: number): void {
    this.updateCharacter(character.id, {
      concept: character.concept.filter((_, itemIndex) => itemIndex !== index),
    });
  }

  moveConcept(character: Character, index: number, offset: -1 | 1): void {
    this.updateCharacter(character.id, {
      concept: this.moveItem(character.concept, index, offset),
    });
  }

  private moveItem<T>(items: readonly T[], index: number, offset: -1 | 1): T[] {
    const target = index + offset;
    if (!Number.isInteger(index) || index < 0 || target < 0 || target >= items.length) {
      return [...items];
    }

    const reordered = [...items];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    return reordered;
  }
}
