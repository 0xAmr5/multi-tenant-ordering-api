import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateDeliveryZoneDto } from './dto/create-delivery-zone.dto';

@Injectable()
export class DeliveryZonesService {
  constructor(private prisma: PrismaService) {}

  async create(tenantId: string, dto: CreateDeliveryZoneDto) {
    return this.prisma.deliveryZone.create({
      data: {
        tenantId,
        name: dto.name,
        fee: dto.fee,
        isActive: dto.isActive ?? true,
      },
    });
  }

  async findPublicBySlug(slug: string) {
    return this.prisma.deliveryZone.findMany({
      where: {
        tenant: { slug, isActive: true },
        isActive: true,
      },
      orderBy: { fee: 'asc' },
    });
  }

  async findAllForTenant(tenantId: string) {
    return this.prisma.deliveryZone.findMany({
      where: { tenantId },
      orderBy: { fee: 'asc' },
    });
  }

  async remove(tenantId: string, id: string) {
    const zone = await this.prisma.deliveryZone.findFirst({
      where: { id, tenantId },
    });
    if (!zone) {
      throw new NotFoundException('Delivery zone not found');
    }
    return this.prisma.deliveryZone.delete({ where: { id } });
  }
}
