import { IsString, IsOptional, IsInt } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateMediaFileDto {
  @ApiProperty({ example: 'triciclo-01.jpg' })
  @IsString()
  filename: string;

  @ApiProperty({ example: '/uploads/tenant-uuid/image/abc123.jpg' })
  @IsString()
  path: string;

  @ApiProperty({ example: 'image/jpeg' })
  @IsString()
  mimeType: string;

  @ApiProperty({ example: 102400 })
  @IsInt()
  size: number;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsInt()
  order?: number;

  @ApiPropertyOptional({ example: 'Vista frontal del triciclo' })
  @IsOptional()
  @IsString()
  caption?: string;

  @ApiPropertyOptional({ example: 'modelos' })
  @IsOptional()
  @IsString()
  step?: string;
}
