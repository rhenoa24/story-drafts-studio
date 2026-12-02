export interface CharacterProfileField {
  label: string;
  value: string;
}

export interface CharacterColorCategory {
  name: string;
  colors: string[];
}

export interface CharacterRelationship {
  characterId: string;
  type: string;
}

export interface CharacterConceptSection {
  heading: string;
  markdown: string;
}

export interface Character {
  id: string;
  name: string;
  description: string;
  /** Hex color used for the character's nameplate in Dialogue Blocks */
  nameplateColor: string;
  profilePhoto: string;
  colorSheet: CharacterColorCategory[];
  information: CharacterProfileField[];
  relationships: CharacterRelationship[];
  battle: CharacterProfileField[];
  concept: CharacterConceptSection[];
}
