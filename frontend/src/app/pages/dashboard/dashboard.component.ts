import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, TrendingUp, Users, Briefcase, Star, Clock, CheckCircle, XCircle, Upload, AlertCircle, Sparkles } from 'lucide-angular';
import { ResumeService } from '../../services/resume.service';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit {
  readonly TrendingUp = TrendingUp;
  readonly Users = Users;
  readonly Briefcase = Briefcase;
  readonly Star = Star;
  readonly Clock = Clock;
  readonly CheckCircle = CheckCircle;
  readonly XCircle = XCircle;
  readonly Upload = Upload;
  readonly AlertCircle = AlertCircle;
  readonly Sparkles = Sparkles;

  userName = 'User';
  hasResume = false;
  isUploading = false;
  uploadSuccess = false;
  uploadError = '';
  skills: string[] = [];

  stats = [
    { label: 'AI Matches', value: '0', icon: Star, color: '#6366f1' },
    { label: 'Applications', value: '0', icon: Briefcase, color: '#8b5cf6' },
    { label: 'Interviews', value: '0', icon: Users, color: '#10b981' },
    { label: 'Success Rate', value: '0%', icon: TrendingUp, color: '#f59e0b' },
  ];

  recentApps: any[] = [];

  constructor(
    private resumeService: ResumeService,
    private api: ApiService
  ) {}

  ngOnInit() {
    this.loadDashboardData();
  }

  loadDashboardData() {
    // Fetch Profile
    this.api.get<any>('profile').subscribe({
      next: (res) => {
        if (res?.data) {
          const profile = res.data;
          this.userName = profile.user ? `${profile.user.firstName}` : 'User';
          this.hasResume = !!profile.resume;
          this.skills = profile.skills || [];
          this.calculateStats();
        }
      },
      error: (err) => console.error('Error fetching profile:', err)
    });

    // Fetch Applications
    this.api.get<any>('applications').subscribe({
      next: (res) => {
        if (res?.success && Array.isArray(res.data)) {
          const apps = res.data;
          
          this.recentApps = apps.slice(0, 4).map((app: any) => {
            let emoji = '🏢';
            const titleLower = app.job.title.toLowerCase();
            if (titleLower.includes('engineer') || titleLower.includes('developer') || titleLower.includes('tech')) {
              emoji = '🚀';
            } else if (titleLower.includes('designer') || titleLower.includes('product') || titleLower.includes('ux')) {
              emoji = '🎨';
            } else if (titleLower.includes('data') || titleLower.includes('analyst') || titleLower.includes('science')) {
              emoji = '📊';
            }

            const diffMs = Date.now() - new Date(app.updatedAt).getTime();
            const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
            const diffDays = Math.floor(diffHours / 24);
            let dateStr = 'Just now';
            if (diffDays > 0) {
              dateStr = `${diffDays}d ago`;
            } else if (diffHours > 0) {
              dateStr = `${diffHours}h ago`;
            }

            return {
              title: app.job.title,
              company: app.job.company,
              status: app.status,
              date: dateStr,
              icon: emoji
            };
          });

          this.calculateStats(apps);
        }
      },
      error: (err) => console.error('Error fetching applications:', err)
    });
  }

  private calculateStats(apps: any[] = []) {
    const totalApps = apps.length;
    const interviews = apps.filter((a: any) => a.status === 'Interview').length;
    const offers = apps.filter((a: any) => a.status === 'Offer' || a.status === 'Accepted').length;
    const successRate = totalApps > 0 ? Math.round(((interviews + offers) / totalApps) * 100) : 0;

    // Simulate AI match density relative to total jobs & skills
    const matchCount = this.hasResume ? Math.max(12, 12 + (this.skills.length * 3) + apps.length) : 0;

    this.stats = [
      { label: 'AI Matches', value: matchCount.toString(), icon: Star, color: '#6366f1' },
      { label: 'Applications', value: totalApps.toString(), icon: Briefcase, color: '#8b5cf6' },
      { label: 'Interviews', value: interviews.toString(), icon: Users, color: '#10b981' },
      { label: 'Success Rate', value: `${successRate}%`, icon: TrendingUp, color: '#f59e0b' },
    ];
  }

  onFileSelected(event: any) {
    const file: File = event.target.files[0];
    if (file) {
      this.isUploading = true;
      this.uploadSuccess = false;
      this.uploadError = '';

      this.resumeService.uploadResume(file).subscribe({
        next: () => {
          this.isUploading = false;
          this.uploadSuccess = true;
          this.loadDashboardData();
          setTimeout(() => this.uploadSuccess = false, 6000);
        },
        error: (err) => {
          this.isUploading = false;
          this.uploadError = err.error?.error || 'Resume processing failed. Please ensure it is a valid PDF.';
        }
      });
    }
  }
}
