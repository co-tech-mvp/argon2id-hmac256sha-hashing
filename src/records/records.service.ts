import { randomUUID } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import { hashPin } from "../hash-pin.js";
import { verifyPin } from "../verify-pin.js";
import { verifyHmac } from "../verify-hmac.js";
import { validatePin } from "../validate-pin.js";
import { decodeHmac } from "../decode-hmac.js";
import { readBody, readId } from "../read-body.js";
import { spendMissingAccountTime } from "../spend-missing-account-time.js";
import { generatePepper } from "../pepper.js";
import { hmacPin } from "../hmac-pin.js";
import { DEFAULT_CONTEXT } from "../constants.js";
import { auditLog } from "../audit-log.js";
import { zeroize } from "../zeroize.js";
import { PEPPER } from "./pepper.token.js";
import { RECORD_STORE, RecordStore, StoredRecord } from "./record-store.js";

@Injectable()
export class RecordsService {
  private dummyRecord: StoredRecord | undefined;

  constructor(
    @Inject(RECORD_STORE) private readonly store: RecordStore,
    @Inject(PEPPER) private readonly pepper: Buffer,
  ) {}

  async create(body: unknown): Promise<{ id: string }> {
    const pin = validatePin(readBody(body).pin);
    const { record } = await hashPin({ pin, pepper: this.pepper });
    const id = randomUUID();
    this.store.save(id, record);
    return { id };
  }

  hashWithPepper(body: unknown): { hash: string } {
    const pin = validatePin(readBody(body).pin);
    const digest = hmacPin(pin, this.pepper, DEFAULT_CONTEXT);
    try {
      const hash = digest.toString("base64url");
      auditLog({
        level: "info",
        event: "pin_hmac",
        outcome: "hashed",
        context: DEFAULT_CONTEXT,
        pin,
        hash,
      });
      return { hash };
    } finally {
      zeroize(digest);
    }
  }

  async verifyRaw(body: unknown): Promise<{ success: boolean }> {
    const input = readBody(body);
    const id = readId(input.id);
    const pin = validatePin(input.pin);
    const record = this.store.get(id);

    if (!record) {
      await spendMissingAccountTime({ pin });
      return { success: false };
    }

    const result = await verifyPin({ pin, record, pepper: this.pepper });
    return { success: result.match };
  }

  async verifySecure(body: unknown): Promise<{ success: boolean }> {
    const input = readBody(body);
    const id = readId(input.id);
    const keyedPin = decodeHmac(input.hash);

    try {
      const record = this.store.get(id);
      if (!record) {
        const dummy = await this.getDummyRecord();
        await verifyHmac({ keyedPin, record: dummy });
        return { success: false };
      }

      const result = await verifyHmac({ keyedPin, record });
      return { success: result.match };
    } finally {
      zeroize(keyedPin);
    }
  }

  private async getDummyRecord(): Promise<StoredRecord> {
    if (this.dummyRecord) {
      return this.dummyRecord;
    }

    const pepper = generatePepper();
    try {
      const { record } = await hashPin({ pin: "000000", pepper });
      this.dummyRecord = record;
      return record;
    } finally {
      zeroize(pepper);
    }
  }
}
