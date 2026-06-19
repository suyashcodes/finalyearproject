import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { randomUUID } from 'crypto';

@Injectable()
export class AuthService {
  constructor(private db: DatabaseService) {}

  /**
   * JIT (Just-In-Time) provisions a user and a default profile if they don't already exist.
   * If they do exist, returns their user record and profile details.
   */
  async findOrCreateUser(id: string, email: string, name: string) {
    // 1. Check if user exists
    const userRes = await this.db.query(
      'SELECT id, email, name, role FROM "User" WHERE id = $1',
      [id]
    );

    let user = userRes.rows[0];

    if (!user) {
      console.log(`JIT provisioning user: ${email} (${id})`);
      // 2. Create the User record
      const newUserRes = await this.db.query(
        'INSERT INTO "User" (id, email, name, role) VALUES ($1, $2, $3, $4) RETURNING id, email, name, role',
        [id, email, name || 'Student', 'STUDENT']
      );
      user = newUserRes.rows[0];

      // 3. Create a default StudentProfile
      const profileId = randomUUID();
      await this.db.query(
        'INSERT INTO "StudentProfile" (id, "userId", department, year, skills) VALUES ($1, $2, $3, $4, $5)',
        [profileId, id, 'Not Specified', 1, []]
      );
    }

    // 4. Load the StudentProfile details
    const profileRes = await this.db.query(
      'SELECT department, year, skills, "resumeUrl" FROM "StudentProfile" WHERE "userId" = $1',
      [user.id]
    );
    user.profile = profileRes.rows[0] || null;

    return user;
  }
}
