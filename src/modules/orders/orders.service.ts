import {BadRequestException,Injectable,NotFoundException,} from '@nestjs/common';
import { PaymentMethod, PaymentStatus, Prisma } from '@prisma/client';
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
      throw new NotFoundException('Store not found or inactive');
    }

    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('Order must contain at least one item');
    }

    // تنفيذ الطلب + التحقق من الأسعار + خصم المخزون + تسجيل الدفع في Transaction واحدة
    return this.prisma.$transaction(async (tx) => {
      let subtotal = new Prisma.Decimal(0);
      const orderItemsData: {
        productId: string;
        quantity: number;
        unitPrice: Prisma.Decimal;
        total: Prisma.Decimal;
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
            `Insufficient stock for ${product.name}. Available: ${product.stock}`,
          );
        }

        const itemTotal = product.price.mul(item.quantity);
        subtotal = subtotal.add(itemTotal);

        orderItemsData.push({
          productId: product.id,
          quantity: item.quantity,
          unitPrice: product.price,
          total: itemTotal,
        });

        // خصم الكمية من المخزون
        await tx.product.update({
          where: { id: product.id },
          data: { stock: { decrement: item.quantity } },
        });
      }

      // حساب رسوم التوصيل حسب المنطقة
      let deliveryFee = new Prisma.Decimal(0);
      if (dto.deliveryZoneId) {
        const zone = await tx.deliveryZone.findFirst({
          where: { id: dto.deliveryZoneId, tenantId: tenant.id, isActive: true },
        });
        if (!zone) {
          throw new NotFoundException('Delivery zone not found');
        }
        deliveryFee = zone.fee;
      }

      // رسوم خدمة InstaPay / Vodafone Cash (5 تحت 1000، 10 فوق 1000)
      let serviceFee = new Prisma.Decimal(0);
      if (
        dto.paymentMethod === PaymentMethod.INSTAPAY ||
        dto.paymentMethod === PaymentMethod.VODAFONE_CASH
      ) {
        serviceFee = subtotal.gte(1000)
          ? new Prisma.Decimal(10)
          : new Prisma.Decimal(5);
      }

      const totalAmount = subtotal.add(deliveryFee).add(serviceFee);
      const orderNumber = `#${Math.floor(1000 + Math.random() * 9000)}`;

      const paymentStatus =
        dto.paymentMethod === PaymentMethod.CASH
          ? PaymentStatus.PENDING
          : dto.receiptUrl
            ? PaymentStatus.UNDER_REVIEW
            : PaymentStatus.PENDING;

      return tx.order.create({
        data: {
          orderNumber,
          tenantId: tenant.id,
          deliveryZoneId: dto.deliveryZoneId,
          customerName: dto.customerName,
          customerPhone: dto.customerPhone,
          address: dto.address,
          tableNumber: dto.tableNumber,
          notes: dto.notes,
          subtotal,
          deliveryFee,
          serviceFee,
          totalAmount,
          items: {
            create: orderItemsData,
          },
          payment: {
            create: {
              method: dto.paymentMethod,
              status: paymentStatus,
              amount: totalAmount,
              receiptUrl: dto.receiptUrl,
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

  getTenantOrders(tenantId: string) {
    return this.prisma.order.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      include: {
        items: { include: { product: { select: { name: true } } } },
        payment: true,
        deliveryZone: true,
      },
    });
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
      include: { payment: true },
    });
  }
}
