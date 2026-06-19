import { Module } from '@nestjs/common';
import { MockInterviewService } from './mock-interview.service';
import { MockInterviewController } from './mock-interview.controller';

@Module({
  providers: [MockInterviewService],
  controllers: [MockInterviewController],
  exports: [MockInterviewService],
})
export class MockInterviewModule {}
