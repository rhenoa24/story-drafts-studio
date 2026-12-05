export type BlockType = 'scene' | 'narration' | 'dialogue';

export interface BaseBlock {
  id: string;
  type: BlockType;
}

/** Establishes the current setting. Replaces the previously active scene. */
export interface SceneBlock extends BaseBlock {
  type: 'scene';
  locationName: string;
  pointOfView?: string;
  backgroundLabel?: string;
  backgroundOpacity?: number;
  musicFilename?: string;
}

/** Descriptive writing: scene description, thoughts, internal monologue. */
export interface NarrationBlock extends BaseBlock {
  type: 'narration';
  /** Markdown source. */
  markdown: string;
}

/** A spoken line with either a linked Character or a manually entered speaker. */
export interface DialogueBlock extends BaseBlock {
  type: 'dialogue';
  characterId?: string;
  useCustomSpeaker?: boolean;
  speakerName?: string;
  nameplateColor?: string;
  isUnknown?: boolean;
  /** Markdown source. */
  markdown: string;
  align: 'left' | 'right';
}

export type Block = SceneBlock | NarrationBlock | DialogueBlock;

export function createEmptyBlock(type: BlockType, id: string): Block {
  switch (type) {
    case 'scene':
      return { id, type, locationName: 'New Location', pointOfView: '', backgroundLabel: '', backgroundOpacity: 20 };
    case 'narration':
      return { id, type, markdown: '' };
    case 'dialogue':
      return { id, type, characterId: '', isUnknown: false, markdown: '', align: 'left' };
  }
}
