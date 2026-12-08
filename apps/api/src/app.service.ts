
import { Injectable } from '@nestjs/common'

@Injectable()
export class AppService {
  getHealth() {
    return {
      application: 'registro-documental',
      status: 'ok',
      timestamp: new Date().toISOString(),
    }
  }
}
