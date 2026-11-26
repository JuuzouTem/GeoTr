import type { KazanimDef, UnitDef } from '../types/geometry';
import { GRADE_9_UNITS_PART_1 } from './grade9Part1';
import { GRADE_9_UNITS_PART_2 } from './grade9Part2';
import { GRADE_10_UNITS } from './grade10Lessons';
import { GRADE_11_UNITS } from './grade11Lessons';
import { GRADE_12_UNITS } from './grade12Lessons';

export const ALL_UNITS: UnitDef[] = [
  ...GRADE_9_UNITS_PART_1,
  ...GRADE_9_UNITS_PART_2,
  ...GRADE_10_UNITS,
  ...GRADE_11_UNITS,
  ...GRADE_12_UNITS,
];

export function getUnitsByGrade(grade: 9 | 10 | 11 | 12): UnitDef[] {
  return ALL_UNITS.filter((u) => u.grade === grade);
}

export function getAllAvailableKazanimlar(): KazanimDef[] {
  return ALL_UNITS.flatMap((u) => u.kazanimlar);
}

export function findKazanimByCode(code: string): { unit: UnitDef; kazanim: KazanimDef } | null {
  for (const unit of ALL_UNITS) {
    const kazanim = unit.kazanimlar.find((k) => k.code === code);
    if (kazanim) return { unit, kazanim };
  }
  return null;
}
