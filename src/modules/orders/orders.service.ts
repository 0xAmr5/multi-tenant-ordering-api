import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateOrderDto, UpdateOrderStatusDto } from './dto/orders.dto';

@Injectable()
export class OrdersService {
  constructor(private prisma: PrismaService) {}

  async createOrder(tenantSlug: string, dto: CreateOrderDto) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { slug: tenantSlug, isActive: true },
    });

    if (!tenant) {
      throw new NotFoundException('Store not found');
    }

    return this.prisma.$transaction(async (tx) => {
      let subtotal = 0;
      const orderItemsData: {
        productId: string;
        quantity: number;
        unitPrice: number;
        total: number;
      }[] = [];

      for (const item of dto.items) {
        const product = await tx.product.findFirst({
          where: { id: item.productId, tenantId: tenant.id, isAvailable: true },
        });

        if (!product) {
          throw new NotFoundException(`Product ${item.productId} not found`);
        }

        if (product.stock < item.quantity) {
          throw new BadRequestException(
            `Insufficient stock for ${product.name}`,
          );
        }

        const unitPrice = Number(product.price);
        const itemTotal = unitPrice * item.quantity;
        subtotal += itemTotal;

        orderItemsData.push({
          productId: product.id,
          quantity: item.quantity,
          unitPrice,
          total: itemTotal,
        });

        await tx.product.update({
          where: { id: product.id },
          data: { stock: { decrement: item.quantity } },
        });
      }

      let deliveryFee = 0;
      if (dto.deliveryZoneId) {
        const zone = await tx.deliveryZone.findFirst({
          where: { id: dto.deliveryZoneId, tenantId: tenant.id, isActive: true },
        });
        if (!zone) {
          throw new NotFoundException('Delivery zone not found');
        }
        deliveryFee = Number(zone.fee);
      }

      let serviceFee = 0;
      if (
        dto.paymentMethod === 'INSTAPAY' ||
        dto.paymentMethod === 'VODAFONE_CASH'
      ) {
        serviceFee = subtotal < 1000 ? 5 : 10;
      }

      const totalAmount = subtotal + deliveryFee + serviceFee;
      const orderNumber = `#${Math.floor(1000 + Math.random() * 9000)}`;

      const paymentStatus =
        dto.paymentMethod === 'CASH'
          ? 'PENDING'
          : dto.receiptUrl
            ? 'UNDER_REVIEW'
            : 'PENDING';

      return tx.order.create({
        data: {
          orderNumber,
          tenantId: tenant.id,
          deliveryZoneId: dto.deliveryZoneId ?? null,
          customerName: dto.customerName,
          customerPhone: dto.customerPhone,
          address: dto.address ?? null,
          tableNumber: dto.tableNumber ?? null,
          subtotal,
          deliveryFee,
          serviceFee,
          totalAmount,
          status: 'PENDING',
          notes: dto.notes ?? null,
          items: {
            create: orderItemsData,
          },
          payment: {
            create: {
              method: dto.paymentMethod,
              status: paymentStatus,
              amount: totalAmount,
              receiptUrl: dto.receiptUrl ?? null,
            },
          },
        },
        include: {
          items: { include: { product: { select: { name: true } } } },
          payment: true,
          deliveryZone: true,
        },
      });
    });
  }

  async getOrdersForTenant(
    tenantId: string,
    status?: string,
    page = 1,
    limit = 20,
  ) {
    const skip = (page - 1) * limit;
    const where: any = { tenantId };

    if (status) {
      where.status = status;
    }

    const [data, total] = await this.prisma.$transaction([
      this.prisma.order.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          items: { include: { product: { select: { name: true } } } },
          payment: true,
          deliveryZone: true,
        },
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async updateOrderStatus(
    tenantId: string,
    orderId: string,
    dto: UpdateOrderStatusDto,
  ) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, tenantId },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return this.prisma.order.update({
      where: { id: orderId },
      data: { status: dto.status },
      include: {
        items: { include: { product: { select: { name: true } } } },
        payment: true,
        deliveryZone: true,
      },
    });
  }
}
