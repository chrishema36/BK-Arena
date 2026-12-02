import {
  Body,
  Controller,
  Delete,
  Get,
  Injectable,
  Module,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { IsBoolean, IsInt, IsOptional, IsString } from 'class-validator';
import { JwtAuthGuard, Roles, RolesGuard } from '../auth/roles.guard';
import { PrismaService } from '../prisma/prisma.module';

class CreateSponsorDto {
  @IsString() name: string;
  @IsString() category: string;
  @IsString() ledMessage: string;
  @IsOptional() @IsString() accentColor?: string;
  @IsOptional() @IsString() placement?: string;
  @IsOptional() @IsString() logoUrl?: string;
  @IsOptional() @IsBoolean() isPlaceholder?: boolean;
  @IsOptional() @IsBoolean() isActive?: boolean;
  @IsOptional() @IsInt() sortOrder?: number;
}

@Injectable()
export class SponsorsService {
  constructor(private prisma: PrismaService) {}

  listActive() {
    return this.prisma.sponsor.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });
  }

  listAll() {
    return this.prisma.sponsor.findMany({ orderBy: { sortOrder: 'asc' } });
  }

  async create(dto: CreateSponsorDto, actor: { userId: string; email: string; role: string }) {
    const rec = await this.prisma.sponsor.create({
      data: {
        name: dto.name.trim(),
        category: dto.category.trim(),
        ledMessage: dto.ledMessage.trim(),
        accentColor: dto.accentColor || '#E9B94B',
        placement: dto.placement || 'COURTSIDE_LED',
        logoUrl: dto.logoUrl || null,
        isPlaceholder: dto.isPlaceholder ?? true,
        isActive: dto.isActive ?? true,
        sortOrder: dto.sortOrder ?? 10,
      },
    });
    await this.prisma.auditLog.create({
      data: {
        userId: actor.userId,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: 'CREATE_SPONSOR_LED',
        resource: 'Sponsor',
        resourceId: rec.id,
        details: { name: rec.name },
      },
    });
    return rec;
  }

  async update(id: string, dto: Partial<CreateSponsorDto>, actor: { userId: string; email: string; role: string }) {
    const rec = await this.prisma.sponsor.update({
      where: { id },
      data: dto as any,
    });
    await this.prisma.auditLog.create({
      data: {
        userId: actor.userId,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: 'UPDATE_SPONSOR_LED',
        resource: 'Sponsor',
        resourceId: id,
        details: dto as any,
      },
    });
    return rec;
  }

  async remove(id: string, actor: { userId: string; email: string; role: string }) {
    await this.prisma.sponsor.delete({ where: { id } });
    await this.prisma.auditLog.create({
      data: {
        userId: actor.userId,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: 'DELETE_SPONSOR_LED',
        resource: 'Sponsor',
        resourceId: id,
      },
    });
    return { deleted: true };
  }
}

@Controller('sponsors')
export class SponsorsController {
  constructor(private sponsorsService: SponsorsService) {}

  @Get()
  listPublic() {
    return this.sponsorsService.listActive();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('VENUE_MANAGER', 'EVENT_MANAGER')
  @Get('admin')
  listAdmin() {
    return this.sponsorsService.listAll();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('VENUE_MANAGER')
  @Post()
  create(@Body() dto: CreateSponsorDto, @Req() req: any) {
    return this.sponsorsService.create(dto, req.user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('VENUE_MANAGER')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: Partial<CreateSponsorDto>, @Req() req: any) {
    return this.sponsorsService.update(id, dto, req.user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('VENUE_MANAGER')
  @Delete(':id')
  remove(@Param('id') id: string, @Req() req: any) {
    return this.sponsorsService.remove(id, req.user);
  }
}

@Module({
  providers: [SponsorsService],
  controllers: [SponsorsController],
  exports: [SponsorsService],
})
export class SponsorsModule {}
