import { Module } from '@nestjs/common';
import { PlaywrightRunnerService } from './playwright-runner.service';

@Module({
  providers: [PlaywrightRunnerService],
  exports: [PlaywrightRunnerService],
})
export class PlaywrightRunnerModule {}
