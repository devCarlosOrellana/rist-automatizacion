import {
  Injectable,
  UnauthorizedException,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      include: { tenant: true },
    });

    if (!user || !user.active) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const valid = await bcrypt.compare(dto.password, user.password);
    if (!valid) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    // Verificar que el tenant esté activo y no expirado
    if (!user.tenant.active) {
      throw new UnauthorizedException('Cuenta suspendida');
    }
    if (user.tenant.expiresAt && user.tenant.expiresAt < new Date()) {
      throw new UnauthorizedException('Suscripción expirada');
    }

    const token = this.signToken(user.id, user.role, user.tenantId);

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        tenantId: user.tenantId,
        tenantName: user.tenant.name,
      },
    };
  }

  async register(dto: RegisterDto) {
    const hash = await bcrypt.hash(dto.password, 12);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        password: hash,
        name: dto.name,
        role: dto.role || 'CLIENT',
        tenantId: dto.tenantId,
      },
      include: { tenant: true },
    });

    const token = this.signToken(user.id, user.role, user.tenantId);

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        tenantId: user.tenantId,
        tenantName: user.tenant.name,
      },
    };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { tenant: true },
    });
    if (!user) throw new NotFoundException('Usuario no encontrado');

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      tenantId: user.tenantId,
      tenantName: user.tenant.name,
      tenantSlug: user.tenant.slug,
    };
  }

  /** Validar token de extensión (por token del tenant) */
  async validateExtensionToken(token: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { token },
    });

    if (!tenant || !tenant.active) {
      throw new UnauthorizedException('Token de extensión inválido');
    }
    if (tenant.expiresAt && tenant.expiresAt < new Date()) {
      throw new UnauthorizedException('Token expirado');
    }

    return tenant;
  }

  private signToken(userId: string, role: string, tenantId: string): string {
    return this.jwt.sign({ sub: userId, role, tenantId });
  }
}
