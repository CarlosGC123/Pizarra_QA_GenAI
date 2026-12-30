import { Module } from '@nestjs/common';
import { QaGateway } from './qa.gateway';
import { AiEngineModule } from '../ai-engine/ai-engine.module';
import { PlaywrightRunnerModule } from '../playwright-runner/playwright-runner.module';
import { SessionsModule } from '../sessions/sessions.module';

@Module({
  imports: [AiEngineModule, PlaywrightRunnerModule, SessionsModule],
  providers: [QaGateway],
})
export class GatewayModule {}
