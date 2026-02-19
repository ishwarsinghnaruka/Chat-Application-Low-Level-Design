import { GlobalRole } from "../enums/enums";

/**
 * User Entity
 * Single Responsibility: Represents a user and encapsulates their state + permission checks
 */
export class User {
  private readonly userId: string;
  private username: string;
  private email: string;
  private passwordHash: string;
  private globalRole: GlobalRole;
  private readonly createdAt: Date;
  private lastActiveAt: Date;

  constructor(
    userId: string,
    username: string,
    email: string,
    passwordHash: string,
  ) {
    this.userId = userId;
    this.username = username;
    this.email = email;
    this.passwordHash = passwordHash;
    this.globalRole = GlobalRole.MEMBER;
    this.createdAt = new Date();
    this.lastActiveAt = new Date();
  }

  // ── Permission Checks ──────────────────────────────────────

  public isAdmin(): boolean {
    return this.globalRole === GlobalRole.ADMIN;
  }

  public isModerator(): boolean {
    return (
      this.globalRole === GlobalRole.MODERATOR ||
      this.globalRole === GlobalRole.ADMIN
    );
  }

  // ── Getters ───────────────────────────────────────────────

  public getUserId(): string {
    return this.userId;
  }
  public getUsername(): string {
    return this.username;
  }
  public getEmail(): string {
    return this.email;
  }
  public getPasswordHash(): string {
    return this.passwordHash;
  }
  public getGlobalRole(): GlobalRole {
    return this.globalRole;
  }
  public getCreatedAt(): Date {
    return this.createdAt;
  }
  public getLastActiveAt(): Date {
    return this.lastActiveAt;
  }

  // ── Setters ───────────────────────────────────────────────

  public setUsername(username: string): void {
    this.username = username;
  }
  public setGlobalRole(role: GlobalRole): void {
    this.globalRole = role;
  }
  public setLastActiveAt(time: Date): void {
    this.lastActiveAt = time;
  }
}
