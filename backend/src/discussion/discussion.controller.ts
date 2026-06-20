import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { DiscussionService, CreatePostDto } from './discussion.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('discussion')
@UseGuards(JwtAuthGuard)
export class DiscussionController {
  constructor(private readonly discussionService: DiscussionService) {}

  @Post()
  createPost(
    @Request() req: any,
    @Body() body: CreatePostDto,
  ) {
    return this.discussionService.createPost(req.user.id, body);
  }

  @Get()
  getThreads(
    @Request() req: any,
    @Query('category') category?: string,
    @Query('feedType') feedType?: string,
  ) {
    return this.discussionService.getThreads(req.user.id, { category, feedType });
  }

  @Get('following')
  getFollowing(@Request() req: any) {
    return this.discussionService.getFollowingList(req.user.id);
  }

  @Get(':id')
  getThreadDetail(
    @Request() req: any,
    @Param('id') id: string,
  ) {
    return this.discussionService.getThreadDetail(req.user.id, id);
  }

  @Post('follow/:userId')
  toggleFollow(
    @Request() req: any,
    @Param('userId') userId: string,
  ) {
    return this.discussionService.toggleFollow(req.user.id, userId);
  }
}
