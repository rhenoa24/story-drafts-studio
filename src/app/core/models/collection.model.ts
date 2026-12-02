export const DEFAULT_COLLECTION_SPINE_COLOR = '#003c97';

export interface Collection {
  id: string;
  name: string;
  spineColor: string;
  /** null = top-level collection */
  parentId: string | null;
  chapterIds: string[];
}
