import { Channel } from "../entities/Channel";
import { ChannelMembership } from "../entities/ChannelMembership";
import { Message } from "../entities/Message";
import { User } from "../entities/User";
import {
  AuthenticationException,
  AuthorizationException,
  ChannelNotFoundException,
  ConflictException,
  MessageNotFoundException,
  UserNotFoundException,
  ValidationException,
} from "../exceptions/exceptions";
import { ChatService } from "../services/ChatService";
import { AuthService } from "../services/AuthService";
import {
  ApiError,
  ApiResponse,
  ChangeMemberRoleRequest,
  ChannelDTO,
  ChannelMembershipDTO,
  CreateChannelRequest,
  EditMessageRequest,
  InviteMemberRequest,
  LoginRequest,
  MessageDTO,
  RegisterRequest,
  SendMessageRequest,
  TransferOwnershipRequest,
  UpdateChannelRequest,
  UserDTO,
} from "../interfaces/dtointerfaces";
import { v4 as uuidv4 } from "uuid";

// ── Simulated HTTP context ────────────────────────────────────

export interface HttpRequest {
  params: Record<string, string>;
  query: Record<string, string>;
  body: Record<string, unknown>;
  headers: Record<string, string>;
}

export interface HttpResponse {
  status: number;
  body: unknown;
}

type Handler = (req: HttpRequest) => Promise<HttpResponse>;

/**
 * ChatController
 *
 * Single Responsibility: HTTP routing + mapping between HTTP and service layer.
 * Authentication happens here (token validation via AuthService).
 * Authorization is delegated entirely to ChatService + PermissionChecker.
 *
 * All endpoints follow the pattern:
 *   1. Authenticate token → get userId
 *   2. Call service method
 *   3. Map result to DTO
 *   4. Handle errors → appropriate HTTP status codes
 */
export class ChatController {
  constructor(
    private readonly chatService: ChatService,
    private readonly authService: AuthService,
  ) {}

  // ============================================================
  // AUTH ROUTES
  // POST /api/auth/register
  // POST /api/auth/login
  // POST /api/auth/logout
  // ============================================================

  register: Handler = async (req) => {
    try {
      const { username, email, password } =
        req.body as unknown as RegisterRequest;
      const user = this.authService.register(
        uuidv4(),
        username,
        email,
        password,
      );
      return ok("User registered", this.toUserDTO(user));
    } catch (e) {
      return this.handleError(e);
    }
  };

  login: Handler = async (req) => {
    try {
      const { email, password } = req.body as unknown as LoginRequest;
      const token = this.authService.login(email, password);
      return ok("Login successful", { token });
    } catch (e) {
      return this.handleError(e);
    }
  };

  logout: Handler = async (req) => {
    try {
      const token = this.extractToken(req);
      this.authService.logout(token);
      return ok("Logged out", null);
    } catch (e) {
      return this.handleError(e);
    }
  };

  // ============================================================
  // CHANNEL ROUTES
  // POST   /api/channels
  // DELETE /api/channels/:channelId
  // PATCH  /api/channels/:channelId
  // GET    /api/channels
  // GET    /api/channels/mine
  // ============================================================

  /**
   * POST /api/channels
   * Create a new channel
   */
  createChannel: Handler = async (req) => {
    try {
      const userId = this.authenticate(req);
      const { name, type, visibility } =
        req.body as unknown as CreateChannelRequest;
      const channel = this.chatService.createChannel(
        userId,
        name,
        type,
        visibility,
      );
      return created("Channel created", this.toChannelDTO(channel));
    } catch (e) {
      return this.handleError(e);
    }
  };

  /**
   * DELETE /api/channels/:channelId
   * Delete a channel (owner or global admin)
   */
  deleteChannel: Handler = async (req) => {
    try {
      const userId = this.authenticate(req);
      const { channelId } = req.params;
      this.chatService.deleteChannel(channelId, userId);
      return ok("Channel deleted", null);
    } catch (e) {
      return this.handleError(e);
    }
  };

  /**
   * PATCH /api/channels/:channelId
   * Update channel settings (owner only)
   */
  updateChannel: Handler = async (req) => {
    try {
      const userId = this.authenticate(req);
      const { channelId } = req.params;
      const { name, description, visibility } =
        req.body as unknown as UpdateChannelRequest;
      const channel = this.chatService.updateChannelSettings(
        channelId,
        userId,
        name,
        description,
        visibility,
      );
      return ok("Channel updated", this.toChannelDTO(channel));
    } catch (e) {
      return this.handleError(e);
    }
  };

