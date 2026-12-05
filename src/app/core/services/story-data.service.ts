import { DOCUMENT } from '@angular/common';
import { Injectable, computed, inject, signal } from '@angular/core';
import JSZip from 'jszip';
import {
  Block,
  BlockType,
  Chapter,
  Character,
  Collection,
  CodexArticle,
  createEmptyBlock,
  DEFAULT_COLLECTION_SPINE_COLOR,
} from '../models';
import { SEED_CHAPTERS, SEED_CHARACTERS, SEED_COLLECTIONS } from './seed-data';
import { legacyHtmlToMarkdown } from '../utils/legacy-html-to-markdown.util';

const STORAGE_KEY = 'story-drafts-studio:v1';

/** Where published JSON lives, relative to the app's <base href>. Copy the
 *  exported `story-data/` folder into your Angular project's `public/`
 *  directory so it ends up served at this same relative path. */
const STORY_DATA_PATH = 'story-data';

interface StoredState {
  collections: Collection[];
  chapters: Chapter[];
  characters: Character[];
  codex?: CodexArticle[];
}

interface Manifest {
  collectionIds: string[];
  chapterIds: string[];
  characterIds: string[];
  codexIds?: string[];
}

function newId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

function emptyCharacterProfile(): Pick<
  Character,
  'profilePhoto' | 'colorSheet' | 'information' | 'relationships' | 'battle' | 'concept'
> {
  return {
    profilePhoto: '',
    colorSheet: ['Hair', 'Eyes', 'Attire', 'Skin Tone'].map((name) => ({ name, colors: [] })),
    information: ['Gender', 'Race', 'Hometown', 'Affiliation', 'Occupation'].map((label) => ({
      label,
      value: '',
    })),
    relationships: [],
    battle: ['Clan Deity', 'Affinity', 'Weapon', 'Class', 'Role'].map((label) => ({ label, value: '' })),
    concept: [],
  };
}

function seedState(): StoredState {
  return {
    collections: structuredClone(SEED_COLLECTIONS),
    chapters: structuredClone(SEED_CHAPTERS),
    characters: structuredClone(SEED_CHARACTERS),
    codex: [],
  };
}

/**
 * Story Drafts Studio has no backend. This service is the single source of
 * truth for the active story on every host: it holds everything in signals.
 *
 * Published files provide the base data. If a browser-local draft exists,
 * it takes precedence on every host so editing can be resumed after a reload.
 * Mutations from the UI are available only while Edit Mode is enabled and are
 * mirrored to `localStorage` on each change.
 *
 * `exportProjectFiles()` writes the current draft back out as that same
 * `story-data/` file structure so it can be copied into `public/story-data/`
 * and committed to Git.
 *
 * Codex articles share the same published JSON and local-draft lifecycle as the other story data.
 *
 * A chapter's `collectionIds` and each `Collection.chapterIds` are kept as
 * two sides of the same relationship. Every mutator below that touches one
 * side updates the other in the same call, so callers never need to
 * reconcile them manually.
 */
@Injectable({ providedIn: 'root' })
export class StoryDataService {
  private readonly document = inject(DOCUMENT);
  private readonly _collections = signal<Collection[]>([]);
  private readonly _chapters = signal<Chapter[]>([]);
  private readonly _characters = signal<Character[]>([]);
  private readonly _codex = signal<CodexArticle[]>([]);
  private readonly _ready = signal(false);

  readonly collections = this._collections.asReadonly();
  readonly chapters = this._chapters.asReadonly();
  readonly characters = this._characters.asReadonly();
  readonly codex = this._codex.asReadonly();

  /** True once the initial load (localStorage draft or published files) has resolved. */
  readonly ready = this._ready.asReadonly();

  readonly characterMap = computed(() => {
    const map = new Map<string, Character>();
    for (const c of this._characters()) map.set(c.id, c);
    return map;
  });

  constructor() {
    void this.load();
  }

