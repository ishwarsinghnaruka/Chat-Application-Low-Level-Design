import { User } from "../entities/User";
import { Message } from "../entities/Message";

import { Channel } from "../entities/Channel";
import { ChannelMembership } from "../entities/ChannelMembership";

export class PermissionChecker {
  //Channel Permissions
  canDeleteChannel(user: User, channel: Channel): boolean {
    return user.isAdmin() || channel.isOwner(user.getUserId());
  }

  canUpdateChannelSettings(user: User, channel: Channel): boolean {
    return channel.isOwner(user.getUserId());
  }

  canJoinChannel(user: User, channel: Channel): boolean {
    if (channel.isPublic()) return true;
    return user.isAdmin();
  }

  canInviteToChannel(membership: ChannelMembership | null): boolean {
    return membership !== null && membership.canInvite();
  }

  canRemoveMember(
    removerMembership: ChannelMembership | null,
    targetMembership: ChannelMembership | null,
  ): boolean {
    if (!removerMembership || !targetMembership) return false;
    if (!removerMembership.canModerate()) return false;
    if (targetMembership.isOwner()) return false;
    return true;
  }

  canChangeMemberRole(
    requester: User,
    channel: Channel,
    targetMembership: ChannelMembership | null,
  ): boolean {
    if (!channel.isOwner(requester.getUserId())) return false;
    if (!targetMembership) return false;
    if (targetMembership.isOwner()) return false;
    return true;
  }

  //Message Permissions
  canSendMessage(
    membership: ChannelMembership | null,
    channel: Channel,
  ): boolean {
    if (!membership) return false;
    if (channel.getType().toString() === "ANNOUNCEMENT")
      return membership.canModerate();
    return true;
  }

  canEditMessage(user: User, message: Message): boolean {
    return message.isOwnedBy(user.getUserId());
  }

  canDeleteMessage(
    user: User,
    message: Message,
    channel: Channel,
    membership: ChannelMembership | null,
  ): boolean {
    return (
      message.isOwnedBy(user.getUserId()) || // Message author
      channel.isOwner(user.getUserId()) || // Channel owner
      (membership !== null && membership.canModerate()) || // Channel admin
      user.isAdmin() // Global admin
    );
  }

  canViewMessages(
    user: User,
    channel: Channel,
    membership: ChannelMembership | null,
  ): boolean {
    if (channel.isPublic()) return true;
    return membership !== null;
  }

  isChannelVisible(
    channel: Channel,
    membership: ChannelMembership | null,
  ): boolean {
    if (channel.isPublic()) return true;
    return membership !== null;
  }
}
