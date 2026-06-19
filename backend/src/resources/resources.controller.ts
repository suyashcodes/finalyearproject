import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  Param,
  UseGuards,
  Request,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ResourcesService } from './resources.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ResourceType } from './resources.service';

@Controller('resources')
@UseGuards(JwtAuthGuard)
export class ResourcesController {
  constructor(private readonly resourcesService: ResourcesService) {}

  @Post()
  @UseInterceptors(FileInterceptor('file'))
  uploadResource(
    @Request() req: any,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body()
    body: {
      title: string;
      description: string;
      subject: string;
      semester: string;
      tags: string; // tags come as stringified JSON or comma separated string
      fileType: ResourceType;
      fileUrl?: string;
      isPlacement?: string;
    },
  ) {
    let tagsArray: string[] = [];
    try {
      tagsArray = JSON.parse(body.tags);
    } catch {
      tagsArray = body.tags ? body.tags.split(',').map((t) => t.trim()) : [];
    }

    return this.resourcesService.uploadResource(req.user.id, file, {
      title: body.title,
      description: body.description,
      subject: body.subject,
      semester: Number(body.semester),
      tags: tagsArray,
      fileType: body.fileType,
      fileUrl: body.fileUrl,
      isPlacement: body.isPlacement === 'true',
    });
  }

  @Get()
  getResources(@Query('isPlacement') isPlacement?: string) {
    return this.resourcesService.getAllResources(isPlacement === 'true');
  }

  @Get('search')
  searchResources(@Request() req: any, @Query('q') query: string, @Query('isPlacement') isPlacement?: string) {
    return this.resourcesService.semanticSearch(req.user.id, query || '', isPlacement === 'true');
  }

  @Post(':id/bookmark')
  toggleBookmark(@Request() req: any, @Param('id') resourceId: string) {
    return this.resourcesService.toggleBookmark(req.user.id, resourceId);
  }

  @Get('bookmarks')
  getBookmarks(@Request() req: any) {
    return this.resourcesService.getBookmarkedResources(req.user.id);
  }
}
