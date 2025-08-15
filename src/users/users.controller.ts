// src/users/users.controller.ts
import { Body, Controller, Post, Req } from '@nestjs/common';
import { LoginDto } from './dto/login.dto';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post('login')
  /**
   * Logs in a user with the provided email and password.
   *
   * @param {LoginDto} loginDto - The login data containing the email and password.
   * @param {any} req - The request object containing the user's IP address.
   * @return {Promise<{access_token: string, expires_in: number}>} The JWT access token and expiration time in seconds.
   */
  async login(@Body() loginDto: LoginDto, @Req() req: any) {
    const ip = req.ip || req.headers['x-forwarded-for'] || 'unknown';
    return this.usersService.login(loginDto.email, loginDto.password, ip);
  }

  @Post('register')
  async register(@Body() userDto: Partial<LoginDto>) {
    if (!userDto.email) {
      throw new Error('Email is required');
    }
    console.log('Registering user:', userDto.email);
    const user = await this.usersService.findByEmail(userDto.email);
    if (user) throw new Error('User already exists');
    return this.usersService.create(userDto);
  }
}
