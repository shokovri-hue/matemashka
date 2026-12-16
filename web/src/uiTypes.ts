import type { Attempt, Grade, TopicId } from './math';

export type SyncState = 'idle' | 'syncing' | 'synced' | 'offline';

export interface SummaryData {
  topic: TopicId;
  grade: Grade;
  total: number;
  correct: number;
  attempts: Attempt[];
}
