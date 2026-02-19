/**
 * index.ts — Application Bootstrap
 * Wires all layers together with manual Dependency Injection.
 * Note: Direct Message feature not yet implemented — coming soon.
 */

import { InMemoryUserRepository } from "./repositories/userrepo";
import { InMemoryChannelMembershipRepository } from "./repositories/channelmembershiprepo";
import { InMemoryMessageRepository } from "./repositories/messagerepo";
import { InMemoryChannelRepository } from "./repositories/channelrepo";
import { PermissionChecker } from "./services/permissionchecker";
import { AuthService } from "./services/AuthService";
import { ChatService } from "./services/ChatService";
import { ChatController } from "./controllers/chatcontroller";
import {
  ChannelType,
  ChannelRole,
  GlobalRole,
  Visibility,
} from "./enums/enums";

// ── Repositories ──────────────────────────────────────────────
const userRepo = new InMemoryUserRepository();
const channelRepo = new InMemoryChannelRepository();
const membershipRepo = new InMemoryChannelMembershipRepository();
const messageRepo = new InMemoryMessageRepository();

// ── Services ──────────────────────────────────────────────────
const permissionChecker = new PermissionChecker();
const authService = new AuthService(userRepo);
const chatService = new ChatService(
  userRepo,
  channelRepo,
  membershipRepo,
  messageRepo,
  permissionChecker,
);

// ── Controllers ───────────────────────────────────────────────
const chatController = new ChatController(chatService, authService);