  // ---------- initial load ----------

  private async load(): Promise<void> {
    const published = await this.loadPublishedFiles();

    const draft = this.loadLocalDraft();
    if (draft && !draft.codex) draft.codex = published?.codex ?? [];
    this.applyState(draft ?? published ?? seedState());

    this._ready.set(true);
  }

  private normalizeBlock(block: Block): Block {
    if (block.type === 'scene') return block;
    const legacy = block as Block & { html?: string; markdown?: string };
    const { html, ...rest } = legacy;
    return {
      ...rest,
      markdown: legacy.markdown ?? legacyHtmlToMarkdown(html ?? '', this.document),
    } as Block;
  }

  private applyState(state: StoredState): void {
    this._collections.set(
      (state.collections ?? []).map((collection) => ({
        ...collection,
        spineColor: collection.spineColor ?? DEFAULT_COLLECTION_SPINE_COLOR,
      })),
    );
    this._chapters.set(
      (state.chapters ?? []).map((chapter) => ({
        ...chapter,
        blocks: chapter.blocks.map((block) => this.normalizeBlock(block)),
      })),
    );
    this._characters.set(
      (state.characters ?? []).map((character) => {
        const defaults = emptyCharacterProfile();
        return {
          ...defaults,
          ...character,
          colorSheet: character.colorSheet ?? defaults.colorSheet,
          information: character.information ?? defaults.information,
          relationships: character.relationships ?? defaults.relationships,
          battle: character.battle ?? defaults.battle,
          concept: (character.concept ?? defaults.concept).map((section) => {
            const legacy = section as typeof section & { html?: string; markdown?: string };
            const { html, ...rest } = legacy;
            return {
              ...rest,
              markdown: legacy.markdown ?? legacyHtmlToMarkdown(html ?? '', this.document),
            };
          }),
        };
      }),
    );
    this._codex.set(
      (state.codex ?? []).map((article) => ({
        ...article,
        sections: article.sections ?? [],
      })),
    );
  }

  private loadLocalDraft(): StoredState | null {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
    if (!raw) return null;
    try {
      return JSON.parse(raw) as StoredState;
    } catch {
      return null;
    }
  }

  private async fetchJson<T>(path: string): Promise<T | null> {
    if (typeof fetch === 'undefined') return null;
    try {
      const res = await fetch(path, { cache: 'no-cache' });
      if (!res.ok) return null;
      return (await res.json()) as T;
    } catch {
      return null;
    }
  }

  /** Loads the manifest + every referenced file from `story-data/`. Returns null if nothing's been published yet. */
  private async loadPublishedFiles(): Promise<StoredState | null> {
    const manifest = await this.fetchJson<Manifest>(`${STORY_DATA_PATH}/manifest.json`);
    if (!manifest) return null;

    const [collections, chapters, characters, codex] = await Promise.all([
      Promise.all(
        (manifest.collectionIds ?? []).map((id) =>
          this.fetchJson<Collection>(`${STORY_DATA_PATH}/collections/${id}.json`),
        ),
      ),
      Promise.all(
        (manifest.chapterIds ?? []).map((id) =>
          this.fetchJson<Chapter>(`${STORY_DATA_PATH}/chapters/${id}.json`),
        ),
      ),
      Promise.all(
        (manifest.characterIds ?? []).map((id) =>
          this.fetchJson<Character>(`${STORY_DATA_PATH}/characters/${id}.json`),
        ),
      ),
      Promise.all(
        (manifest.codexIds ?? []).map((id) =>
          this.fetchJson<CodexArticle>(`${STORY_DATA_PATH}/codex/${id}.json`),
        ),
      ),
    ]);

    return {
      collections: collections.filter((c): c is Collection => !!c),
      chapters: chapters.filter((c): c is Chapter => !!c),
      characters: characters.filter((c): c is Character => !!c),
      codex: codex.filter((article): article is CodexArticle => !!article),
    };
  }

