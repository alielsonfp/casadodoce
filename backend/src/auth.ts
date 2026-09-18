import { Context, Next } from 'hono';
import { AuthJWTPayload, Env, UserRole } from './types.js';

// Utilitários de codificação Base64URL para JWT
function base64UrlEncode(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function base64UrlDecode(str: string): string {
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4) {
    base64 += '=';
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

// 1. Hash de Senha com PBKDF2 e SHA-256 (WebCrypto Standard)
export async function hashPassword(senha: string, salt: string): Promise<string> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(senha),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const derivedKey = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: enc.encode(salt),
      iterations: 100000,
      hash: 'SHA-256'
    },
    keyMaterial,
    256
  );
  return Array.from(new Uint8Array(derivedKey))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateSalt(length = 16): string {
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  return Array.from(array)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

// 2. Emissão de JWT com HMAC SHA-256
export async function signJWT(payload: AuthJWTPayload, secret: string): Promise<string> {
  const header = { alg: 'HS256', typ: 'JWT' };
  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  
  const fullPayload = {
    ...payload,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60) // 7 dias de validade
  };
  const encodedPayload = base64UrlEncode(JSON.stringify(fullPayload));
  const dataToSign = `${encodedHeader}.${encodedPayload}`;

  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign('HMAC', key, enc.encode(dataToSign));
  const signatureBytes = new Uint8Array(signature);
  let binary = '';
  for (let i = 0; i < signatureBytes.byteLength; i++) {
    binary += String.fromCharCode(signatureBytes[i]);
  }
  const encodedSignature = btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  return `${dataToSign}.${encodedSignature}`;
}

// 3. Validação de JWT
export async function verifyJWT(token: string, secret: string): Promise<AuthJWTPayload | null> {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [encodedHeader, encodedPayload, encodedSignature] = parts;
    const dataToSign = `${encodedHeader}.${encodedPayload}`;

    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      enc.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );

    let base64 = encodedSignature.replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4) base64 += '=';
    const binary = atob(base64);
    const signatureBytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      signatureBytes[i] = binary.charCodeAt(i);
    }

    const isValid = await crypto.subtle.verify('HMAC', key, signatureBytes, enc.encode(dataToSign));
    if (!isValid) return null;

    const payloadText = base64UrlDecode(encodedPayload);
    const payload = JSON.parse(payloadText) as AuthJWTPayload;

    // Verificar expiração
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

// 4. Middleware de Autenticação Hono
export async function authMiddleware(c: Context<{ Bindings: Env; Variables: { user: AuthJWTPayload } }>, next: Next) {
  let token = '';

  const authHeader = c.req.header('Authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7).trim();
  } else {
    // Tenta ler cookie HttpOnly
    const cookieHeader = c.req.header('Cookie');
    if (cookieHeader) {
      const match = cookieHeader.match(/auth_token=([^;]+)/);
      if (match) token = match[1];
    }
  }

  if (!token) {
    return c.json({ sucesso: false, erro: 'Acesso não autorizado. Token ausente.' }, 401);
  }

  const secret = c.env.JWT_SECRET || 'casa_do_doce_jwt_secret_token_key_2026_super_forte';
  const user = await verifyJWT(token, secret);

  if (!user) {
    return c.json({ sucesso: false, erro: 'Token inválido ou expirado. Faça login novamente.' }, 401);
  }

  c.set('user', user);
  await next();
}

// 5. Middleware de RBAC (Controle de Acesso Baseado em Perfis)
export function rbacMiddleware(allowedRoles: UserRole[]) {
  return async (c: Context<{ Bindings: Env; Variables: { user: AuthJWTPayload } }>, next: Next) => {
    const user = c.get('user');
    if (!user) {
      return c.json({ sucesso: false, erro: 'Acesso não autorizado.' }, 401);
    }

    if (!allowedRoles.includes(user.perfil)) {
      return c.json({
        sucesso: false,
        erro: `Perfil '${user.perfil}' não tem permissão para acessar este recurso. Requer: ${allowedRoles.join(', ')}.`
      }, 403);
    }

    await next();
  };
}
