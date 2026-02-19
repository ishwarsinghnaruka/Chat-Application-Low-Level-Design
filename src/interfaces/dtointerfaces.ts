import {
  ChannelType,
  Visibility,
  ChannelRole,
  GlobalRole,
} from "../enums/enums";

//Request DTOs
export interface CreateChannelRequest {
  name: string;
  type: ChannelType;
  visibility: Visibility;
}

export interface UpdateChannelRequest {
  name?: string;
  description?: string;
  visibility?: Visibility;
}

export interface SendMessageRequest {
  content: string;
}

export interface EditMessageRequest {
  content: string;
}

export interface InviteMemberRequest {
  userId: string;
}

export interface ChangeMemberRoleRequest {
  newRole: ChannelRole;
}

export interface TransferOwnershipRequest {
  newOwnerId: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

// ============================================================
// RESPONSE DTOs
// ============================================================

export interface UserDTO {
  userId: string;
  username: string;
  email: string;
  globalRole: GlobalRole;
  createdAt: string;
  lastActiveAt: string;
}

export interface ChannelDTO {
  channelId: string;
  ownerId: string;
  name: string;
  description: string;
  type: ChannelType;
  visibility: Visibility;
  createdAt: string;
}

export interface ChannelMembershipDTO {
  membershipId: string;
  channelId: string;
  userId: string;
  role: ChannelRole;
  joinedAt: string;
}

export interface MessageDTO {
  messageId: string;
  channelId: string;
  authorId: string;
  content: string;
  createdAt: string;
  editedAt: string | null;
  isEdited: boolean;
}

export interface ApiResponse<T = null> {
  success: boolean;
  message: string;
  data: T;
}

export interface ApiError {
  success: false;
  error: string;
  code: number;
}
