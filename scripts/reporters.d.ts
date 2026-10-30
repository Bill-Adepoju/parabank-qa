// The Mochawesome tools ship without types; these cover what build-report.ts uses.

declare module 'mochawesome-merge' {
  export interface MergedReport {
    stats: { tests: number; passes: number; failures: number; pending: number };
    results: unknown[];
    meta: unknown;
  }
  export function merge(options: { files: string[] }): Promise<MergedReport>;
}

declare module 'mochawesome-report-generator' {
  const marge: {
    create(data: unknown, options: Record<string, unknown>): Promise<string[]>;
  };
  export default marge;
}
