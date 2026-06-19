import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { DatabaseService } from './database/database.service';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly db: DatabaseService,
  ) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('health')
  async getHealth() {
    let dbStatus = 'unhealthy';
    try {
      await this.db.query('SELECT 1');
      dbStatus = 'healthy';
    } catch (err) {
      console.error('Health check database query failed:', err);
    }

    return {
      status: dbStatus === 'healthy' ? 'ok' : 'error',
      database: dbStatus,
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    };
  }
}
