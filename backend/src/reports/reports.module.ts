import { Module } from '@nestjs/common';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';
import { SessionsModule } from '../sessions/sessions.module';
import { AiEngineModule } from '../ai-engine/ai-engine.module';

@Module({
  imports: [SessionsModule, AiEngineModule],
  controllers: [ReportsController],
  providers: [ReportsService],
})
export class ReportsModule {}
