// src/users/users.service.ts

import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { JwtService } from '@nestjs/jwt';
import { Model } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema';
import * as bcrypt from 'bcrypt';
import { AuditProducer } from 'src/audit/config/kafka.producer';

@Injectable()
export class UsersService {
  /**
   * Creates an instance of UsersService.
   *
   * @param {Model<UserDocument>} userModel - The user model.
   * @param {JwtService} jwtService - The JWT service.
   * @param {AuditProducer} auditProducer - The audit producer.
   */
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private jwtService: JwtService,
    private readonly auditProducer: AuditProducer,
  ) {}

  /**
   * Finds a user by their email.
   *
   * @param {string} email - The email of the user.
   * @return {Promise<User | null>} A promise that resolves to the user with the given email, or `null` if no user is found.
   */
  async findByEmail(email: string): Promise<User | null> {
    return this.userModel.findOne({ email }).exec();
  }

  /**
   * Validates a user's credentials.
   *
   * @param {string} email - The user's email.
   * @param {string} password - The user's password.
   * @throws {UnauthorizedException} If the user's credentials are invalid.
   * @return {Promise<User>} The validated user.
   */
  async validateUser(email: string, password: string): Promise<User> {
    const user = await this.findByEmail(email);
    if (!user) throw new UnauthorizedException('Invalid credentials');
    const passwordMatches = await bcrypt.compare(password, user.password);
    if (!passwordMatches)
      throw new UnauthorizedException(
        'Invalid credentials, Password doesnt match.',
      );

    return user;
  }

  /**
   * Logs in a user with the provided email and password.
   *
   * @param {string} email - The user's email.
   * @param {string} password - The user's password.
   * @param {string} ip - The user's IP address.
   * @return {Promise<{access_token: string, expires_in: number}>} - The JWT access token and expiration time in seconds.
   */
  async login(email: string, password: string, ip: string) {
    const user = await this.validateUser(email, password);
    const payload = { sub: (user as UserDocument)._id, email: user.email };
    const token = this.jwtService.sign(payload, { expiresIn: '5m' });
    await this.auditProducer.emitLog(
      'user_login',
      (user as any)._id,
      { email: user.email },
      ip,
    );
    return {
      access_token: token,
      expires_in: 300,
    };
  }

  /**
   * Creates a new user with the given email and password.
   *
   * @param {Partial<User>} user - The user object containing the email and password.
   * @throws {ConflictException} If a user with the same email already exists.
   * @return {Promise<User>} The newly created user.
   */
  async create(user: Partial<User>) {
    const existingUser = await this.userModel.findOne({ email: user.email });
    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    const saltOrRounds = 10;
    const hashedPassword = await bcrypt.hash(user.password, saltOrRounds);

    const newUser = new this.userModel({
      ...user,
      password: hashedPassword,
    });

    return newUser.save();
  }
}
