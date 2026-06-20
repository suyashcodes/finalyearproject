import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { SupabaseService } from '../database/supabase.service';
import { AuthService } from './auth.service';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private supabaseService: SupabaseService,
    private authService: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers.authorization;
    if (!authHeader) {
      throw new UnauthorizedException('No authorization header found');
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      throw new UnauthorizedException('No bearer token found');
    }

    try {
      // Direct token verification via Supabase Auth
      const { data: { user }, error } = await this.supabaseService.getClient().auth.getUser(token);
      
      if (error || !user) {
        throw new UnauthorizedException(`Supabase auth failed: ${error?.message || 'User details not found'}`);
      }

      const userId = user.id;
      const email = user.email || '';
      const name =
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        email.split('@')[0];

      // JIT Provisioning
      const dbUser = await this.authService.findOrCreateUser(userId, email, name);
      
      request.user = dbUser;
      return true;
    } catch (err: any) {
      console.error('Error verifying token in JwtAuthGuard:', err);
      // Propagate the specific inner error message so it is visible in the client console/network response
      const specificError = err.response?.message || err.message || String(err);
      throw new UnauthorizedException(`Token verification failed: ${specificError}`);
    }
  }
}
