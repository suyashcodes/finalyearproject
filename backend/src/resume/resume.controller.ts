import {
  Controller,
  Get,
  Post,
  UseGuards,
  Request,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ResumeService } from './resume.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('resume')
@UseGuards(JwtAuthGuard)
export class ResumeController {
  constructor(private readonly resumeService: ResumeService) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  uploadResume(@Request() req: any, @UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new Error('Please select a resume PDF file to upload.');
    }
    return this.resumeService.analyzeResume(req.user.id, file);
  }

  @Get('analysis')
  getAnalysis(@Request() req: any) {
    return this.resumeService.getAnalysis(req.user.id);
  }
}
