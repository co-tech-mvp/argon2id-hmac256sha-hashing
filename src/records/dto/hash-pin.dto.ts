import { ApiProperty } from "@nestjs/swagger";

export class HashPinDto {
  @ApiProperty({
    description: "Six-digit PIN. Keep leading zeros.",
    example: "123456",
    minLength: 6,
    maxLength: 6,
    type: String,
  })
  pin!: string;
}
