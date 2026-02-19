import { IUserRepository } from "../interfaces/repointerfaces";
import { User } from "../entities/User";

export class InMemoryUserRepository implements IUserRepository {
  private readonly users = new Map<string, User>();

  save(user: User): User {
    this.users.set(user.getUserId(), user);
    return user;
  }

  findById(userId: string): User | null {
    return this.users.get(userId) || null;
  }

  findByEmail(email: string): User | null {
    for (const user of this.users.values()) {
      if (user.getEmail() === email) return user;
    }
    return null;
  }

  findByUsername(username: string): User | null {
    for (const user of this.users.values()) {
      if (user.getUsername() === username) return user;
    }
    return null;
  }

  update(user: User): void {
    this.users.set(user.getUserId(), user);
  }

  delete(userId: string): void {
    this.users.delete(userId);
  }
}
