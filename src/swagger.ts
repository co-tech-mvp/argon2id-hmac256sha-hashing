import { INestApplication } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";

export function setupSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle("PIN hash API")
    .setDescription(
      "Create a PIN record, verify the raw PIN, or get the peppered HMAC and verify that hash.",
    )
    .setVersion("0.1.0")
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup("", app, document, { jsonDocumentUrl: "openapi.json" });
}
