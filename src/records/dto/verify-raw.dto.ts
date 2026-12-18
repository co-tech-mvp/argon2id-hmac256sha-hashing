import { ApiProperty } from "@nestjs/swagger";

export class VerifyRawDto {
  @ApiProperty({
    description: "Record id returned by POST /records.",
    example: "94cfdaa6-60e9-4edf-99fd-e1a17a7f8120",
    type: String,
  })
  id!: string;

  @ApiProperty({
    description: "Six-digit PIN. Keep leading zeros.",
    example: "123456",
    minLength: 6,
    maxLength: 6,
    type: String,
  })
  pin!: string;
}
