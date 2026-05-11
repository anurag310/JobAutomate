import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule, Sparkles, CheckCircle, Sliders, ToggleLeft, ToggleRight, DollarSign, Upload, AlertCircle } from 'lucide-angular';
import { ApiService } from '../../services/api.service';
import { ResumeService } from '../../services/resume.service';

@Component({
  selector: 'app-resume-ai',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  templateUrl: './resume-ai.component.html',
  styleUrl: './resume-ai.component.scss'
})
export class ResumeAiComponent implements OnInit {
  readonly Sparkles = Sparkles;
  readonly CheckCircle = CheckCircle;
  readonly Sliders = Sliders;
  readonly ToggleLeft = ToggleLeft;
  readonly ToggleRight = ToggleRight;
  readonly DollarSign = DollarSign;
  readonly Upload = Upload;
  readonly AlertCircle = AlertCircle;

  isLoading = false;
  isSaving = false;
  isUploading = false;

  // Profile preferences models
  autoApply = false;
  minSalary = 100000;
  skills: string[] = [];

  // Feedback states
  saveSuccess = false;
  uploadSuccess = false;
  errorMessage = '';

  constructor(
    private api: ApiService,
    private resumeService: ResumeService
  ) {}

  ngOnInit() {
    this.loadProfile();
  }

  loadProfile() {
    this.isLoading = true;
    this.api.get<any>('profile').subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res?.data) {
          const profile = res.data;
          this.autoApply = profile.autoApply || false;
          this.minSalary = profile.minSalary || 100000;
          this.skills = profile.skills || [];
        }
      },
      error: (err) => {
        this.isLoading = false;
        console.error('Failed to load profile:', err);
      }
    });
  }

  onSavePreferences() {
    this.isSaving = true;
    this.saveSuccess = false;
    this.errorMessage = '';

    this.api.patch<any>('profile', {
      autoApply: this.autoApply,
      minSalary: this.minSalary,
      skills: this.skills
    }).subscribe({
      next: () => {
        this.isSaving = false;
        this.saveSuccess = true;
        setTimeout(() => this.saveSuccess = false, 4000);
      },
      error: (err: any) => {
        this.isSaving = false;
        this.errorMessage = err.error?.error || 'Failed to update configurations.';
      }
    });
  }

  onFileSelected(event: any) {
    const file: File = event.target.files[0];
    if (file) {
      this.isUploading = true;
      this.uploadSuccess = false;
      this.errorMessage = '';

      this.resumeService.uploadResume(file).subscribe({
        next: () => {
          this.isUploading = false;
          this.uploadSuccess = true;
          this.loadProfile();
          setTimeout(() => this.uploadSuccess = false, 5000);
        },
        error: (err: any) => {
          this.isUploading = false;
          this.errorMessage = err.error?.error || 'File parsing failed. Please check PDF.';
        }
      });
    }
  }
}
