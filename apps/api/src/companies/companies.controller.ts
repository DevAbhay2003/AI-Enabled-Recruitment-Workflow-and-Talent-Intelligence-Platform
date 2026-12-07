import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { JwtGuard } from '../auth/jwt.guard';
import { CompaniesService } from './companies.service';

@Controller('companies')
@UseGuards(JwtGuard)
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

  @Get()
  findAll(@Req() req: { user: { sub: string } }) {
    return this.companiesService.findAll(req.user.sub);
  }

  @Post()
  upsert(@Body() body: { name: string; website?: string; location?: string; notes?: string }) {
    return this.companiesService.upsert(body);
  }
}
