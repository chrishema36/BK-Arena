import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { IsBoolean, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { JwtAuthGuard, Roles, RolesGuard } from '../auth/roles.guard';
import { PrismaService } from '../prisma/prisma.module';

class CreatePromotionDto {
  @IsString()
  code: string;

  @IsString()
  description: string;

  @IsInt()
  @Min(1)
  @Max(90)
  discountPercent: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  maxUses?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  eventId?: string;
}

class UpdatePromotionDto {
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsInt() @Min(1) @Max(90) discountPercent?: number;
  @IsOptional() @IsInt() @Min(1) maxUses?: number;
  @IsOptional() @IsBoolean() isActive?: boolean;
}

@Injectable()
export class PromotionsService {
  constructor(private prisma: PrismaService) {}

  listAdmin() {
    return this.prisma.promotion.findMany({
      include: { event: { select: { id: true, title: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async validateCode(code: string) {
    const promo = await this.prisma.promotion.findUnique({
      where: { code: code.trim().toUpperCase() },
    });
    if (!promo || !promo.isActive || promo.usedCount >= promo.maxUses) {
      throw new NotFoundException('Promotion code invalid or expired');
    }
    return {
      code: promo.code,
      description: promo.description,
      discountPercent: promo.discountPercent,
    };
  }

  async create(dto: CreatePromotionDto, actor: { userId: string; email: string; role: string }) {
    const cleanCode = dto.code.trim().toUpperCase();
    const exists = await this.prisma.promotion.findUnique({ where: { code: cleanCode } });
    if (exists) throw new BadRequestException('Promotion code already exists');

    const created = await this.prisma.promotion.create({
      data: {
        code: cleanCode,
        description: dto.description.trim(),
        discountPercent: dto.discountPercent,
        maxUses: dto.maxUses ?? 500,
        isActive: dto.isActive ?? true,
        eventId: dto.eventId || null,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        userId: actor.userId,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: 'CREATE_PROMOTION',
        resource: 'Promotion',
        resourceId: created.id,
        details: { code: created.code, discountPercent: created.discountPercent },
      },
    });
    return created;
  }

  async update(
    id: string,
    dto: UpdatePromotionDto,
    actor: { userId: string; email: string; role: string }
  ) {
    const updated = await this.prisma.promotion.update({
      where: { id },
      data: dto as any,
    });
    await this.prisma.auditLog.create({
      data: {
        userId: actor.userId,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: 'UPDATE_PROMOTION',
        resource: 'Promotion',
        resourceId: id,
        details: dto as any,
      },
    });
    return updated;
  }

  async remove(id: string, actor: { userId: string; email: string; role: string }) {
    await this.prisma.promotion.delete({ where: { id } });
    await this.prisma.auditLog.create({
      data: {
        userId: actor.userId,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: 'DELETE_PROMOTION',
        resource: 'Promotion',
        resourceId: id,
      },
    });
    return { deleted: true };
  }
}

@Controller('promotions')
export class PromotionsController {
  constructor(private promotionsService: PromotionsService) {}

  @Get('validate/:code')
  validate(@Param('code') code: string) {
    return this.promotionsService.validateCode(code);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('FINANCE_MANAGER', 'EVENT_MANAGER', 'TICKETING_MANAGER')
  @Get('admin')
  listAdmin() {
    return this.promotionsService.listAdmin();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('FINANCE_MANAGER', 'EVENT_MANAGER')
  @Post()
  create(@Body() dto: CreatePromotionDto, @Req() req: any) {
    return this.promotionsService.create(dto, req.user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('FINANCE_MANAGER', 'EVENT_MANAGER')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdatePromotionDto, @Req() req: any) {
    return this.promotionsService.update(id, dto, req.user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('FINANCE_MANAGER', 'EVENT_MANAGER')
  @Delete(':id')
  remove(@Param('id') id: string, @Req() req: any) {
    return this.promotionsService.remove(id, req.user);
  }
}

@Module({
  providers: [PromotionsService],
  controllers: [PromotionsController],
  exports: [PromotionsService],
})
export class PromotionsModule {}
