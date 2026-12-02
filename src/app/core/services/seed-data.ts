import { Character, Chapter, Collection, DEFAULT_COLLECTION_SPINE_COLOR } from '../models';

export const SEED_CHARACTERS: Character[] = [
  {
    id: 'char-mira',
    name: 'Mira',
    description: 'A cartographer who has stopped trusting maps.',
    nameplateColor: '#3A5A6E',
    profilePhoto: '',
    colorSheet: ['Hair', 'Eyes', 'Attire', 'Skin Tone'].map((name) => ({ name, colors: [] })),
    information: ['Gender', 'Race', 'Hometown', 'Affiliation', 'Role'].map((label) => ({
      label,
      value: '',
    })),
    relationships: [],
    battle: ['Clan Deity', 'Affinity', 'Weapon', 'Class'].map((label) => ({ label, value: '' })),
    concept: [],
  },
  {
    id: 'char-holt',
    name: 'Holt',
    description: 'A lighthouse keeper with too much time to think.',
    nameplateColor: '#7A2E3A',
    profilePhoto: '',
    colorSheet: ['Hair', 'Eyes', 'Attire', 'Skin Tone'].map((name) => ({ name, colors: [] })),
    information: ['Gender', 'Race', 'Hometown', 'Affiliation', 'Role'].map((label) => ({
      label,
      value: '',
    })),
    relationships: [],
    battle: ['Clan Deity', 'Affinity', 'Weapon', 'Class'].map((label) => ({ label, value: '' })),
    concept: [],
  },
];

export const SEED_CHAPTERS: Chapter[] = [
  {
    id: 'chap-1',
    title: 'The Last Coastline',
    collectionIds: ['col-main'],
    blocks: [
      {
        id: 'blk-1',
        type: 'scene',
        locationName: 'Northern Cliffs',
        pointOfView: 'Dusk',
        backgroundLabel: 'cliffs_dusk.png',
      },
      {
        id: 'blk-2',
        type: 'narration',
        markdown: 'The wind carried salt and old arguments up the cliff path. *Mira* had walked it a hundred times, but never with a map that agreed with the ground beneath her.',
      },
      {
        id: 'blk-3',
        type: 'dialogue',
        characterId: 'char-mira',
        markdown: "The coastline moved again. That's the third time this year.",
        align: 'left',
      },
      {
        id: 'blk-4',
        type: 'dialogue',
        characterId: 'char-holt',
        markdown: "Maybe it's not the coastline that's moving.",
        align: 'right',
      },
      {
        id: 'blk-5',
        type: 'narration',
        markdown: 'Below them, the lighthouse blinked once, twice, then held its light steady — as if it, too, was waiting for an answer.',
      },
    ],
  },
  {
    id: 'chap-2',
    title: 'What the Lighthouse Knew',
    collectionIds: ['col-main'],
    blocks: [
      {
        id: 'blk-6',
        type: 'scene',
        locationName: 'The Lighthouse',
        pointOfView: 'Night',
        backgroundLabel: 'lighthouse_interior.png',
      },
      {
        id: 'blk-7',
        type: 'dialogue',
        characterId: 'char-holt',
        markdown: "Every keeper before me kept a log. I keep one too. Want to see what's different about mine?",
        align: 'left',
      },
      {
        id: 'blk-8',
        type: 'narration',
        markdown: 'He opened a drawer that should not have existed in a room this small.',
      },
    ],
  },
];

export const SEED_COLLECTIONS: Collection[] = [
  {
    id: 'col-root',
    name: 'The Last Coastline (Story)',
    spineColor: DEFAULT_COLLECTION_SPINE_COLOR,
    parentId: null,
    chapterIds: [],
  },
  {
    id: 'col-main',
    name: 'Main Story',
    spineColor: DEFAULT_COLLECTION_SPINE_COLOR,
    parentId: 'col-root',
    chapterIds: ['chap-1', 'chap-2'],
  },
  {
    id: 'col-flashbacks',
    name: 'Flashbacks',
    spineColor: DEFAULT_COLLECTION_SPINE_COLOR,
    parentId: 'col-root',
    chapterIds: [],
  },
];
