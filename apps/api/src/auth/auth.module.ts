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
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import * as bcrypt from 'bcryptjs';
import { IsBoolean, IsEmail, IsOptional, IsString, MinLength } from 'class-validator';
import { PrismaService } from '../prisma/prisma.module';
import { JwtStrategy } from './jwt.strategy';
import { JwtAuthGuard, Roles, RolesGuard } from './roles.guard';

class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;
}

class RegisterDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsString()
  @MinLength(2)
  fullName: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  country?: string;
}

class CreateStaffUserDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsString()
  @MinLength(2)
  fullName: string;

  @IsString()
  roleSlug: string;
}

class UpdateStaffUserDto {
  @IsOptional() @IsString() fullName?: string;
  @IsOptional() @IsString() roleSlug?: string;
  @IsOptional() @IsBoolean() isActive?: boolean;
}

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService
  ) {}

  async login(dto: LoginDto, ipAddress?: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase().trim() },
      include: { role: { include: { permissions: { include: { permission: true } } } } },
    });
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const token = await this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role.slug,
      fullName: user.fullName,
    });

    await this.prisma.auditLog.create({
      data: {
        userId: user.id,
        actorEmail: user.email,
        actorRole: user.role.slug,
        action: 'AUTH_LOGIN',
        resource: 'User',
        resourceId: user.id,
        ipAddress: ipAddress ?? null,
      },
    });

    return {
      accessToken: token,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role.slug,
        roleName: user.role.name,
        permissions: user.role.permissions.map((p) => p.permission.key),
      },
    };
  }

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase().trim() },
    });
    if (existing) {
      throw new BadRequestException('An account with this email already exists');
    }
    const guestRole = await this.prisma.role.findUnique({ where: { slug: 'GUEST' } });
    if (!guestRole) {
      throw new BadRequestException('Default GUEST role missing');
    }
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: {
        email: dto.email.toLowerCase().trim(),
        passwordHash,
        fullName: dto.fullName.trim(),
        phone: dto.phone?.trim() ?? null,
        country: dto.country?.trim() || 'Rwanda',
        roleId: guestRole.id,
      },
      include: { role: true },
    });

    const token = await this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role.slug,
      fullName: user.fullName,
    });

    return {
      accessToken: token,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role.slug,
        roleName: user.role.name,
        permissions: ['events:read'],
      },
    };
  }

  async listRolesAndUsers() {
    const [roles, users] = await Promise.all([
      this.prisma.role.findMany({
        include: { permissions: { include: { permission: true } } },
        orderBy: { name: 'asc' },
      }),
      this.prisma.user.findMany({
        select: {
          id: true,
          email: true,
          fullName: true,
          isActive: true,
          createdAt: true,
          role: { select: { slug: true, name: true } },
        },
        orderBy: { createdAt: 'asc' },
      }),
    ]);
    return { roles, users };
  }

  async createStaffUser(dto: CreateStaffUserDto, actor: { userId: string; email: string; role: string }) {
    const email = dto.email.toLowerCase().trim();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) throw new BadRequestException('A user with this email already exists');

    const role = await this.prisma.role.findUnique({ where: { slug: dto.roleSlug } });
    if (!role) throw new BadRequestException('Invalid role slug');

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const created = await this.prisma.user.create({
      data: {
        email,
        passwordHash,
        fullName: dto.fullName.trim(),
        roleId: role.id,
        isActive: true,
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        isActive: true,
        createdAt: true,
        role: { select: { slug: true, name: true } },
      },
    });

    await this.prisma.auditLog.create({
      data: {
        userId: actor.userId,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: 'CREATE_STAFF_USER',
        resource: 'User',
        resourceId: created.id,
        details: { email: created.email, roleSlug: dto.roleSlug },
      },
    });
    return created;
  }

  async updateStaffUser(
    id: string,
    dto: UpdateStaffUserDto,
    actor: { userId: string; email: string; role: string }
  ) {
    const existing = await this.prisma.user.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('User not found');

    let roleId: string | undefined;
    if (dto.roleSlug) {
      const role = await this.prisma.role.findUnique({ where: { slug: dto.roleSlug } });
      if (!role) throw new BadRequestException('Invalid role slug');
      roleId = role.id;
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data: {
        ...(dto.fullName !== undefined && { fullName: dto.fullName.trim() }),
        ...(roleId !== undefined && { roleId }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        isActive: true,
        createdAt: true,
        role: { select: { slug: true, name: true } },
      },
    });

    await this.prisma.auditLog.create({
      data: {
        userId: actor.userId,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: 'UPDATE_STAFF_USER',
        resource: 'User',
        resourceId: id,
        details: dto as any,
      },
    });
    return updated;
  }

  async deleteStaffUser(id: string, actor: { userId: string; email: string; role: string }) {
    if (id === actor.userId) {
      throw new BadRequestException('You cannot delete your own active administrator account');
    }
    await this.prisma.user.delete({ where: { id } });
    await this.prisma.auditLog.create({
      data: {
        userId: actor.userId,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: 'DELETE_STAFF_USER',
        resource: 'User',
        resourceId: id,
      },
    });
    return { deleted: true };
  }
}

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('login')
  login(@Body() dto: LoginDto, @Req() req: any) {
    return this.authService.login(dto, req.ip);
  }

  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  me(@Req() req: any) {
    return req.user;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN')
  @Get('rbac')
  rbac() {
    return this.authService.listRolesAndUsers();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN')
  @Post('users')
  createUser(@Body() dto: CreateStaffUserDto, @Req() req: any) {
    return this.authService.createStaffUser(dto, req.user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN')
  @Patch('users/:id')
  updateUser(@Param('id') id: string, @Body() dto: UpdateStaffUserDto, @Req() req: any) {
    return this.authService.updateStaffUser(id, dto, req.user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN')
  @Delete('users/:id')
  deleteUser(@Param('id') id: string, @Req() req: any) {
    return this.authService.deleteStaffUser(id, req.user);
  }
}

@Module({
  imports: [
    PassportModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'bk-arena-kigali-dev-jwt-secret-change-in-production-2026',
      signOptions: { expiresIn: '12h' },
    }),
  ],
  providers: [AuthService, JwtStrategy, RolesGuard],
  controllers: [AuthController],
  exports: [AuthService, JwtModule, RolesGuard],
})
export class AuthModule {}
