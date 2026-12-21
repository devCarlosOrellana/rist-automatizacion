import { IsString, IsOptional, IsBoolean, IsInt } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateTemplateDto {
  @ApiProperty({ example: 'greeting', description: 'greeting, city, package, use, price, close, levanta' })
  @IsString()
  step: string;

  @ApiPropertyOptional({ example: 'Triciclo' })
  @IsOptional()
  @IsString()
  product?: string;

  @ApiProperty({ example: 'Hola! Bienvenido a {negocio}. ¿De qué ciudad nos escribe?' })
  @IsString()
  content: string;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsInt()
  order?: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional({ default: false, description: 'true = plantilla por defecto del admin' })
  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}
