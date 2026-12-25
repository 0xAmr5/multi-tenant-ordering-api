import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { CatalogService } from './catalog.service';
import { CreateCategoryDto, CreateProductDto, UpdateStockDto } from './dto/catalog.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Catalog')
@Controller('catalog')
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get(':tenantSlug/menu')
  @ApiOperation({ summary: 'Public endpoint: Get store categories & products by slug' })
  getPublicMenu(@Param('tenantSlug') tenantSlug: string) {
    return this.catalogService.getCategoriesByTenantSlug(tenantSlug);
  }

  @Post('categories')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TENANT_OWNER, Role.STAFF)
  @ApiOperation({ summary: 'Create a new category (Authenticated)' })
  createCategory(@Req() req: any, @Body() dto: CreateCategoryDto) {
    return this.catalogService.createCategory(req.user.tenantId, dto);
  }

  @Post('products')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TENANT_OWNER, Role.STAFF)
  @ApiOperation({ summary: 'Create a new product (Authenticated)' })
  createProduct(@Req() req: any, @Body() dto: CreateProductDto) {
    return this.catalogService.createProduct(req.user.tenantId, dto);
  }

  @Patch('products/:id/stock')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TENANT_OWNER, Role.STAFF)
  @ApiOperation({ summary: 'Update product inventory stock (Authenticated)' })
  updateStock(@Req() req: any, @Param('id') id: string, @Body() dto: UpdateStockDto) {
    return this.catalogService.updateStock(req.user.tenantId, id, dto);
  }
}
