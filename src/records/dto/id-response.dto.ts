import { ApiProperty } from "@nestjs/swagger";

export class IdResponseDto {
  @ApiProperty({ example: "94cfdaa6-60e9-4edf-99fd-e1a17a7f8120", type: String })
  id!: string;
}
