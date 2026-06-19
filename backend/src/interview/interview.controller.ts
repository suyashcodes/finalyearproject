import { Controller, Get, Post, Body, Query, Param, UseGuards, Request } from '@nestjs/common';
import { InterviewService } from './interview.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Difficulty } from './interview.service';

@Controller('interview')
@UseGuards(JwtAuthGuard)
export class InterviewController {
  constructor(private readonly interviewService: InterviewService) {}

  @Post()
  createExperience(
    @Request() req: any,
    @Body()
    body: {
      companyName: string;
      role: string;
      experience: string;
      difficulty: Difficulty;
      questionsAsked: string;
    },
  ) {
    return this.interviewService.createExperience(req.user.id, body);
  }

  @Get()
  getExperiences(@Query('company') companyName?: string) {
    return this.interviewService.getExperiences(companyName);
  }

  @Get(':id')
  getExperienceById(@Param('id') id: string) {
    return this.interviewService.getExperienceById(id);
  }
}
