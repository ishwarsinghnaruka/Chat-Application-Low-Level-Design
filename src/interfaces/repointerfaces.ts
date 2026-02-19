import { User } from "../entities/User";
import { Message } from "../entities/Message";
import { Channel } from "../entities/Channel";
import { ChannelMembership } from "../entities/ChannelMembership";

export interface IUserRepository {
  save(user: User): User;
  findById(userId: string): User | null;
  findByEmail(email: string): User | null;
  findByUsername(username: string): User | null;
  update(user: User): void;
  delete(userId: string): void;
}

export interface IChannelRepository {
  save(channel: Channel): Channel;
  findById(channelId: string): Channel | null;
  findAll(): Channel[];
  update(channel: Channel): void;
  delete(channelId: string): void;
}

export interface IChannelMembershipRepository {
  save(membership: ChannelMembership): ChannelMembership;
  findById(membershipId: string): ChannelMembership | null;
  findByUserAndChannel(
    userId: string,
    channelId: string,
  ): ChannelMembership | null;
  findByChannel(channelId: string): ChannelMembership[];
  findByUser(userId: string): ChannelMembership[];
  isMember(userId: string, channelId: string): boolean;
  update(membership: ChannelMembership): void;
  delete(membershipId: string): void;
}

export interface IMessageRepository {
  save(message: Message): Message;
  findById(messageId: string): Message | null;
  findByChannel(channelId: string): Message[];
  findRecentByChannel(channelId: string, limit: number): Message[];
  findByChannelIds(channelIds: string[]): Message[];
  update(message: Message): void;
  delete(messageId: string): void;
}
