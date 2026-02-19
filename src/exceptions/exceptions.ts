export class UserNotFoundException extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UserNotFoundException";
  }
}

export class ChannelNotFoundException extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ChannelNotFoundException";
  }
}

export class MessageNotFoundException extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MessageNotFoundException";
  }
}

export class AuthorizationException extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthorizationException";
  }
}

export class AuthenticationException extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthenticationException";
  }
}

export class ValidationException extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationException";
  }
}

export class ConflictException extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConflictException";
  }
}