  /**
   * POST /api/channels/:channelId/transfer
   * Transfer ownership
   */
  transferOwnership: Handler = async (req) => {
    try {
      const userId = this.authenticate(req);
      const { channelId } = req.params;
      const { newOwnerId } = req.body as unknown as TransferOwnershipRequest;
      const channel = this.chatService.transferOwnership(
        channelId,
        userId,
        newOwnerId,
      );
      return ok("Ownership transferred", this.toChannelDTO(channel));
    } catch (e) {
      return this.handleError(e);
    }
  };

  /**
   * GET /api/channels
   * Get all channels visible to the requesting user
   */
  getVisibleChannels: Handler = async (req) => {
    try {
      const userId = this.authenticate(req);
      const channels = this.chatService.getVisibleChannels(userId);
      return ok("Channels fetched", channels.map(this.toChannelDTO));
    } catch (e) {
      return this.handleError(e);
    }
  };

  /**
   * GET /api/channels/mine
   * Get channels the user is a member of
   */
  getUserChannels: Handler = async (req) => {
    try {
      const userId = this.authenticate(req);
      const channels = this.chatService.getUserChannels(userId);
      return ok("User channels fetched", channels.map(this.toChannelDTO));
    } catch (e) {
      return this.handleError(e);
    }
  };

  // ============================================================
  // MEMBERSHIP ROUTES
  // POST   /api/channels/:channelId/join
  // POST   /api/channels/:channelId/leave
  // POST   /api/channels/:channelId/members
  // DELETE /api/channels/:channelId/members/:targetUserId
  // PATCH  /api/channels/:channelId/members/:targetUserId/role
  // GET    /api/channels/:channelId/members
  // ============================================================

  joinChannel: Handler = async (req) => {
    try {
      const userId = this.authenticate(req);
      const { channelId } = req.params;
      const membership = this.chatService.joinChannel(channelId, userId);
      return created("Joined channel", this.toMembershipDTO(membership));
    } catch (e) {
      return this.handleError(e);
    }
  };

  leaveChannel: Handler = async (req) => {
    try {
      const userId = this.authenticate(req);
      const { channelId } = req.params;
      this.chatService.leaveChannel(channelId, userId);
      return ok("Left channel", null);
    } catch (e) {
      return this.handleError(e);
    }
  };

  addMember: Handler = async (req) => {
    try {
      const inviterId = this.authenticate(req);
      const { channelId } = req.params;
      const { userId: newUserId } = req.body as unknown as InviteMemberRequest;
      const membership = this.chatService.addMember(
        channelId,
        newUserId,
        inviterId,
      );
      return created("Member added", this.toMembershipDTO(membership));
    } catch (e) {
      return this.handleError(e);
    }
  };

  removeMember: Handler = async (req) => {
    try {
      const removerId = this.authenticate(req);
      const { channelId, targetUserId } = req.params;
      this.chatService.removeMember(channelId, targetUserId, removerId);
      return ok("Member removed", null);
    } catch (e) {
      return this.handleError(e);
    }
  };

  changeMemberRole: Handler = async (req) => {
    try {
      const requesterId = this.authenticate(req);
      const { channelId, targetUserId } = req.params;
      const { newRole } = req.body as unknown as ChangeMemberRoleRequest;
      const membership = this.chatService.changeMemberRole(
        channelId,
        targetUserId,
        newRole,
        requesterId,
      );
      return ok("Role updated", this.toMembershipDTO(membership));
    } catch (e) {
      return this.handleError(e);
    }
  };

  getChannelMembers: Handler = async (req) => {
    try {
      const userId = this.authenticate(req);
      const { channelId } = req.params;
      const members = this.chatService.getChannelMembers(channelId, userId);
      return ok("Members fetched", members.map(this.toMembershipDTO));
    } catch (e) {
      return this.handleError(e);
    }
  };

  // ============================================================
  // MESSAGE ROUTES
  // POST   /api/channels/:channelId/messages
  // GET    /api/channels/:channelId/messages
  // PATCH  /api/messages/:messageId
  // DELETE /api/messages/:messageId
  // ============================================================

