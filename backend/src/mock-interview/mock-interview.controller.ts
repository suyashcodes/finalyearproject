import { Controller, Get, Post, Body, Param, UseGuards, Request } from '@nestjs/common';
import { MockInterviewService } from './mock-interview.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Difficulty } from './mock-interview.service';

@Controller('mock')
@UseGuards(JwtAuthGuard)
export class MockInterviewController {
  constructor(private readonly mockInterviewService: MockInterviewService) {}

  @Post('start')
  startInterview(
    @Request() req: any,
    @Body()
    body: {
      company: string;
      role: string;
      difficulty: Difficulty;
    },
  ) {
    return this.mockInterviewService.startMockInterview(req.user.id, body);
  }

  @Post('answer')
  submitAnswer(
    @Request() req: any,
    @Body()
    body: {
      questionId: string;
      studentAnswer: string;
    },
  ) {
    return this.mockInterviewService.submitAnswer(req.user.id, body);
  }

  @Get('history')
  getHistory(@Request() req: any) {
    return this.mockInterviewService.getHistory(req.user.id);
  }

  @Get(':id')
  getInterviewDetails(@Request() req: any, @Param('id') id: string) {
    return this.mockInterviewService.getInterviewDetails(req.user.id, id);
  }
}
