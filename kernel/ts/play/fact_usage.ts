// A fact's row in F1's table (docs/design/story-tooling.md F1 and W4), shared by reach.ts's
// `factUsage` and Build's Facts sheet (no imports, so Build can load it).
export type FactUsage = {
  ref: string;
  key: string;
  value_type: {
    type: string;
    default: unknown;
    minimum?: number;
    maximum?: number;
    values?: string[];
  };
  scopes: string[];
  per_subject?: boolean; // one value for each person or thing it is about
  npc_pair?: boolean; // one for each person toward another
  meaning?: string;
  read: number;
  write: number;
  status: 'unused' | 'write_only' | 'read_only' | 'both';
  reach: number; // default + the once-only fact.adjust amounts, for an int (L2a's reach)
};
