import { Channel } from "../entities/Channel";
import { IChannelRepository } from "../interfaces/repointerfaces";

export class InMemoryChannelRepository implements IChannelRepository {
  private readonly channels: Map<string, Channel> = new Map<string, Channel>();
  save(channel: Channel): Channel {
    this.channels.set(channel.getChannelId(), channel);
    return channel;
  }

  findById(channelId: string): Channel | null {
    return this.channels.get(channelId) || null;
  }

  findAll(): Channel[] {
    return Array.from(this.channels.values());
  }

  update(channel: Channel): void {
    this.channels.set(channel.getChannelId(), channel);
  }

  delete(channelId: string): void {
    this.channels.delete(channelId);
  }
}