async function demo() {
  console.log("=".repeat(60));
  console.log(" CHAT APP DEMO — Channel Features");
  console.log("=".repeat(60));

  // ── 1. Register users ──────────────────────────────────────
  console.log("\n[1] Registering users...");
  const alice = authService.register(
    "u1",
    "alice",
    "alice@example.com",
    "pass123",
  );
  const bob = authService.register("u2", "bob", "bob@example.com", "pass456");
  const carol = authService.register(
    "u3",
    "carol",
    "carol@example.com",
    "pass789",
  );
  alice.setGlobalRole(GlobalRole.ADMIN);
  userRepo.update(alice);
  console.log("alice (ADMIN), bob (MEMBER), carol (MEMBER)");

  const aliceToken = authService.login("alice@example.com", "pass123");
  const bobToken = authService.login("bob@example.com", "pass456");
  const carolToken = authService.login("carol@example.com", "pass789");

  const makeReq = (token: string, params = {}, body = {}, query = {}) => ({
    params: params as Record<string, string>,
    query: query as Record<string, string>,
    body: body as Record<string, unknown>,
    headers: { authorization: "Bearer " + token },
  });

  // ── 2. Create channels ─────────────────────────────────────
  console.log("\n[2] Creating channels...");
  const genRes = await chatController.createChannel(
    makeReq(
      bobToken,
      {},
      {
        name: "general",
        type: ChannelType.TEXT,
        visibility: Visibility.PUBLIC,
      },
    ),
  );
  const general = (genRes.body as { data: { channelId: string } }).data;
  console.log("Bob created #general (PUBLIC): " + general.channelId);

  const secretRes = await chatController.createChannel(
    makeReq(
      aliceToken,
      {},
      {
        name: "admin-only",
        type: ChannelType.TEXT,
        visibility: Visibility.SECRET,
      },
    ),
  );
  const secretChannel = (secretRes.body as { data: { channelId: string } })
    .data;
  console.log("Alice created #admin-only (SECRET): " + secretChannel.channelId);

  const annRes = await chatController.createChannel(
    makeReq(
      bobToken,
      {},
      {
        name: "announcements",
        type: ChannelType.ANNOUNCEMENT,
        visibility: Visibility.PUBLIC,
      },
    ),
  );
  const announcement = (annRes.body as { data: { channelId: string } }).data;
  console.log(
    "Bob created #announcements (ANNOUNCEMENT): " + announcement.channelId,
  );

  // ── 3. Channel visibility ──────────────────────────────────
  console.log("\n[3] Channel visibility...");
  const carolVisible = await chatController.getVisibleChannels(
    makeReq(carolToken),
  );
  const carolChannels = (carolVisible.body as { data: Array<{ name: string }> })
    .data;
  console.log(
    "Carol sees " +
      carolChannels.length +
      " channel(s): " +
      carolChannels.map((c) => c.name).join(", "),
  );

  // ── 4. Membership ──────────────────────────────────────────
  console.log("\n[4] Membership...");
  const joinRes = await chatController.joinChannel(
    makeReq(carolToken, { channelId: general.channelId }),
  );
  console.log("Carol joined #general: HTTP " + joinRes.status);

  const inviteRes = await chatController.addMember(
    makeReq(bobToken, { channelId: general.channelId }, { userId: "u1" }),
  );
  console.log("Bob invited Alice to #general: HTTP " + inviteRes.status);

  // ── 5. Role management ─────────────────────────────────────
  console.log("\n[5] Role management...");
  const roleRes = await chatController.changeMemberRole(
    makeReq(
      bobToken,
      {
        channelId: general.channelId,
        targetUserId: "u3",
      },
      { newRole: ChannelRole.ADMIN },
    ),
  );
  console.log("Bob promoted Carol to ADMIN: HTTP " + roleRes.status);

  // ── 6. Messages ────────────────────────────────────────────
  console.log("\n[6] Messages...");
  const msg1Res = await chatController.sendMessage(
    makeReq(
      bobToken,
      { channelId: general.channelId },
      { content: "Hello everyone!" },
    ),
  );
  const msg1 = (msg1Res.body as { data: { messageId: string } }).data;
  console.log("Bob sent a message: " + msg1.messageId);

  const msg2Res = await chatController.sendMessage(
    makeReq(
      carolToken,
      { channelId: general.channelId },
      { content: "Hey Bob!" },
    ),
  );
  const msg2 = (msg2Res.body as { data: { messageId: string } }).data;
  console.log("Carol sent a message: " + msg2.messageId);

  // ── 7. Edit message ────────────────────────────────────────
  console.log("\n[7] Edit message...");
  const editRes = await chatController.editMessage(
    makeReq(
      bobToken,
      { messageId: msg1.messageId },
      { content: "Hello everyone! (edited)" },
    ),
  );
  console.log("Bob edited his message: HTTP " + editRes.status);

  const editFail = await chatController.editMessage(
    makeReq(carolToken, { messageId: msg1.messageId }, { content: "Hacked!" }),
  );
  console.log(
    "Carol fails to edit Bob's message: HTTP " +
      editFail.status +
      " — " +
      (editFail.body as { error: string }).error,
  );

  // ── 8. Delete message ──────────────────────────────────────
  console.log("\n[8] Delete message...");
  const delRes = await chatController.deleteMessage(
    makeReq(carolToken, { messageId: msg1.messageId }),
  );
  console.log(
    "Carol (channel admin) deleted Bob's message: HTTP " + delRes.status,
  );

  const delFail = await chatController.deleteMessage(
    makeReq(carolToken, { messageId: "fake-id" }),
  );
  console.log(
    "Delete non-existent message: HTTP " +
      delFail.status +
      " — " +
      (delFail.body as { error: string }).error,
  );

  // ── 9. Announcement channel restrictions ──────────────────
  console.log("\n[9] Announcement channel restrictions...");
  const annFail = await chatController.sendMessage(
    makeReq(
      carolToken,
      { channelId: announcement.channelId },
      { content: "Test post" },
    ),
  );
  console.log(
    "Carol (not a member) fails to post in #announcements: HTTP " +
      annFail.status,
  );

  const annSuccess = await chatController.sendMessage(
    makeReq(
      bobToken,
      { channelId: announcement.channelId },
      { content: "Official announcement!" },
    ),
  );
  console.log("Bob (owner) posts in #announcements: HTTP " + annSuccess.status);

  // ── 10. Secret channel access ──────────────────────────────
  console.log("\n[10] Secret channel access...");
  const secretFail = await chatController.joinChannel(
    makeReq(bobToken, { channelId: secretChannel.channelId }),
  );
  console.log(
    "Bob fails to join #admin-only: HTTP " +
      secretFail.status +
      " — " +
      (secretFail.body as { error: string }).error,
  );

  const secretInvite = await chatController.addMember(
    makeReq(
      aliceToken,
      { channelId: secretChannel.channelId },
      { userId: "u2" },
    ),
  );
  console.log("Alice invites Bob to #admin-only: HTTP " + secretInvite.status);

  // ── 11. Ownership transfer ─────────────────────────────────
  console.log("\n[11] Ownership transfer...");
  const transferRes = await chatController.transferOwnership(
    makeReq(bobToken, { channelId: general.channelId }, { newOwnerId: "u1" }),
  );
  console.log(
    "Bob transferred #general ownership to Alice: HTTP " + transferRes.status,
  );

  // ── 12. Leave channel ──────────────────────────────────────
  console.log("\n[12] Leave channel...");
  const leaveRes = await chatController.leaveChannel(
    makeReq(carolToken, { channelId: general.channelId }),
  );
  console.log("Carol left #general: HTTP " + leaveRes.status);

  // ── 13. Fetch messages ─────────────────────────────────────
  console.log("\n[13] Fetch messages...");
  const msgsRes = await chatController.getMessages(
    makeReq(bobToken, { channelId: general.channelId }, {}, { limit: "10" }),
  );
  const messages = (msgsRes.body as { data: Array<{ content: string }> }).data;
  console.log("Bob fetched " + messages.length + " message(s) from #general:");
  messages.forEach((m, i) =>
    console.log("   [" + (i + 1) + '] "' + m.content + '"'),
  );

  console.log("\n" + "=".repeat(60));
  console.log(" DEMO COMPLETE");
  console.log("=".repeat(60));
}

demo().catch(console.error);

export { chatService, authService, chatController };
