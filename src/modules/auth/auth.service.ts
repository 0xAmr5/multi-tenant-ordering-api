import {Injectable,ConflictException,UnauthorizedException,} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { Role } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { LoginDto, RegisterTenantDto } from './dto/auth.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async registerTenant(dto: RegisterTenantDto) {
    const existingTenant = await this.prisma.tenant.findUnique({
      where: { slug: dto.storeSlug },
    });
    if (existingTenant) {
      throw new ConflictException('Store slug already exists');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    // إنشاء المتجر + حساب المالك في Transaction واحدة عشان لو حصل خطأ يرجع كل حاجة
    const result = await this.prisma.$transaction(async (tx) => {
      const tenant = await tx.tenant.create({
        data: {
          name: dto.storeName,
          slug: dto.storeSlug,
        },
      });

      const user = await tx.user.create({
        data: {
          tenantId: tenant.id,
          fullName: dto.ownerName,
          phone: dto.phone,
          password: hashedPassword,
          role: Role.TENANT_OWNER,
        },
      });

      return { tenant, user };
    });

    const token = this.signToken(
      result.user.id,
      result.user.role,
      result.tenant.id,
    );

    return {
      accessToken: token,
      tenant: {
        id: result.tenant.id,
        name: result.tenant.name,
        slug: result.tenant.slug,
      },
      user: {
        id: result.user.id,
        fullName: result.user.fullName,
        phone: result.user.phone,
        role: result.user.role,
      },
    };
  }

  async login(dto: LoginDto) {
    let tenantId: string | null = null;

    if (dto.tenantSlug) {
      const tenant = await this.prisma.tenant.findUnique({
        where: { slug: dto.tenantSlug },
      });
      if (!tenant) {
        throw new UnauthorizedException('Invalid store slug or credentials');
      }
      tenantId = tenant.id;
    }

    const user = await this.prisma.user.findFirst({
      where: {
        phone: dto.phone,
        tenantId: tenantId,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const token = this.signToken(user.id, user.role, user.tenantId);

    return {
      accessToken: token,
      user: {
        id: user.id,
        fullName: user.fullName,
        phone: user.phone,
        role: user.role,
        tenantId: user.tenantId,
      },
    };
  }

  private signToken(userId: string, role: Role, tenantId: string | null) {
    return this.jwtService.sign({
      sub: userId,
      role,
      tenantId,
    });
  }
}
