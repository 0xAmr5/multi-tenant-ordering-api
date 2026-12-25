import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { PrismaService } from '../../prisma/prisma.service';

describe('OrdersService', () => {
  let service: OrdersService;
  let prisma: any;

  beforeEach(async () => {
    prisma = {
      tenant: { findUnique: jest.fn() },
      order: { findMany: jest.fn(), count: jest.fn() },
      $transaction: jest.fn((arg) =>
        typeof arg === 'function' ? arg(prisma) : Promise.all(arg),
      ),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrdersService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<OrdersService>(OrdersService);
  });

  it('should throw NotFoundException if tenant does not exist', async () => {
    prisma.tenant.findUnique.mockResolvedValue(null);

    await expect(
      service.createOrder('unknown-slug', {
        customerName: 'Ali',
        customerPhone: '01000000000',
        paymentMethod: 'CASH',
        items: [{ productId: 'p1', quantity: 1 }],
      } as any),
    ).rejects.toThrow(NotFoundException);
  });

  it('should return paginated orders with metadata', async () => {
    prisma.order.findMany.mockResolvedValue([{ id: 'o1', totalAmount: 365 }]);
    prisma.order.count.mockResolvedValue(1);

    const result = await service.getOrdersForTenant('t1', 'PENDING', 1, 10);

    expect(result.data).toHaveLength(1);
    expect(result.meta).toEqual({
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1,
    });
  });
});
