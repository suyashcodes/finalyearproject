import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { passportJwtSecret } from 'jwks-rsa';
import { AuthService } from './auth.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    private authService: AuthService,
  ) {
    const jwksUri = configService.get<string>('SUPABASE_JWKS_URL') || 'https://xpzsrpnlpgzgpifgrzxm.supabase.co/auth/v1/.well-known/jwks.json';
    const jwtSecret = configService.get<string>('SUPABASE_JWT_SECRET') || 'edulinksecret';

    const jwksProvider = passportJwtSecret({
      cache: true,
      rateLimit: true,
      jwksRequestsPerMinute: 5,
      jwksUri: jwksUri,
    });

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKeyProvider: (request: any, rawJwtToken: any, done: any) => {
        try {
          const parts = rawJwtToken.split('.');
          if (parts.length < 2) {
            return done(new Error('Invalid token structure'));
          }
          const header = JSON.parse(Buffer.from(parts[0], 'base64').toString('utf8'));
          
          if (header.alg === 'HS256') {
            // Symmetric HS256 signature verification (uses JWT Secret)
            done(null, jwtSecret);
          } else {
            // Asymmetric signature verification (uses JWKS public keys)
            jwksProvider(request, rawJwtToken, done);
          }
        } catch (err) {
          done(err);
        }
      },
      algorithms: ['HS256', 'ES256', 'RS256'], // Allow symmetric HS256 and asymmetric ES256/RS256 algorithms
    });
  }

  async validate(payload: any) {
    if (!payload || !payload.sub || !payload.email) {
      throw new UnauthorizedException('Invalid JWT payload from Supabase');
    }

    const userId = payload.sub;
    const email = payload.email;
    const name =
      payload.user_metadata?.full_name ||
      payload.user_metadata?.name ||
      email.split('@')[0];

    try {
      const user = await this.authService.findOrCreateUser(userId, email, name);
      return user;
    } catch (error) {
      console.error('Error JIT provisioning user in JwtStrategy:', error);
      throw new UnauthorizedException('Failed to provision or load user details');
    }
  }
}
