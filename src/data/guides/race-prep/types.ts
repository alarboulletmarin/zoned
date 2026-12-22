export interface RacePrepSection {
  id: string;
  title: string;
  titleEn: string;
  /** Article slugs that say more. */
  sheets?: string[];
  content: ContentBlock[];
}

export interface ContentBlock {
  type: "paragraph" | "list" | "checklist";
  text?: string;
  textEn?: string;
  items?: { text: string; textEn: string; checked?: boolean }[];
}

/** Days before training normally again after a race. */
export interface RecoveryTimeline {
  distance: string;
  distanceEn: string;
  totalDays: number;
}
