import { Body, Controller, HttpCode, Inject, Post } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";
import { CreateRecordDto } from "./dto/create-record.dto.js";
import { ErrorResponseDto } from "./dto/error-response.dto.js";
import { HashPinDto } from "./dto/hash-pin.dto.js";
import { HashResponseDto } from "./dto/hash-response.dto.js";
import { IdResponseDto } from "./dto/id-response.dto.js";
import { SuccessResponseDto } from "./dto/success-response.dto.js";
import { VerifyRawDto } from "./dto/verify-raw.dto.js";
import { VerifySecureDto } from "./dto/verify-secure.dto.js";
import { RecordsService } from "./records.service.js";

@ApiTags("records")
@Controller()
export class RecordsController {
  constructor(@Inject(RecordsService) private readonly records: RecordsService) {}

  @Post("records")
  @ApiOperation({ summary: "Create a full hash and store the salt for a new record" })
  @ApiCreatedResponse({ type: IdResponseDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto })
  create(@Body() body: CreateRecordDto) {
    return this.records.create(body);
  }

  @Post("verify/raw")
  @HttpCode(200)
  @ApiOperation({
    summary: "Option 1. Verify the raw PIN",
    description: "Use this when TLS 1.3 or HTTPS is enough. The server runs both hashing steps.",
  })
  @ApiOkResponse({ type: SuccessResponseDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto })
  verifyRaw(@Body() body: VerifyRawDto) {
    return this.records.verifyRaw(body);
  }

  @Post("hash")
  @HttpCode(200)
  @ApiOperation({
    summary: "Option 2a. Get the HMAC with the current pepper",
    description:
      "Returns the HMAC-SHA256 digest for a PIN using the current pepper. Use that hash in Option 2b.",
  })
  @ApiOkResponse({ type: HashResponseDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto })
  hashWithPepper(@Body() body: HashPinDto) {
    return this.records.hashWithPepper(body);
  }

  @Post("verify/secure")
  @HttpCode(200)
  @ApiOperation({
    summary: "Option 2b. Verify the peppered HMAC",
    description:
      "Use this when the pepper is shared and the first hash is done before transit. The server loads the salt and checks Argon2id.",
  })
  @ApiOkResponse({ type: SuccessResponseDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto })
  verifySecure(@Body() body: VerifySecureDto) {
    return this.records.verifySecure(body);
  }
}
