import { Body, Controller, Delete, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { DeliveryZonesService } from './delivery-zones.service';
import { CreateDeliveryZoneDto } from './dto/create-delivery-zone.dto';

@ApiTags('Delivery Zones')
@Controller('delivery-zones')
export class DeliveryZonesController {
  constructor(private readonly service: DeliveryZonesService) {}

  @Get(':tenantSlug')
  @ApiOperation({ summary: 'Public: List active delivery zones for a store' })
  findPublic(@Param('tenantSlug') tenantSlug: string) {
    return this.service.findPublicBySlug(tenantSlug);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a delivery zone (Authenticated)' })
  create(@Req() req: any, @Body() dto: CreateDeliveryZoneDto) {
    return this.service.create(req.user.tenantId, dto);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List all delivery zones for authenticated store' })
  findAll(@Req() req: any) {
    return this.service.findAllForTenant(req.user.tenantId);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a delivery zone (Authenticated)' })
  remove(@Req() req: any, @Param('id') id: string) {
    return this.service.remove(req.user.tenantId, id);
  }
}
