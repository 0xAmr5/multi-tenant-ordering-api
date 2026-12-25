import {Body,Controller,Get,Param,Patch,Post,Req,UseGuards,} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { OrdersService } from './orders.service';
import { CreateOrderDto, UpdateOrderStatusDto } from './dto/orders.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Orders')
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post(':tenantSlug')
  @ApiOperation({ summary: 'Public endpoint: Place a new order for a store' })
  createOrder(
    @Param('tenantSlug') tenantSlug: string,
    @Body() dto: CreateOrderDto,
  ) {
    return this.ordersService.createOrder(tenantSlug, dto);
  }

  @Get()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TENANT_OWNER, Role.STAFF)
  @ApiOperation({ summary: 'Get all orders for the authenticated store' })
  getTenantOrders(@Req() req: any) {
    return this.ordersService.getTenantOrders(req.user.tenantId);
  }

  @Patch(':id/status')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TENANT_OWNER, Role.STAFF)
  @ApiOperation({ summary: 'Update order status (Authenticated)' })
  updateOrderStatus(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.ordersService.updateOrderStatus(req.user.tenantId, id, dto);
  }
}
