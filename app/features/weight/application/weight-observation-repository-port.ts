import type { WeightObservation, WeightSource } from '../domain/weight-source';

export type WeightAssessment = {
  id: string;
  farm_id: string;
  capture_session_id: string | null;
  cultivar: string;
  capture_at: string | null;
};

export type AddWeightObservation = {
  fruitAssessmentId: string;
  source: WeightSource;
  weightG: number;
  confidence?: number | null;
  modelName?: string | null;
  modelVersion?: string | null;
  sourceRef?: string | null;
  measuredAt?: string | null;
  createdByMemberId?: string | null;
  createdAt?: string;
};

export interface WeightObservationRepositoryPort {
  assessment(farmId: string, assessmentId: string): Promise<WeightAssessment | null>;
  list(assessmentId: string): Promise<WeightObservation[]>;
  add(input: AddWeightObservation): Promise<string>;
}
