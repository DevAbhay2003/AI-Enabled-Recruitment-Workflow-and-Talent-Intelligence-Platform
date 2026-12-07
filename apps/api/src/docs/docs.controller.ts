import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { JwtGuard } from '../auth/jwt.guard';
import { DocsService } from './docs.service';

@Controller('docs')
@UseGuards(JwtGuard)
export class DocsController {
  constructor(private readonly docsService: DocsService) {}

  @Get()
  list(@Req() req: { user: { sub: string } }, @Query('applicationId') applicationId?: string) {
    return this.docsService.list(req.user.sub, applicationId);
  }

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  upload(
    @Req() req: { user: { sub: string } },
    @Body('applicationId') applicationId: string,
    @Body('kind') kind: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.docsService.upload(req.user.sub, applicationId, kind || 'resume', file);
  }

  @Get(':id/download')
  async download(
    @Req() req: { user: { sub: string } },
    @Param('id') id: string,
    @Res() res: Response,
  ) {
    const info = await this.docsService.getDownloadInfo(req.user.sub, id);
    if (info.mode === 's3') {
      return res.redirect(info.signedUrl);
    }
    return res.download(info.filePath, info.filename);
  }

  @Delete(':id')
  remove(@Req() req: { user: { sub: string } }, @Param('id') id: string) {
    return this.docsService.remove(req.user.sub, id);
  }
}
