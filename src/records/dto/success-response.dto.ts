import { ApiProperty } from "@nestjs/swagger";

export class SuccessResponseDto {
  @ApiProperty({ example: true, type: Boolean })
  success!: boolean;
}
