import { ChannelRole, ChannelType, Visibility } from "../enums/enums";
import {
  IChannelMembershipRepository,
  IChannelRepository,
  IMessageRepository,
  IUserRepository,
} from "../interfaces/repointerfaces";
import { PermissionChecker } from "./permissionchecker";
import { Channel } from "../entities/Channel";
import {
  AuthorizationException,
  ChannelNotFoundException,
  ConflictException,
  UserNotFoundException,
  ValidationException,
} from "../exceptions/exceptions";
import { v4 as uuidv4 } from "uuid";
import { ChannelMembership } from "../entities/ChannelMembership";
import { Message } from "../entities/Message";

const MAX_MESSAGE_LENGTH = 2000;

export class ChatService {
  private readonly userRepo: IUserRepository;
  private readonly channelRepo: IChannelRepository;
  private readonly membershipRepo: IChannelMembershipRepository;
  private readonly messageRepo: IMessageRepository;
  private readonly permissionChecker: PermissionChecker;

  constructor(
    userRepo: IUserRepository,
    channelRepo: IChannelRepository,
    membershipRepo: IChannelMembershipRepository,
    messageRepo: IMessageRepository,
    permissionChecker: PermissionChecker,
  ) {
    this.userRepo = userRepo;
    this.channelRepo = channelRepo;
    this.membershipRepo = membershipRepo;
    this.messageRepo = messageRepo;
    this.permissionChecker = permissionChecker;
  }

  //channel operations
  //create a channel
  createChannel(
    userId: string,
    name: string,
    type: ChannelType,
    visibility: Visibility,
  ): Channel {
    const user = this.userRepo.findById(userId);
    if (!user) throw new UserNotFoundException("User not found");
    const channelId = uuidv4();
    const channel = new Channel(channelId, userId, name, type, visibility);
    this.channelRepo.save(channel);

    //Auto add creator as owner
    const membership = new ChannelMembership(
      uuidv4(),
      channelId,
      userId,
      ChannelRole.OWNER,
    );
    this.membershipRepo.save(membership);
    return channel;
  }

  //delete channel
  deleteChannel(userId: string, channelId: string): void {
    const channel = this.channelRepo.findById(channelId);
    if (!channel) throw new ChannelNotFoundException("Channel not found");

    const user = this.userRepo.findById(userId);
    if (!user) throw new UserNotFoundException("User not found");

    //Guard
    if (!this.permissionChecker.canDeleteChannel(user, channel))
      throw new AuthorizationException(
        "only the channel owner or global admin can delete the channel",
      );

    //cascade delete memberships and messages
    for (const m of this.membershipRepo.findByChannel(channelId)) {
      this.membershipRepo.delete(m.getMembershipId());
    }
    for (const msg of this.messageRepo.findByChannel(channelId)) {
      this.messageRepo.delete(msg.getMessageId());
    }

    this.channelRepo.delete(channelId);
  }

  //update channel settings
  updateChannelSettings(
    channelId: string,
    userId: string,
    newName?: string,
    newDescription?: string,
    newVisibility?: Visibility,
  ): Channel {
    const channel = this.channelRepo.findById(channelId);
    if (!channel) throw new ChannelNotFoundException("Channel not found");

    const user = this.userRepo.findById(userId);
    if (!user) throw new UserNotFoundException("User not found");

    //Guard
    if (!this.permissionChecker.canUpdateChannelSettings(user, channel))
      throw new AuthorizationException(
        "only the channel owner can update settings",
      );

    if (newName) channel.setName(newName);
    if (newDescription) channel.setDescription(newDescription);
    if (newVisibility) channel.setVisibility(newVisibility);
    this.channelRepo.save(channel);
    return channel;
  }

  //transfer channel ownership
  transferOwnership(
    channelId: string,
    currentOwnerId: string,
    newOwnerId: string,
  ): Channel {
    const channel = this.channelRepo.findById(channelId);
    if (!channel) throw new ChannelNotFoundException("Channel not found");

    if (!channel.isOwner(currentOwnerId))
      throw new AuthorizationException(
        "only the current owner can transfer ownership",
      );

    const newOwnerMembership = this.membershipRepo.findByUserAndChannel(
      newOwnerId,
      channelId,
    );
    if (!newOwnerMembership)
      throw new ValidationException("new owner must be a channel member");

    const currentOwnerMembership = this.membershipRepo.findByUserAndChannel(
      currentOwnerId,
      channelId,
    );

    if (currentOwnerMembership) {
      currentOwnerMembership.setRole(ChannelRole.ADMIN);
      this.membershipRepo.update(currentOwnerMembership);
    }

    newOwnerMembership.setRole(ChannelRole.OWNER);
    this.membershipRepo.update(newOwnerMembership);

    channel.transferOwnership(newOwnerId);
    this.channelRepo.update(channel);
    return channel;
  }

