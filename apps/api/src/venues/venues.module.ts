import { Body, Controller, Get, Injectable, Module, Param, Put, Req, UseGuards } from '@nestjs/common';
import { BK_ARENA_SPACES } from '@bk-arena/shared';
import { IsObject, IsString } from 'class-validator';
import { JwtAuthGuard, Roles, RolesGuard } from '../auth/roles.guard';
import { PrismaService } from '../prisma/prisma.module';

class UpdateContentDto {
  @IsString()
  title: string;

  @IsObject()
  value: Record<string, any>;
}

@Injectable()
export class VenuesService {
  constructor(private prisma: PrismaService) {}

  async getVenueSummary() {
    const [venue, configurations, contentRows] = await Promise.all([
      this.prisma.venue.findFirst(),
      this.prisma.venueConfiguration.findMany({ orderBy: { layoutType: 'asc' } }),
      this.prisma.siteContent.findMany(),
    ]);

    const content: Record<string, any> = {};
    contentRows.forEach((c) => {
      content[c.key] = c.value;
    });

    return {
      venue,
      configurations,
      spaces: BK_ARENA_SPACES,
      content,
    };
  }

  async getContentList() {
    return this.prisma.siteContent.findMany({ orderBy: { key: 'asc' } });
  }

  async updateContent(
    key: string,
    dto: UpdateContentDto,
    actor: { userId: string; email: string; role: string }
  ) {
    const updated = await this.prisma.siteContent.upsert({
      where: { key },
      update: { title: dto.title, value: dto.value },
      create: { key, title: dto.title, value: dto.value },
    });

    await this.prisma.auditLog.create({
      data: {
        userId: actor.userId,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: 'UPDATE_SITE_CONTENT',
        resource: 'SiteContent',
        resourceId: key,
        details: dto.value,
      },
    });

    return updated;
  }
}

@Controller('venues')
export class VenuesController {
  constructor(private venuesService: VenuesService) {}

  @Get()
  summary() {
    return this.venuesService.getVenueSummary();
  }

  @Get('content')
  content() {
    return this.venuesService.getContentList();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('VENUE_MANAGER', 'EVENT_MANAGER')
  @Put('content/:key')
  updateContent(@Param('key') key: string, @Body() dto: UpdateContentDto, @Req() req: any) {
    return this.venuesService.updateContent(key, dto, req.user);
  }
}

@Module({
  providers: [VenuesService],
  controllers: [VenuesController],
  exports: [VenuesService],
})
export class VenuesModule {}
