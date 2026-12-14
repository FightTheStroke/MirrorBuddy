export interface CostAlert {
  service: string;
  message: string;
  severity: 'warning' | 'critical';
}
