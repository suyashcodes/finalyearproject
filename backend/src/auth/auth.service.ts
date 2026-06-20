import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { randomUUID } from 'crypto';

@Injectable()
export class AuthService {
  constructor(private db: DatabaseService) {}

  /**
   * JIT (Just-In-Time) provisions a user and a default profile if they don't already exist.
   * If they exist under a different ID (e.g. wiped Supabase Auth users), dynamically updates all references
   * and links them to the new ID.
   */
  async findOrCreateUser(id: string, email: string, name: string) {
    // 1. Check if user exists by ID
    const userRes = await this.db.query(
      'SELECT id, email, name, role FROM "User" WHERE id = $1',
      [id]
    );

    let user = userRes.rows[0];

    if (!user) {
      // 2. Check if user exists by email (but has a different ID)
      const emailRes = await this.db.query(
        'SELECT id, email, name, role FROM "User" WHERE email = $1',
        [email]
      );
      
      const existingUserByEmail = emailRes.rows[0];

      if (existingUserByEmail) {
        const oldId = existingUserByEmail.id;
        console.log(`Linking existing user email ${email} from old ID ${oldId} to new ID ${id}`);
        
        // Update all foreign key references first (since ON UPDATE CASCADE is not configured)
        await this.db.query('UPDATE "StudentProfile" SET "userId" = $1 WHERE "userId" = $2', [id, oldId]);
        await this.db.query('UPDATE "Resource" SET "uploadedById" = $1 WHERE "uploadedById" = $2', [id, oldId]);
        await this.db.query('UPDATE "InterviewExperience" SET "studentId" = $1 WHERE "studentId" = $2', [id, oldId]);
        await this.db.query('UPDATE "MockInterview" SET "studentId" = $1 WHERE "studentId" = $2', [id, oldId]);
        await this.db.query('UPDATE "Bookmark" SET "studentId" = $1 WHERE "studentId" = $2', [id, oldId]);
        await this.db.query('UPDATE "SearchHistory" SET "studentId" = $1 WHERE "studentId" = $2', [id, oldId]);
        
        // Finally, update the primary key on the User table
        await this.db.query('UPDATE "User" SET id = $1 WHERE id = $2', [id, oldId]);
        
        // Reload user details
        const reloadedRes = await this.db.query(
          'SELECT id, email, name, role FROM "User" WHERE id = $1',
          [id]
        );
        user = reloadedRes.rows[0];
      } else {
        console.log(`JIT provisioning brand new user: ${email} (${id})`);
        // 3. Create the new User record
        const newUserRes = await this.db.query(
          'INSERT INTO "User" (id, email, name, role) VALUES ($1, $2, $3, $4) RETURNING id, email, name, role',
          [id, email, name || 'Student', 'STUDENT']
        );
        user = newUserRes.rows[0];

        // 4. Create a default StudentProfile
        const profileId = randomUUID();
        await this.db.query(
          'INSERT INTO "StudentProfile" (id, "userId", department, year, skills) VALUES ($1, $2, $3, $4, $5)',
          [profileId, id, 'Not Specified', 1, []]
        );
      }
    }

    // 5. Load the StudentProfile details
    const profileRes = await this.db.query(
      'SELECT department, year, skills, "resumeUrl" FROM "StudentProfile" WHERE "userId" = $1',
      [user.id]
    );
    user.profile = profileRes.rows[0] || null;

    return user;
  }
}
