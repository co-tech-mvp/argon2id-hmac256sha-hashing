import { Module } from "@nestjs/common";
import { pepperFromEnv } from "../pepper.js";
import { PEPPER } from "./pepper.token.js";
import { RECORD_STORE, RecordStore } from "./record-store.js";
import { RecordsController } from "./records.controller.js";
import { RecordsService } from "./records.service.js";

@Module({
  controllers: [RecordsController],
  providers: [
    RecordsService,
    { provide: RECORD_STORE, useFactory: () => new RecordStore() },
    { provide: PEPPER, useFactory: () => pepperFromEnv() },
  ],
})
export class RecordsModule {}
