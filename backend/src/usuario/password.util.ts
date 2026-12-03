import { randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCb) as (pwd: string, salt: string, len: number) => Promise<Buffer>;

// La contraseña nunca se guarda en texto plano: se almacena "scrypt$<sal>$<hash>"
export async function hashPassword(password: string): Promise<string> {
  const sal = randomBytes(16).toString('hex');
  const hash = await scrypt(password, sal, 64);
  return `scrypt$${sal}$${hash.toString('hex')}`;
}

export async function verifyPassword(password: string, almacenado: string): Promise<boolean> {
  const [algoritmo, sal, hashHex] = almacenado.split('$');
  if (algoritmo !== 'scrypt' || !sal || !hashHex) return false;
  const esperado = Buffer.from(hashHex, 'hex');
  const calculado = await scrypt(password, sal, esperado.length);
  return timingSafeEqual(esperado, calculado);
}
