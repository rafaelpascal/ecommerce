import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): string {
    return 'Hello my friend, welcome to my first Nest Js App!';
  }
}
