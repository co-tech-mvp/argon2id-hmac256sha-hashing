import { ApiProperty } from "@nestjs/swagger";

export class ErrorResponseDto {
  @ApiProperty({ example: "INVALID_PIN", type: String })
  error!: string;
}
