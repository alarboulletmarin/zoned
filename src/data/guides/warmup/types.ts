export interface Exercise {
  name: string;
  nameEn: string;
  description: string;
  descriptionEn: string;
  durationSeconds?: number;
  repetitions?: number;
  sets?: number;
}

export interface WarmupRoutine {
  id: string;
  name: string;
  nameEn: string;
  targetSessionType: string;
  totalDurationMin: number;
  exercises: Exercise[];
}
