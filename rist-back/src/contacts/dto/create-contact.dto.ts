import { IsString, IsOptional, IsBoolean, IsInt, IsDateString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateContactDto {
  @ApiProperty({ example: 'Juan Pérez' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ example: '593987654321' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ example: 'Triciclo' })
  @IsOptional()
  @IsString()
  product?: string;

  @ApiPropertyOptional({ example: 'Quito' })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({ example: 'greeting' })
  @IsOptional()
  @IsString()
  step?: string;

  @ApiPropertyOptional({ example: 'new' })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({ example: 'ad' })
  @IsOptional()
  @IsString()
  source?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  adProduct?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  lastMessageAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  lastIncoming?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  lmNo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  lmTs?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  lmCount?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  welcomed?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}
