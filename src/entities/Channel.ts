import { ChannelType, Visibility } from "../enums/enums";

export class Channel {
  private readonly channelId: string;
  private ownerId: string;
  private name: string;
  private description: string;
  private type: ChannelType;
  private visibility: Visibility;
  private readonly createdAt: Date;
  private updatedAt: Date;

  constructor(
    channelId: string,
    ownerId: string,
    name: string,
    type: ChannelType,
    visibility: Visibility,
  ) {
    this.channelId = channelId;
    this.ownerId = ownerId;
    this.name = name;
    this.description = "";
    this.type = type;
    this.visibility = visibility;
    this.createdAt = new Date();
    this.updatedAt = new Date();
  }

  // ── Ownership Checks ─────────────────────────────────────

  public isOwner(userId: string): boolean {
    return this.ownerId === userId;
  }

  // ── Visibility Checks ────────────────────────────────────

  public isPublic(): boolean {
    return this.visibility === Visibility.PUBLIC;
  }
  public isPrivate(): boolean {
    return this.visibility === Visibility.PRIVATE;
  }
  public isSecret(): boolean {
    return this.visibility === Visibility.SECRET;
  }

  // ── Getters ──────────────────────────────────────────────

  public getChannelId(): string {
    return this.channelId;
  }
  public getOwnerId(): string {
    return this.ownerId;
  }
  public getName(): string {
    return this.name;
  }
  public getDescription(): string {
    return this.description;
  }
  public getType(): ChannelType {
    return this.type;
  }
  public getVisibility(): Visibility {
    return this.visibility;
  }
  public getCreatedAt(): Date {
    return this.createdAt;
  }
  public getUpdatedAt(): Date {
    return this.updatedAt;
  }

  // ── Setters ──────────────────────────────────────────────

  public setName(name: string): void {
    this.name = name;
    this.updatedAt = new Date();
  }

  public setDescription(description: string): void {
    this.description = description;
    this.updatedAt = new Date();
  }

  public setVisibility(visibility: Visibility): void {
    this.visibility = visibility;
    this.updatedAt = new Date();
  }

  public transferOwnership(newOwnerId: string): void {
    this.ownerId = newOwnerId;
    this.updatedAt = new Date();
  }
}
