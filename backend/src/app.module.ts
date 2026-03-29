import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AiEngineModule } from './ai-engine/ai-engine.module';
import { GatewayModule } from './gateway/gateway.module';
import { PlaywrightRunnerModule } from './playwright-runner/playwright-runner.module';
import { SessionsModule } from './sessions/sessions.module';
import { ReportsModule } from './reports/reports.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '../.env',
    }),
    SessionsModule,
    AiEngineModule,
    PlaywrightRunnerModule,
    GatewayModule,
    ReportsModule,
  ],
})
export class AppModule {}
