import { IsString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateMetricDto {
  @ApiProperty({ example: 'nuevo', description: 'nuevo, respondido, caliente, contesto, levanta, cita' })
  @IsString()
  type: string;

  @ApiPropertyOptional({ example: 'Juan Pérez' })
  @IsOptional()
  @IsString()
  contactName?: string;

  @ApiPropertyOptional({ example: 'Triciclo' })
  @IsOptional()
  @IsString()
  product?: string;

  @ApiPropertyOptional({ description: 'Datos extra en JSON' })
  @IsOptional()
  data?: any;
}
