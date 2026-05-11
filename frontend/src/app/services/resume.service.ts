import { Injectable } from '@angular/core';
import { ApiService } from './api.service';

@Injectable({
  providedIn: 'root'
})
export class ResumeService {
  constructor(private api: ApiService) {}

  uploadResume(file: File) {
    return this.api.upload<any>('auth/resume', file);
  }
}
