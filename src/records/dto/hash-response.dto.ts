import { ApiProperty } from "@nestjs/swagger";

export class HashResponseDto {
  @ApiProperty({
    description: "HMAC-SHA256 of the PIN with the current pepper, encoded as base64url.",
    example: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
    type: String,
  })
  hash!: string;
}
