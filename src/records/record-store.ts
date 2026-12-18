export const RECORD_STORE = "RECORD_STORE";

export type StoredRecord = {
  algorithm: string;
  pepperId: string;
  context: string;
  params: { memoryCost: number; timeCost: number; parallelism: number };
  salt: string;
  hash: string;
};

export class RecordStore {
  private readonly records = new Map<string, StoredRecord>();

  save(id: string, record: StoredRecord): void {
    this.records.set(id, record);
  }

  get(id: string): StoredRecord | undefined {
    return this.records.get(id);
  }
}
