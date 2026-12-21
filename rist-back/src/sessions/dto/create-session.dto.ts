import { IsString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateSessionDto {
  @ApiProperty({ example: 'extension', description: 'extension o cloud' })
  @IsString()
  type: string;

  @ApiPropertyOptional({ example: 'disconnected' })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({ example: '593999999999' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  userAgent?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  ipAddress?: string;

  @ApiPropertyOptional()
  @IsOptional()
  metadata?: any;
}