  //membership operations
  //join channel
  joinChannel(channelId: string, userId: string): ChannelMembership {
    const channel = this.channelRepo.findById(channelId);
    if (!channel) throw new ChannelNotFoundException("Channel not found");

    const user = this.userRepo.findById(userId);
    if (!user) throw new UserNotFoundException("User not found");

    if (this.membershipRepo.isMember(userId, channelId)) {
      throw new ConflictException("User is already a member of the channel");
    }

    //guard
    if (!this.permissionChecker.canJoinChannel(user, channel))
      throw new AuthorizationException("This Channel is invite only");

    const membership = new ChannelMembership(
      uuidv4(),
      channelId,
      userId,
      ChannelRole.MEMBER,
    );
    this.membershipRepo.save(membership);
    return membership;
  }

  //leave channel
  leaveChannel(channelId: string, userId: string): void {
    const channel = this.channelRepo.findById(channelId);
    if (!channel) throw new ChannelNotFoundException("Channel not found");

    const membership = this.membershipRepo.findByUserAndChannel(
      userId,
      channelId,
    );
    if (!membership)
      throw new ValidationException("User is not a channel member");

    if (membership.isOwner()) {
      throw new ValidationException(
        "Channel owner cannot leave the channel without transferring ownership",
      );
    }

    this.membershipRepo.delete(membership.getMembershipId());
  }

  //invite a user to channel
  addMember(
    channelId: string,
    newUserId: string,
    inviterId: string,
  ): ChannelMembership {
    const channel = this.channelRepo.findById(channelId);
    if (!channel) throw new ChannelNotFoundException("Channel not found");

    const newUser = this.userRepo.findById(newUserId);
    if (!newUser) throw new UserNotFoundException("User not found");
    const inviterMembership = this.membershipRepo.findByUserAndChannel(
      inviterId,
      channelId,
    );

    //Guard
    if (!this.permissionChecker.canInviteToChannel(inviterMembership))
      throw new AuthorizationException("Only admins and above can invite");

    if (this.membershipRepo.isMember(newUserId, channelId)) {
      throw new ConflictException("User is already a member of the channel");
    }

    const membership = new ChannelMembership(
      uuidv4(),
      channelId,
      newUserId,
      ChannelRole.MEMBER,
    );
    this.membershipRepo.save(membership);
    return membership;
  }

  //remove a member from channel
  removeMember(
    channelId: string,
    userIdToRemove: string,
    removerId: string,
  ): void {
    const channel = this.channelRepo.findById(channelId);
    if (!channel) throw new ChannelNotFoundException("Channel not found");
    const removerMembership = this.membershipRepo.findByUserAndChannel(
      removerId,
      channelId,
    );
    const targetMembership = this.membershipRepo.findByUserAndChannel(
      userIdToRemove,
      channelId,
    );

    if (!targetMembership)
      throw new ValidationException("User to remove is not a member");

    //Guard
    if (
      !this.permissionChecker.canRemoveMember(
        removerMembership,
        targetMembership,
      )
    ) {
      if (targetMembership.isOwner()) {
        throw new AuthorizationException("Cannot remove channel owner");
      }
      throw new AuthorizationException(
        "User does not have permission to remove member",
      );
    }
    this.membershipRepo.delete(targetMembership.getMembershipId());
  }

  //change member role
  changeMemberRole(
    channelId: string,
    targetUserId: string,
    newRole: ChannelRole,
    requesterId: string,
  ): ChannelMembership {
    const channel = this.channelRepo.findById(channelId);
    if (!channel) throw new ChannelNotFoundException("Channel not found");

    const requester = this.userRepo.findById(requesterId);
    if (!requester) throw new UserNotFoundException("User not found");

    const targetMembership = this.membershipRepo.findByUserAndChannel(
      targetUserId,
      channelId,
    );
    if (!targetMembership)
      throw new ValidationException("Target user is not a channel member");
    //Guard
    if (
      !this.permissionChecker.canChangeMemberRole(
        requester,
        channel,
        targetMembership,
      )
    ) {
      if (targetMembership.isOwner()) {
        throw new ValidationException("Cannot change role of channel owner");
      }
      throw new AuthorizationException(
        "User does not have permission to change member role",
      );
    }

    if (newRole === ChannelRole.OWNER) {
      throw new ValidationException(
        "Cannot assign owner role through this method. Use transferOwnership instead.",
      );
    }

    targetMembership.setRole(newRole);
    this.membershipRepo.update(targetMembership);
    return targetMembership;
  }

  //message operations
  sendMessage(channelId: string, userId: string, content: string): Message {
    const channel = this.channelRepo.findById(channelId);
    if (!channel) throw new ChannelNotFoundException("Channel not found");

    const membership = this.membershipRepo.findByUserAndChannel(
      userId,
      channelId,
    );

    //Guard
    if (!this.permissionChecker.canSendMessage(membership, channel)) {
      if (!membership) {
        throw new AuthorizationException(
          "User must be a member to send messages in this channel",
        );
      }
      throw new AuthorizationException(
        "User does not have permission to send messages in this channel",
      );
    }
    this.validateMessageContent(content);

    const message = new Message(uuidv4(), channelId, userId, content);
    this.messageRepo.save(message);
    return message;
  }

