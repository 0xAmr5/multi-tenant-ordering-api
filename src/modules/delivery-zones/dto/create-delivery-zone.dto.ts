import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateDeliveryZoneDto {
  @ApiProperty({ example: 'El Shorouk 1' })
  @IsString()
  name: string;

  @ApiProperty({ example: 45 })
  @IsNumber()
  @Min(0)
  fee: number;

  @ApiProperty({ example: true, required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
