import fs from 'fs';
import path from 'path';

export type Exercise = {
  name: string;
  sets: number;
  reps: string;
  rest: string;
  weight: string;
  dropSet: boolean;
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday';
  week: 'Week 1-2' | 'Week 3-4' | 'Week 5-6' | 'Week 7-8';
};

export type DaySchedule = {
  day: string;
  focus: string;
  exercises: Exercise[];
};

export function parsePlan(): DaySchedule[] {
  const planPath = path.join(process.cwd(), '..', 'weighted-calisthenics-plan.md');
  const content = fs.readFileSync(planPath, 'utf-8');
  
  const schedules: DaySchedule[] = [];
  const lines = content.split('\n');
  
  // Parse the weekly schedule - extract days and focus
  const dayPatterns: Record