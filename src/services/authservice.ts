//AuthService
//This class handles Authentication
//Authorization is handled by the PermissionChecker class

import { IUserRepository } from "../interfaces/repointerfaces";
import { User } from "../entities/User";
import { AuthenticationException } from "../exceptions/exceptions";
import * as crypto from "crypto";

export class AuthService {
  //simple in-memory token store
  private readonly tokenStore: Map<string, string> = new Map<string, string>();

  private readonly userRepo: IUserRepository;

  constructor(userRepo: IUserRepository) {
    this.userRepo = userRepo;
  }

  //register a new user
  register(
    userId: string,
    username: string,
    email: string,
    password: string,
  ): User {
    const existingUser = this.userRepo.findByEmail(email);
    if (existingUser) {
      throw new AuthenticationException("Email already in use");
    }
    const passwordHash = this.hashPassword(password);
    const user = new User(userId, username, email, passwordHash);
    return this.userRepo.save(user);
  }

  //login and return session token
  login(email: string, password: string): string {
    const user = this.userRepo.findByEmail(email);
    if (!user) throw new AuthenticationException("Invalid email");
    const passwordHash = this.hashPassword(password);
    if (user.getPasswordHash() !== passwordHash) {
      throw new AuthenticationException("Invalid password");
    }
    const token = crypto.randomUUID();
    this.tokenStore.set(token, user.getUserId());
    user.setLastActiveAt(new Date());
    this.userRepo.update(user);
    return token;
  }

  authenticateToken(token: string): string {
    const userId = this.tokenStore.get(token);
    if (!userId) {
      throw new AuthenticationException("Invalid token");
    }
    return userId;
  }

  logout(token: string): void {
    this.tokenStore.delete(token);
  }

  private hashPassword(password: string): string {
    return crypto.createHash("sha256").update(password).digest("hex");
  }
}
