import type { CoverageSummaryData } from 'istanbul-lib-coverage';

export interface SkippedTest {
  name: string;
  /** Recorded reason: Playwright skip annotation, or the text after " — " in a vitest title. */
  reason: string;
}
export interface UnitSummary {
  total: number;
  passed: number;
  skipped: number;
  skips: SkippedTest[];
}
export function groupSkipsByReason(skips: SkippedTest[]): [string, string[]][];
export interface BrowserSummary extends UnitSummary {
  flaky: number;
  /** `file:line › title [project]` of each test that passed only on retry. */
  flakyTests: string[];
}
export interface CoverageResult {
  files: number;
  metrics: CoverageSummaryData;
}
export interface AuditSummary {
  info: number;
  low: number;
  moderate: number;
  high: number;
  critical: number;
}

export function validateUnit(input: unknown): UnitSummary;
export function validateCoverage(input: unknown): CoverageResult;
export function validateBrowser(input: unknown): BrowserSummary;
export function validateAudit(input: unknown): AuditSummary;
export function validateNativeEvidence(input: unknown): {
  unit: UnitSummary;
  coverage: CoverageResult;
  e2e: BrowserSummary;
  audit: AuditSummary;
};
