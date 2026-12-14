export interface ExperimentRow {
  id: string;
  name: string;
  maestroId: string;
  hypothesis?: string;
  status?: string;
  profileName?: string | null;
  syntheticProfileId?: string | null;
  turnsCompleted?: number;
  createdAt?: string;
  completedAt?: string | null;
  syntheticProfile?:
    | string
    | {
        name?: string | null;
        profileName?: string | null;
      }
    | null;
  scores: {
    scaffolding: number | null;
    hinting: number | null;
    adaptation: number | null;
    misconceptionHandling: number | null;
  };
}
