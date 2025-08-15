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
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private jwtService: JwtService,
    private readonly auditProducer: AuditProducer,
  ) {}

  async findByEmail(email: string): Promise<User | null> {
    return this.userModel.findOne({ email }).exec();
  }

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

  async login(email: string, password: string, ip: string) {
    const user = await this.validateUser(email, password);
    const payload = { sub: (user as UserDocument)._id, email: user.email };
    const token = this.jwtService.sign(payload, { expiresIn: '5m' });
    await this.auditProducer.emitLog(
      'user_login',
      user.email,
      { email: user.email },
      ip,
    );
    return {
      access_token: token,
      expires_in: 300,
    };
  }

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
