import { Message } from "../entities/Message";
import { IMessageRepository } from "../interfaces/repointerfaces";

export class InMemoryMessageRepository implements IMessageRepository {
  private readonly messages: Map<string, Message> = new Map<string, Message>();

  save(message: Message): Message {
    this.messages.set(message.getMessageId(), message);
    return message;
  }

  findById(messageId: string): Message | null {
    return this.messages.get(messageId) || null;
  }

  findByChannel(channelId: string): Message[] {
    const result: Message[] = [];
    for (const message of this.messages.values()) {
      if (message.getChannelId() === channelId) {
        result.push(message);
      }
    }
    return result;
  }

  update(message: Message): void {
    this.messages.set(message.getMessageId(), message);
  }

  delete(messageId: string): void {
    this.messages.delete(messageId);
  }

  findByChannelIds(channelIds: string[]): Message[] {
    const result: Message[] = [];
    for (const message of this.messages.values()) {
      if (channelIds.includes(message.getChannelId())) {
        result.push(message);
      }
    }
    return result;
  }

  findRecentByChannel(channelId: string, limit: number): Message[] {
    const messages = this.findByChannel(channelId);
    return messages
      .sort((a, b) => b.getCreatedAt().getTime() - a.getCreatedAt().getTime())
      .slice(0, limit);
  }
}