  sendMessage: Handler = async (req) => {
    try {
      const userId = this.authenticate(req);
      const { channelId } = req.params;
      const { content } = req.body as unknown as SendMessageRequest;
      const message = this.chatService.sendMessage(channelId, userId, content);
      return created("Message sent", this.toMessageDTO(message));
    } catch (e) {
      return this.handleError(e);
    }
  };

  getMessages: Handler = async (req) => {
    try {
      const userId = this.authenticate(req);
      const { channelId } = req.params;
      const limit = parseInt(req.query["limit"] ?? "50", 10);
      const messages = this.chatService.getRecentMessages(
        channelId,
        userId,
        limit,
      );
      return ok("Messages fetched", messages.map(this.toMessageDTO));
    } catch (e) {
      return this.handleError(e);
    }
  };

  editMessage: Handler = async (req) => {
    try {
      const userId = this.authenticate(req);
      const { messageId } = req.params;
      const { content } = req.body as unknown as EditMessageRequest;
      const message = this.chatService.editMessage(messageId, userId, content);
      return ok("Message edited", this.toMessageDTO(message));
    } catch (e) {
      return this.handleError(e);
    }
  };

  deleteMessage: Handler = async (req) => {
    try {
      const userId = this.authenticate(req);
      const { messageId } = req.params;
      this.chatService.deleteMessage(messageId, userId);
      return ok("Message deleted", null);
    } catch (e) {
      return this.handleError(e);
    }
  };

  // ============================================================
  // PRIVATE HELPERS
  // ============================================================

  private authenticate(req: HttpRequest): string {
    const token = this.extractToken(req);
    return this.authService.authenticateToken(token);
  }

  private extractToken(req: HttpRequest): string {
    const auth = req.headers["authorization"] ?? "";
    if (!auth.startsWith("Bearer ")) {
      throw new AuthenticationException(
        "Missing or malformed Authorization header",
      );
    }
    return auth.slice(7);
  }

  // ── DTO Mappers ───────────────────────────────────────────

  private toUserDTO(user: User): UserDTO {
    return {
      userId: user.getUserId(),
      username: user.getUsername(),
      email: user.getEmail(),
      globalRole: user.getGlobalRole(),
      createdAt: user.getCreatedAt().toISOString(),
      lastActiveAt: user.getLastActiveAt().toISOString(),
    };
  }

  private toChannelDTO = (channel: Channel): ChannelDTO => ({
    channelId: channel.getChannelId(),
    ownerId: channel.getOwnerId(),
    name: channel.getName(),
    description: channel.getDescription(),
    type: channel.getType(),
    visibility: channel.getVisibility(),
    createdAt: channel.getCreatedAt().toISOString(),
  });

  private toMembershipDTO = (m: ChannelMembership): ChannelMembershipDTO => ({
    membershipId: m.getMembershipId(),
    channelId: m.getChannelId(),
    userId: m.getUserId(),
    role: m.getRole(),
    joinedAt: m.getJoinedAt().toISOString(),
  });

  private toMessageDTO = (msg: Message): MessageDTO => ({
    messageId: msg.getMessageId(),
    channelId: msg.getChannelId(),
    authorId: msg.getAuthorId(),
    content: msg.getContent(),
    createdAt: msg.getCreatedAt().toISOString(),
    editedAt: msg.getEditedAt()?.toISOString() ?? null,
    isEdited: msg.getIsEdited(),
  });

  // ── Error → HTTP Status Mapper ────────────────────────────

  private handleError(e: unknown): HttpResponse {
    if (e instanceof AuthenticationException) return error(401, e.message);
    if (e instanceof AuthorizationException) return error(403, e.message);
    if (
      e instanceof UserNotFoundException ||
      e instanceof ChannelNotFoundException ||
      e instanceof MessageNotFoundException
    )
      return error(404, e.message);
    if (e instanceof ConflictException) return error(409, e.message);
    if (e instanceof ValidationException) return error(400, e.message);
    console.error("Unexpected error:", e);
    return error(500, "Internal server error");
  }
}

// ── HTTP helpers ──────────────────────────────────────────────

function ok<T>(message: string, data: T): HttpResponse {
  const body: ApiResponse<T> = { success: true, message, data };
  return { status: 200, body };
}

function created<T>(message: string, data: T): HttpResponse {
  const body: ApiResponse<T> = { success: true, message, data };
  return { status: 201, body };
}

function error(code: number, message: string): HttpResponse {
  const body: ApiError = { success: false, error: message, code };
  return { status: code, body };
}
