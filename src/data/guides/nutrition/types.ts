export interface FuelingStrategy {
  durationRange: [number, number]; // minutes
  carbsPerHourG: [number, number];
  fluidMlPerHour: [number, number];
  sodiumMgPerHour: [number, number];
  gelFrequencyMin: number;
  notes: string;
  notesEn: string;
}
