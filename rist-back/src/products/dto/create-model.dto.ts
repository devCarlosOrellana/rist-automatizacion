import { IsString, IsOptional, IsBoolean, IsInt, IsNumber } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateModelDto {
  @ApiProperty({ example: 'S5' })
  @IsString()
  name: string;

  @ApiProperty({ example: 350.00 })
  @IsNumber()
  price: number;

  @ApiPropertyOptional({ example: 320.00 })
  @IsOptional()
  @IsNumber()
  cashPrice?: number;

  @ApiPropertyOptional({ example: 380.00 })
  @IsOptional()
  @IsNumber()
  creditPrice?: number;

  @ApiPropertyOptional({ example: 10, default: 0 })
  @IsOptional()
  @IsInt()
  stock?: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsInt()
  order?: number;
}
