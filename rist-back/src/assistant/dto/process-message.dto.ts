import { IsString, IsNotEmpty, IsOptional, IsBoolean } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ProcessMessageDto {
  @ApiProperty({ description: 'Nombre del contacto en WhatsApp' })
  @IsString()
  @IsNotEmpty()
  contactName!: string;

  @ApiProperty({ description: 'Mensaje del cliente' })
  @IsString()
  @IsNotEmpty()
  message!: string;

  @ApiPropertyOptional({ description: 'Teléfono del contacto' })
  @IsString()
  @IsOptional()
  contactPhone?: string;

  @ApiPropertyOptional({
    description: 'Indica si es un mensaje de seguimiento (el bot ya respondió antes a este contacto)',
    default: false,
  })
  @IsBoolean()
  @IsOptional()
  isFollowUp?: boolean;
}
