import { IsString, IsOptional, IsBoolean, IsInt, IsNumber, Min, Max } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateAiConfigDto {
  @ApiProperty({ example: 'groq', description: 'groq, cerebras, gemini, openrouter' })
  @IsString()
  provider: string;

  @ApiProperty({ description: 'API key del proveedor' })
  @IsString()
  apiKey: string;

  @ApiPropertyOptional({ example: 'llama-3.1-70b-versatile' })
  @IsOptional()
  @IsString()
  model?: string;

  @ApiPropertyOptional({ example: 0, description: '0 = primer intento en la cadena' })
  @IsOptional()
  @IsInt()
  priority?: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional({ example: 500, description: 'Máximo de tokens en la respuesta' })
  @IsOptional()
  @IsInt()
  @Min(50)
  @Max(4096)
  maxTokens?: number;

  @ApiPropertyOptional({ example: 0.7, description: 'Temperatura de generación (0-2)' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(2)
  temperature?: number;

  @ApiPropertyOptional({ description: 'System prompt para el asistente' })
  @IsOptional()
  @IsString()
  systemPrompt?: string;
}
