import { ValidationException } from "../exceptions/exceptions";

/**
 * Message Entity
 * Single Responsibility: Represents a message and manages its lifecycle (edit/delete).
 */
export class Message {
  private readonly messageId: string;
  private readonly channelId: string;
  private readonly authorId: string;
  private content: string;
  private readonly createdAt: Date;
  private editedAt: Date | null;
  private isEdited: boolean;
  private isDeleted: boolean;

  constructor(
    messageId: string,
    channelId: string,
    authorId: string,
    content: string,
  ) {
    this.messageId = messageId;
    this.channelId = channelId;
    this.authorId = authorId;
    this.content = content;
    this.createdAt = new Date();
    this.editedAt = null;
    this.isEdited = false;
    this.isDeleted = false;
  }

  // Ownership Check

  public isOwnedBy(userId: string): boolean {
    return this.authorId === userId;
  }

  // Operations

  public edit(newContent: string): void {
    if (this.isDeleted) {
      throw new ValidationException("Cannot edit a deleted message");
    }
    if (!newContent || newContent.trim().length === 0) {
      throw new ValidationException("Message content cannot be empty");
    }
    this.content = newContent;
    this.editedAt = new Date();
    this.isEdited = true;
  }

  public markAsDeleted(): void {
    this.isDeleted = true;
    this.content = "[This message was deleted]";
  }

  // ── Getters ───────────────────────────────────────────────

  public getMessageId(): string {
    return this.messageId;
  }
  public getChannelId(): string {
    return this.channelId;
  }
  public getAuthorId(): string {
    return this.authorId;
  }
  public getContent(): string {
    return this.content;
  }
  public getCreatedAt(): Date {
    return this.createdAt;
  }
  public getEditedAt(): Date | null {
    return this.editedAt;
  }
  public getIsEdited(): boolean {
    return this.isEdited;
  }
  public getIsDeleted(): boolean {
    return this.isDeleted;
  }
}
