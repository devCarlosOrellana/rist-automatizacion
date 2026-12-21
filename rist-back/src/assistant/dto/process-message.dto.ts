import { IsString, IsOptional, IsNotEmpty } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ProcessMessageDto {
  @ApiProperty({ description: 'Nombre del contacto en WhatsApp' })
  @IsString()
  @IsNotEmpty()
  contactName: string;

  @ApiProperty({ description: 'Mensaje entrante del contacto' })
  @IsString()
  @IsNotEmpty()
  message: string;

  @ApiPropertyOptional({ description: 'Teléfono del contacto' })
  @IsString()
  @IsOptional()
  contactPhone?: string;
}
