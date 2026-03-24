import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as bodyParser from 'body-parser';
import 'dotenv/config';
import { mkdirSync, writeFileSync } from 'fs';
import { cleanupOpenApiDoc } from 'nestjs-zod';
import { join } from 'path';
import { AppModule } from './app/app.module';
import { ENV } from './common/config/env.config';
function sanitizeOpenApiForOrval(document: any) {
  // Fix invalid bearer scheme fields for OpenAPI 3
  const securitySchemes = document?.components?.securitySchemes ?? {};
  for (const key of Object.keys(securitySchemes)) {
    const scheme = securitySchemes[key];
    if (scheme?.type === 'http') {
      delete scheme.name;
      delete scheme.in;
    }
  }
  // Remove Swagger 2 style response.schema when response.content exists
  const paths = document?.paths ?? {};
  for (const pathKey of Object.keys(paths)) {
    const pathItem = paths[pathKey];
    for (const methodKey of Object.keys(pathItem ?? {})) {
      const operation = pathItem[methodKey];
      const responses = operation?.responses ?? {};
      for (const statusKey of Object.keys(responses)) {
        const response = responses[statusKey];
        if (response?.content && response?.schema) {
          delete response.schema;
        }
      }
    }
  }
  return document;
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({
    origin: [ENV.CLIENT_URL],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'workspace-id',
      'x-workspace-id',
      'x-trace-id',
    ],
    credentials: true,
  });
  app.use(bodyParser.json({ limit: '50mb' }));
  app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));
  const port = Number(process.env.PORT ?? 3000);
  const baseUrl = `http://localhost:${port}`;
  const docsDir = join(process.cwd(), 'src', 'www', 'docs');
  const openApiJsonPath = join(docsDir, 'openapi.json');
  if (ENV.ENV === 'development') {
    const config = new DocumentBuilder()
      .setTitle('Your API')
      .setDescription('API description')
      .setVersion('1.0')
      .addBearerAuth(
        {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter JWT token',
          // removed: name, in
        },
        'JWT-auth',
      )
      .build();
    let document = cleanupOpenApiDoc(SwaggerModule.createDocument(app, config));
    document = sanitizeOpenApiForOrval(document);
    SwaggerModule.setup('api', app, document);
    mkdirSync(docsDir, { recursive: true });
    writeFileSync(openApiJsonPath, JSON.stringify(document, null, 2));
  }
  await app.listen(port);
  console.log(`API is running on: ${baseUrl}`);
  if (ENV.ENV === 'development') {
    console.log(`Swagger UI: ${baseUrl}/api`);
    console.log(`OpenAPI JSON URL: ${baseUrl}/static/docs/openapi.json`);
    console.log(`OpenAPI JSON file path: ${openApiJsonPath}`);
  }
}
bootstrap();