  //edit message
  editMessage(messageId: string, userId: string, newContent: string): Message {
    const message = this.messageRepo.findById(messageId);
    if (!message) throw new ValidationException("Message not found");
    const user = this.userRepo.findById(userId);
    if (!user) throw new UserNotFoundException("User not found");
    //guard
    if (!this.permissionChecker.canEditMessage(user, message)) {
      throw new AuthorizationException("User cannot edit this message");
    }
    if (message.getIsDeleted()) {
      throw new ValidationException("Cannot edit a deleted message");
    }
    this.validateMessageContent(newContent);
    message.edit(newContent);
    this.messageRepo.update(message);
    return message;
  }

  //delete message
  deleteMessage(messageId: string, userId: string): void {
    const message = this.messageRepo.findById(messageId);
    if (!message) throw new ValidationException("Message not found");
    const user = this.userRepo.findById(userId);
    if (!user) throw new UserNotFoundException("User not found");

    const channel = this.channelRepo.findById(message.getChannelId());
    if (!channel) throw new ChannelNotFoundException("Channel not found");

    const membership = this.membershipRepo.findByUserAndChannel(
      userId,
      message.getChannelId(),
    );

    //guard
    if (
      !this.permissionChecker.canDeleteMessage(
        user,
        message,
        channel,
        membership,
      )
    ) {
      throw new AuthorizationException("User cannot delete this message");
    }

    message.markAsDeleted();
    this.messageRepo.update(message);
  }

  //query operations
  getMessages(channelId: string, userId: string): Message[] {
    const channel = this.channelRepo.findById(channelId);
    if (!channel) throw new ChannelNotFoundException("Channel not found");

    const user = this.userRepo.findById(userId);
    if (!user) throw new UserNotFoundException("User not found");

    const membership = this.membershipRepo.findByUserAndChannel(
      userId,
      channelId,
    );

    //Guard
    if (!this.permissionChecker.canViewMessages(user, channel, membership)) {
      throw new AuthorizationException(
        "User cannot view messages in this channel",
      );
    }
    return this.messageRepo
      .findByChannel(channelId)
      .filter((msg) => !msg.getIsDeleted());
  }

  getRecentMessages(
    channelId: string,
    userId: string,
    limit: number,
  ): Message[] {
    const channel = this.channelRepo.findById(channelId);
    if (!channel) throw new ChannelNotFoundException("Channel not found");

    const user = this.userRepo.findById(userId);
    if (!user) throw new UserNotFoundException("User not found");

    const membership = this.membershipRepo.findByUserAndChannel(
      userId,
      channelId,
    );

    //Guard
    if (!this.permissionChecker.canViewMessages(user, channel, membership)) {
      throw new AuthorizationException(
        "User cannot view messages in this channel",
      );
    }
    return this.messageRepo.findRecentByChannel(channelId, limit);
  }

  getVisibleChannels(userId: string): Channel[] {
    return this.channelRepo.findAll().filter((channel) => {
      const membership = this.membershipRepo.findByUserAndChannel(
        userId,
        channel.getChannelId(),
      );
      return this.permissionChecker.isChannelVisible(channel, membership);
    });
  }

  //get channels a user is member of
  getUserChannels(userId: string): Channel[] {
    return this.membershipRepo
      .findByUser(userId)
      .map((membership) => this.channelRepo.findById(membership.getChannelId()))
      .filter((channel): channel is Channel => channel !== null);
  }

  //get channel members
  getChannelMembers(
    channelId: string,
    requesterId: string,
  ): ChannelMembership[] {
    const channel = this.channelRepo.findById(channelId);
    if (!channel) throw new ChannelNotFoundException("Channel not found");
    if (!this.membershipRepo.isMember(requesterId, channelId)) {
      throw new AuthorizationException(
        "Only channel members can view member list",
      );
    }
    return this.membershipRepo.findByChannel(channelId);
  }

  //row level security
  getUserAccessibleMessages(userId: string): Message[] {
    const channelIds = this.membershipRepo
      .findByUser(userId)
      .map((membership) => membership.getChannelId());
    return this.messageRepo.findByChannelIds(channelIds);
  }

  //helper
  private validateMessageContent(content: string): void {
    if (!content || content.trim().length === 0) {
      throw new ValidationException("Message content cannot be empty");
    }

    if (content.length > MAX_MESSAGE_LENGTH) {
      throw new ValidationException(
        `Message content cannot exceed ${MAX_MESSAGE_LENGTH} characters`,
      );
    }
  }
}
