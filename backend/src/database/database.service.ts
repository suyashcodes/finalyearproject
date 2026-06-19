import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool, QueryResult, QueryResultRow } from 'pg';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private pool: Pool;

  constructor(private configService: ConfigService) {
    const connectionString = this.configService.get<string>('DATABASE_URL');
    if (!connectionString) {
      throw new Error('DATABASE_URL env variable is required');
    }
    this.pool = new Pool({
      connectionString,
      ssl: {
        rejectUnauthorized: false, // Standard for Supabase connection URLs
      },
    });
  }

  async onModuleInit() {
    try {
      // Test connection
      await this.pool.query('SELECT 1');
      console.log('Successfully connected to the database.');

      // Auto-run schema initialization
      await this.initializeDatabase();
    } catch (error) {
      console.error('Failed to connect or initialize the database:', error);
    }
  }

  async onModuleDestroy() {
    await this.pool.end();
    console.log('Database pool connection closed.');
  }

  /**
   * Execute a query against the database.
   */
  async query<T extends QueryResultRow = any>(text: string, params?: any[]): Promise<QueryResult<T>> {
    return this.pool.query<T>(text, params);
  }

  /**
   * Run a set of queries in a transaction.
   */
  async transaction<T>(callback: (client: any) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await callback(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Reads schema.sql and runs it to initialize the database tables if they do not exist.
   */
  private async initializeDatabase() {
    try {
      const schemaPath = path.join(process.cwd(), 'schema.sql');
      if (fs.existsSync(schemaPath)) {
        console.log('Initializing database schema from schema.sql...');
        const schemaSql = fs.readFileSync(schemaPath, 'utf8');
        // Execute the full schema script
        await this.pool.query(schemaSql);
        console.log('Database schema initialization completed successfully.');
      } else {
        console.warn(`schema.sql not found at ${schemaPath}. Skipping initialization.`);
      }
    } catch (error) {
      console.error('Failed to run schema initialization script:', error);
      throw error;
    }
  }
}
