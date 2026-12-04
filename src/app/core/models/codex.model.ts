export interface CodexTextSection {
  type: 'text';
  heading: string;
  markdown: string;
}

export interface CodexPhotoSection {
  type: 'photo';
  filename: string;
  caption: string;
}

export type CodexSection = CodexTextSection | CodexPhotoSection;

export interface CodexArticle {
  id: string;
  title: string;
  nameplateColor?: string;
  sections: CodexSection[];
}
