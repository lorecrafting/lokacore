export type Tally = { n: number; seen: string[] };

export const pick = <T>(all: readonly T[], i: number): T => all[i];

export const total = (first: number, ...rest: number[]) => rest.reduce((n, x) => n + x, first);
