import {
  Body,
  Controller,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtGuard } from '../auth/jwt.guard';
import { ImportService } from './import.service';

@Controller('import')
@UseGuards(JwtGuard)
export class ImportController {
  constructor(private readonly importService: ImportService) {}

  @Post('csv')
  @UseInterceptors(FileInterceptor('file'))
  importCsv(@Req() req: { user: { sub: string } }, @UploadedFile() file: Express.Multer.File) {
    return this.importService.importCsv(req.user.sub, file);
  }

  @Post('quick-add')
  quickAdd(
    @Req() req: { user: { sub: string } },
    @Body()
    dto: {
      url?: string;
      jdText?: string;
      roleTitle?: string;
      companyName?: string;
      location?: string;
      source?: string;
    },
  ) {
    return this.importService.quickAdd(req.user.sub, dto);
  }
}
