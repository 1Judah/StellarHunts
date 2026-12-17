import { Logger, ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module';
import { DOCS_ROUTE_EXCLUSIONS, buildApiPrefix } from './api-prefix';
import { setupSwagger } from './swagger';
import { securityHeadersConfig } from './security-headers';
import { RequestTraceInterceptor } from './common/interceptors/request-trace.interceptor';

export async function bootstrap(): Promise<void> {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);
  const configService = app.get<ConfigService>(ConfigService);

  app.setGlobalPrefix(
    buildApiPrefix(configService.get<string>('appConfig.apiVersion')),
    { exclude: DOCS_ROUTE_EXCLUSIONS },
  );

  app.enableCors({
    origin: configService.get<string>('appConfig.cors.origin') ?? '*',
    methods: configService.get<string[]>('appConfig.cors.methods') ?? ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: configService.get<string[]>('appConfig.cors.allowedHeaders') ?? ['Content-Type', 'Authorization'],
    credentials: configService.get<boolean>('appConfig.cors.credentials') ?? true,
  });
  app.use(helmet(securityHeadersConfig));
  // forbidNonWhitelisted is the settled posture (issue #529): unknown
  // properties must be rejected with 400, not silently stripped. The pipe
  // spec in src/config/global-validation-pipe.spec.ts asserts this mode.
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  // Issue #753: Apply structured request tracing globally.
  // Every request receives a UUID trace ID (X-Trace-Id header) and emits
  // JSON-structured incoming_request / outgoing_response log events.
  // Sampling is controlled via LOG_SAMPLE_RATE env var (0–1, default 1).
  app.useGlobalInterceptors(new RequestTraceInterceptor());

  // Respect `appConfig.swagger.enabled` (see backend/config/app.config.ts):
  // the UI is mounted in development but stays off by default in
  // production/staging/test unless `SWAGGER_ENABLED=true` is set explicitly.
  setupSwagger(app, configService);

  app.enableShutdownHooks();

  const port = Number.parseInt(process.env.PORT ?? '3001', 10);
  await app.listen(port);
  logger.log(`StellarHunts API listening on http://localhost:${port}`);
}

if (require.main === module) {
  void bootstrap();
}
