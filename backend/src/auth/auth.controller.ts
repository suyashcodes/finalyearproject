import { Controller, Post, Get, Put, Body, UseGuards, Request, NotImplementedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { DatabaseService } from '../database/database.service';
import { randomUUID } from 'crypto';

@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private db: DatabaseService,
  ) {}

  @Get('debug')
  debugAuth(@Request() req: any) {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return { error: 'No authorization header found' };
    }
    const token = authHeader.split(' ')[1];
    if (!token) {
      return { error: 'No token found in header' };
    }
    try {
      const parts = token.split('.');
      const header = JSON.parse(Buffer.from(parts[0], 'base64').toString('utf8'));
      const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString('utf8'));
      return { header, payload };
    } catch (e: any) {
      return { error: 'Failed to decode token: ' + e.message };
    }
  }

  @Post('register')
  register() {
    throw new NotImplementedException('Registration is handled via Google OAuth with JIT provisioning');
  }

  @Post('login')
  login() {
    throw new NotImplementedException('Login is handled via Google OAuth with JIT provisioning');
  }

  @UseGuards(JwtAuthGuard)
  @Get('profile')
  getProfile(@Request() req: any) {
    return req.user;
  }

  @UseGuards(JwtAuthGuard)
  @Put('profile')
  async updateProfile(
    @Request() req: any,
    @Body() body: { name?: string; role?: string; department?: string; year?: number; skills?: string[] },
  ) {
    const userId = req.user.id;

    if (body.name) {
      await this.db.query(
        'UPDATE "User" SET name = $1, "updatedAt" = NOW() WHERE id = $2',
        [body.name, userId]
      );
    }

    if (body.role && (body.role === 'STUDENT' || body.role === 'FACULTY')) {
      await this.db.query(
        'UPDATE "User" SET role = $1::"Role", "updatedAt" = NOW() WHERE id = $2',
        [body.role, userId]
      );
    }

    // Load current profile properties
    const profileCheck = await this.db.query(
      'SELECT department, year, skills FROM "StudentProfile" WHERE "userId" = $1',
      [userId]
    );

    if (profileCheck.rows.length > 0) {
      const current = profileCheck.rows[0];
      const department = body.department !== undefined ? body.department : current.department;
      const year = body.year !== undefined ? Number(body.year) : current.year;
      const skills = body.skills !== undefined ? body.skills : (current.skills || []);

      await this.db.query(
        'UPDATE "StudentProfile" SET department = $1, year = $2, skills = $3, "updatedAt" = NOW() WHERE "userId" = $4',
        [department, year, skills, userId]
      );
    } else {
      // If profile does not exist (fallback scenario)
      const profileId = randomUUID();
      await this.db.query(
        'INSERT INTO "StudentProfile" (id, "userId", department, year, skills) VALUES ($1, $2, $3, $4, $5)',
        [profileId, userId, body.department || 'Not Specified', body.year ? Number(body.year) : 1, body.skills || []]
      );
    }

    // Return the updated user and profile
    const userRes = await this.db.query(
      'SELECT id, email, name, role FROM "User" WHERE id = $1',
      [userId]
    );
    const user = userRes.rows[0];
    if (user) {
      const profileRes = await this.db.query(
        'SELECT department, year, skills, "resumeUrl" FROM "StudentProfile" WHERE "userId" = $1',
        [userId]
      );
      user.profile = profileRes.rows[0] || null;
    }

    return user;
  }
}
