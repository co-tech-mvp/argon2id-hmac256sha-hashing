import { Module } from "@nestjs/common";
import { RecordsModule } from "./records/records.module.js";

@Module({
  imports: [RecordsModule],
})
export class AppModule {}
