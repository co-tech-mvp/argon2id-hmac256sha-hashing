import { ApiProperty } from "@nestjs/swagger";

export class VerifySecureDto {
  @ApiProperty({
    description: "Record id returned by POST /records.",
    example: "94cfdaa6-60e9-4edf-99fd-e1a17a7f8120",
    type: String,
  })
  id!: string;

  @ApiProperty({
    description: "HMAC-SHA256 digest of the PIN, encoded as base64url. Compute it with the shared pepper before sending.",
    example: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
    type: String,
  })
  hash!: string;
}
