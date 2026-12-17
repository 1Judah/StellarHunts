import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';

import { DOCS_ROUTE_EXCLUSIONS } from './api-prefix';
import { securityHeadersConfig } from './security-headers';
import { bootstrap } from './main';

jest.mock('./app.module', () => ({ AppModule: class AppModule {} }));
jest.mock('./common/interceptors/request-trace.interceptor', () => ({
  RequestTraceInterceptor: class RequestTraceInterceptor {},
}));
jest.mock('@nestjs/config', () => ({
  ConfigService: class ConfigService {},
}));
jest.mock('helmet', () => jest.fn(() => 'helmet-middleware'));

describe('bootstrap', () => {
  const configValues: Record<string, unknown> = {
    'appConfig.apiVersion': 'v2',
    'appConfig.cors.origin': 'https://frontend.example',
    'appConfig.cors.methods': ['GET', 'POST'],
    'appConfig.cors.allowedHeaders': ['Authorization'],
    'appConfig.cors.credentials': false,
    'appConfig.swagger.enabled': false,
  };

  const app = {
    get: jest.fn(),
    setGlobalPrefix: jest.fn(),
    enableCors: jest.fn(),
    use: jest.fn(),
    useGlobalPipes: jest.fn(),
    useGlobalInterceptors: jest.fn(),
    enableShutdownHooks: jest.fn(),
    listen: jest.fn(),
  };
  const configService = {
    get: jest.fn((key: string) => configValues[key]),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    app.get.mockReturnValue(configService);
    jest.spyOn(NestFactory, 'create').mockResolvedValue(app as never);
    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    jest.spyOn(SwaggerModule, 'createDocument').mockReturnValue(
      {} as ReturnType<typeof SwaggerModule.createDocument>,
    );
    jest.spyOn(SwaggerModule, 'setup').mockImplementation(() => undefined);
  });

  afterEach(() => {
    configValues['appConfig.swagger.enabled'] = false;
    jest.restoreAllMocks();
  });

  it('uses the configured API version and leaves docs and health routes unprefixed', async () => {
    await bootstrap();

    expect(app.setGlobalPrefix).toHaveBeenCalledWith('api/v2', {
      exclude: DOCS_ROUTE_EXCLUSIONS,
    });
  });

  it('applies configured CORS options and the shared Helmet policy', async () => {
    await bootstrap();

    expect(app.enableCors).toHaveBeenCalledWith({
      origin: 'https://frontend.example',
      methods: ['GET', 'POST'],
      allowedHeaders: ['Authorization'],
      credentials: false,
    });
    expect(helmet).toHaveBeenCalledWith(securityHeadersConfig);
    expect(app.use).toHaveBeenCalledWith('helmet-middleware');
  });

  it('omits Swagger when disabled and mounts it when enabled', async () => {
    await bootstrap();
    expect(SwaggerModule.setup).not.toHaveBeenCalled();

    configValues['appConfig.swagger.enabled'] = true;
    await bootstrap();

    expect(SwaggerModule.setup).toHaveBeenCalledWith(
      'docs',
      app,
      expect.any(Object),
      expect.objectContaining({ customSiteTitle: 'StellarHunts API Reference' }),
    );
  });

  it('enables Nest shutdown hooks before listening', async () => {
    await bootstrap();

    expect(app.enableShutdownHooks).toHaveBeenCalledTimes(1);
    expect(app.enableShutdownHooks.mock.invocationCallOrder[0]).toBeLessThan(
      app.listen.mock.invocationCallOrder[0],
    );
  });
});
