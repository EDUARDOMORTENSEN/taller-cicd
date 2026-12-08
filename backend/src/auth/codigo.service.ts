import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';

// Códigos de verificación de correo: 6 dígitos aleatorios, guardados solo como HMAC-SHA-256.
@Injectable()
export class CodigoService {
  constructor(private readonly config: ConfigService) {}

  // Genera un código de seis dígitos con un generador criptográfico (000000–999999)
  generar(): string {
    return randomInt(0, 1_000_000).toString().padStart(6, '0');
  }

  // Resumen HMAC-SHA-256 con OTP_PEPPER: en la base nunca se guarda el código en texto plano
  resumen(codigo: string): string {
    return createHmac('sha256', this.config.getOrThrow<string>('OTP_PEPPER')).update(codigo).digest('hex');
  }

  // Compara en tiempo constante para no filtrar información por el tiempo de respuesta
  coincide(codigo: string, resumen: string): boolean {
    if (!/^\d{6}$/.test(codigo) || !/^[a-f0-9]{64}$/.test(resumen)) return false;
    return timingSafeEqual(Buffer.from(this.resumen(codigo), 'hex'), Buffer.from(resumen, 'hex'));
  }
}
