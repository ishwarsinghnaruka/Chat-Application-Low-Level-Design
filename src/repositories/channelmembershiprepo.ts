import { ChannelMembership } from "../entities/ChannelMembership";
import { IChannelMembershipRepository } from "../interfaces/repointerfaces";

export class InMemoryChannelMembershipRepository implements IChannelMembershipRepository {
  private readonly memberships: Map<string, ChannelMembership> = new Map<
    string,
    ChannelMembership
  >();

  save(membership: ChannelMembership): ChannelMembership {
    this.memberships.set(membership.getMembershipId(), membership);
    return membership;
  }

  findById(membershipId: string): ChannelMembership | null {
    return this.memberships.get(membershipId) || null;
  }

  findByUserAndChannel(
    userId: string,
    channelId: string,
  ): ChannelMembership | null {
    for (const membership of this.memberships.values()) {
      if (
        membership.getUserId() === userId &&
        membership.getChannelId() === channelId
      ) {
        return membership;
      }
    }
    return null;
  }

  findByChannel(channelId: string): ChannelMembership[] {
    const result: ChannelMembership[] = [];
    for (const membership of this.memberships.values()) {
      if (membership.getChannelId() === channelId) {
        result.push(membership);
      }
    }
    return result;
  }

  findByUser(userId: string): ChannelMembership[] {
    const result: ChannelMembership[] = [];
    for (const membership of this.memberships.values()) {
      if (membership.getUserId() === userId) {
        result.push(membership);
      }
    }
    return result;
  }

  isMember(userId: string, channelId: string): boolean {
    return this.findByUserAndChannel(userId, channelId) !== null;
  }

  update(membership: ChannelMembership): void {
    this.memberships.set(membership.getMembershipId(), membership);
  }

  delete(membershipId: string): void {
    this.memberships.delete(membershipId);
  }
}
