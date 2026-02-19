import { ChannelRole } from "../enums/enums";

/**
 * ChannelMembership Entity
 * Represents a user's membership in a channel with channel-specific role.
 * Single Responsibility: Manages channel-level permissions for a user.
 */
export class ChannelMembership {
  private readonly membershipId: string;
  private readonly channelId: string;
  private readonly userId: string;
  private role: ChannelRole;
  private readonly joinedAt: Date;
  private lastReadAt: Date;

  constructor(
    membershipId: string,
    channelId: string,
    userId: string,
    role: ChannelRole,
  ) {
    this.membershipId = membershipId;
    this.channelId = channelId;
    this.userId = userId;
    this.role = role;
    this.joinedAt = new Date();
    this.lastReadAt = new Date();
  }

  // ── Permission Checks
  public isOwner(): boolean {
    return this.role === ChannelRole.OWNER;
  }

  public isAdmin(): boolean {
    return this.role === ChannelRole.ADMIN || this.role === ChannelRole.OWNER;
  }

  public canModerate(): boolean {
    return this.isAdmin();
  }

  public canInvite(): boolean {
    return this.isAdmin();
  }

  // ── Getters
  public getMembershipId(): string {
    return this.membershipId;
  }
  public getChannelId(): string {
    return this.channelId;
  }
  public getUserId(): string {
    return this.userId;
  }
  public getRole(): ChannelRole {
    return this.role;
  }
  public getJoinedAt(): Date {
    return this.joinedAt;
  }
  public getLastReadAt(): Date {
    return this.lastReadAt;
  }

  // ── Setters
  public setRole(role: ChannelRole): void {
    this.role = role;
  }
  public setLastReadAt(time: Date): void {
    this.lastReadAt = time;
  }
}
