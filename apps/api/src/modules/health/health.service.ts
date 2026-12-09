import { Injectable } from '@nestjs/common';

@Injectable()
export class HealthService {
  getHealth() {
    return {
      application: 'registro-documental',
      status: 'ok',
      timestamp: new Date().toISOString(),
    };
  }
}