  // ---------- persistence (local draft only) ----------

  private persist(): void {
    if (typeof localStorage === 'undefined') return;
    const state: StoredState = {
      collections: this._collections(),
      chapters: this._chapters(),
      characters: this._characters(),
      codex: this._codex(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  resetToSampleStory(): void {
    this.applyState(seedState());
    this.persist();
  }

  // ---------- collections ----------

  addCollection(name: string, parentId: string | null): Collection {
    const collection: Collection = {
      id: newId('col'),
      name,
      spineColor: DEFAULT_COLLECTION_SPINE_COLOR,
      parentId,
      chapterIds: [],
    };
    this._collections.update((all) => [...all, collection]);
    this.persist();
    return collection;
  }

  renameCollection(id: string, name: string): void {
    this._collections.update((all) => all.map((c) => (c.id === id ? { ...c, name } : c)));
    this.persist();
  }

  setCollectionSpineColor(id: string, spineColor: string): void {
    this._collections.update((all) =>
      all.map((collection) => (collection.id === id ? { ...collection, spineColor } : collection)),
    );
    this.persist();
  }

  deleteCollection(id: string): void {
    this._collections.update((all) =>
      all.filter((c) => c.id !== id).map((c) => (c.parentId === id ? { ...c, parentId: null } : c)),
    );
    // Chapters that referenced this collection would otherwise keep a dangling
    // id in `collectionIds` forever - drop it so orphan tracking stays accurate.
    this._chapters.update((all) =>
      all.map((c) =>
        c.collectionIds.includes(id)
          ? { ...c, collectionIds: c.collectionIds.filter((cid) => cid !== id) }
          : c,
      ),
    );
    this.persist();
  }

  childCollectionsOf(parentId: string | null): Collection[] {
    return this._collections().filter((c) => c.parentId === parentId);
  }

  /** Breadcrumb-style display path, e.g. "Fantasy / Character Stories". */
  collectionPath(id: string): string {
    const names: string[] = [];
    let current = this._collections().find((c) => c.id === id);
    while (current) {
      names.unshift(current.name);
      const parentId: string | null = current.parentId;
      current = parentId ? this._collections().find((c) => c.id === parentId) : undefined;
    }
    return names.join(' / ');
  }

  moveChapterInCollection(collectionId: string, fromIndex: number, toIndex: number): void {
    this._collections.update((all) =>
      all.map((c) => {
        if (c.id !== collectionId) return c;
        const chapterIds = [...c.chapterIds];
        const [moved] = chapterIds.splice(fromIndex, 1);
        chapterIds.splice(toIndex, 0, moved);
        return { ...c, chapterIds };
      }),
    );
    this.persist();
  }

  moveCollectionInParent(parentId: string | null, fromIndex: number, toIndex: number): void {
    this._collections.update((all) => {
      // positions in the full array occupied by this parent's children, in order
      const siblingPositions = all
        .map((c, i) => ({ c, i }))
        .filter(({ c }) => c.parentId === parentId)
        .map(({ i }) => i);

      if (fromIndex < 0 || fromIndex >= siblingPositions.length) return all;
      if (toIndex < 0 || toIndex >= siblingPositions.length) return all;

      const siblings = siblingPositions.map((i) => all[i]);
      const [moved] = siblings.splice(fromIndex, 1);
      siblings.splice(toIndex, 0, moved);

      const result = [...all];
      siblingPositions.forEach((pos, idx) => {
        result[pos] = siblings[idx];
      });
      return result;
    });
    this.persist();
  }

  // ---------- chapters ----------

  addChapter(title: string, collectionId: string): Chapter {
    const chapter: Chapter = {
      id: newId('chap'),
      title,
      collectionIds: [collectionId],
      blocks: [],
    };
    this._chapters.update((all) => [...all, chapter]);
    this._collections.update((all) =>
      all.map((c) =>
        c.id === collectionId ? { ...c, chapterIds: [...c.chapterIds, chapter.id] } : c,
      ),
    );
    this.persist();
    return chapter;
  }

  /** Creates a chapter that isn't in any collection yet. Use `linkChapterToCollection` later to place it. */
  createOrphanChapter(title: string): Chapter {
    const chapter: Chapter = {
      id: newId('chap'),
      title,
      collectionIds: [],
      blocks: [],
    };
    this._chapters.update((all) => [...all, chapter]);
    this.persist();
    return chapter;
  }

  renameChapter(id: string, title: string): void {
    this._chapters.update((all) => all.map((c) => (c.id === id ? { ...c, title } : c)));
    this.persist();
  }

  deleteChapter(id: string): void {
    this._chapters.update((all) => all.filter((c) => c.id !== id));
    this._collections.update((all) =>
      all.map((c) => ({ ...c, chapterIds: c.chapterIds.filter((cid) => cid !== id) })),
    );
    this.persist();
  }

  chaptersIn(collectionId: string): Chapter[] {
    const col = this._collections().find((c) => c.id === collectionId);
    if (!col) return [];
    const byId = new Map(this._chapters().map((ch) => [ch.id, ch]));
    return col.chapterIds.map((id) => byId.get(id)).filter((c): c is Chapter => !!c);
  }

  /** Chapters that don't belong to any collection - reachable only from the Chapters tab. */
  orphanedChapters(): Chapter[] {
    return this._chapters().filter((c) => c.collectionIds.length === 0);
  }

  chapter(id: string): Chapter | undefined {
    return this._chapters().find((c) => c.id === id);
  }

  /** Adds an existing chapter to a collection (a chapter may be in several). No-op if already linked. */
  linkChapterToCollection(chapterId: string, collectionId: string): void {
    this._chapters.update((all) =>
      all.map((c) =>
        c.id === chapterId && !c.collectionIds.includes(collectionId)
          ? { ...c, collectionIds: [...c.collectionIds, collectionId] }
          : c,
      ),
    );
    this._collections.update((all) =>
      all.map((c) =>
        c.id === collectionId && !c.chapterIds.includes(chapterId)
          ? { ...c, chapterIds: [...c.chapterIds, chapterId] }
          : c,
      ),
    );
    this.persist();
  }

  /** Removes a chapter from a collection without deleting the chapter itself. It may become orphaned. */
  unlinkChapterFromCollection(chapterId: string, collectionId: string): void {
    this._chapters.update((all) =>
      all.map((c) =>
        c.id === chapterId
          ? { ...c, collectionIds: c.collectionIds.filter((id) => id !== collectionId) }
          : c,
      ),
    );
    this._collections.update((all) =>
      all.map((c) =>
        c.id === collectionId
          ? { ...c, chapterIds: c.chapterIds.filter((id) => id !== chapterId) }
          : c,
      ),
    );
    this.persist();
  }

  // ---------- blocks ----------

  addBlock(chapterId: string, type: BlockType, atIndex?: number): void {
    this._chapters.update((all) =>
      all.map((c) => {
        if (c.id !== chapterId) return c;
        const blocks = [...c.blocks];
        const index = atIndex ?? blocks.length;
        const previousScene =
          type === 'scene'
            ? blocks.slice(0, index).reverse().find((candidate) => candidate.type === 'scene')
            : undefined;
        const block =
          previousScene?.type === 'scene'
            ? { ...previousScene, id: newId('blk') }
            : createEmptyBlock(type, newId('blk'));
        blocks.splice(index, 0, block);
        return { ...c, blocks };
      }),
    );
    this.persist();
  }

  updateBlock(chapterId: string, blockId: string, patch: Partial<Block>): void {
    this._chapters.update((all) =>
      all.map((c) => {
        if (c.id !== chapterId) return c;
        return {
          ...c,
          blocks: c.blocks.map((b) => (b.id === blockId ? ({ ...b, ...patch } as Block) : b)),
        };
      }),
    );
    this.persist();
  }

  removeBlock(chapterId: string, blockId: string): void {
    this._chapters.update((all) =>
      all.map((c) =>
        c.id === chapterId ? { ...c, blocks: c.blocks.filter((b) => b.id !== blockId) } : c,
      ),
    );
    this.persist();
  }

  moveBlock(chapterId: string, fromIndex: number, toIndex: number): void {
    this._chapters.update((all) =>
      all.map((c) => {
        if (c.id !== chapterId) return c;
        const blocks = [...c.blocks];
        const [moved] = blocks.splice(fromIndex, 1);
        blocks.splice(toIndex, 0, moved);
        return { ...c, blocks };
      }),
    );
    this.persist();
  }

  // ---------- characters ----------

  addCharacter(name: string): Character {
    const character: Character = {
      id: newId('char'),
      name,
      description: '',
      nameplateColor: '#3A5A6E',
      ...emptyCharacterProfile(),
    };
    this._characters.update((all) => [...all, character]);
    this.persist();
    return character;
  }

  updateCharacter(id: string, patch: Partial<Character>): void {
    this._characters.update((all) => all.map((c) => (c.id === id ? { ...c, ...patch } : c)));
    this.persist();
  }

  deleteCharacter(id: string): void {
    this._characters.update((all) => all.filter((c) => c.id !== id));
    this.persist();
  }

  // ---------- codex ----------

  addCodexArticle(title: string): CodexArticle {
    const article: CodexArticle = {
      id: newId('codex'),
      title,
      sections: [],
    };
    this._codex.update((all) => [...all, article]);
    this.persist();
    return article;
  }

  updateCodexArticle(id: string, patch: Partial<CodexArticle>): void {
    this._codex.update((all) =>
      all.map((article) => (article.id === id ? { ...article, ...patch } : article)),
    );
    this.persist();
  }

  deleteCodexArticle(id: string): void {
    this._codex.update((all) => all.filter((article) => article.id !== id));
    this.persist();
  }

  // ---------- export: human-readable project files ----------

  /**
   * Bundles the current draft into a single `story-data.zip`, structured as
   * a `story-data/` folder (a manifest plus one JSON file per Collection,
   * Chapter, and Character) - unzip it and drop the `story-data/` folder
   * straight into your Angular project's `public/` directory, then commit.
   */
  async exportProjectFiles(): Promise<void> {
    if (typeof document === 'undefined') return;

    const collections = this._collections();
    const chapters = this._chapters();
    const characters = this._characters();
    const codex = this._codex();

    const manifest: Manifest = {
      collectionIds: collections.map((c) => c.id),
      chapterIds: chapters.map((c) => c.id),
      characterIds: characters.map((c) => c.id),
      codexIds: codex.map((article) => article.id),
    };

    const zip = new JSZip();
    const root = zip.folder(STORY_DATA_PATH)!;
    const json = (data: unknown) => JSON.stringify(data, null, 2);

    root.file('manifest.json', json(manifest));

    const collectionsFolder = root.folder('collections')!;
    for (const c of collections) collectionsFolder.file(`${c.id}.json`, json(c));

    const chaptersFolder = root.folder('chapters')!;
    for (const c of chapters) chaptersFolder.file(`${c.id}.json`, json(c));

    const charactersFolder = root.folder('characters')!;
    for (const c of characters) charactersFolder.file(`${c.id}.json`, json(c));

    const codexFolder = root.folder('codex')!;
    for (const article of codex) codexFolder.file(`${article.id}.json`, json(article));

    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${STORY_DATA_PATH}.zip`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  /** Imports a previously-exported full state blob (see exportBundle). */
  importBundle(bundle: StoredState): void {
    this.applyState(bundle);
    this.persist();
  }

  exportBundle(): StoredState {
    return {
      collections: this._collections(),
      chapters: this._chapters(),
      characters: this._characters(),
      codex: this._codex(),
    };
  }
}
