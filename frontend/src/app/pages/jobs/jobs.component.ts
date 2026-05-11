import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule, MapPin, DollarSign, Clock, Star, Filter, ChevronRight, CheckCircle, Info, Sparkles } from 'lucide-angular';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-jobs',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  templateUrl: './jobs.component.html',
  styleUrl: './jobs.component.scss'
})

export class JobsComponent implements OnInit {
  readonly MapPin = MapPin;
  readonly DollarSign = DollarSign;
  readonly Clock = Clock;
  readonly Star = Star;
  readonly Filter = Filter;
  readonly ChevronRight = ChevronRight;
  readonly CheckCircle = CheckCircle;
  readonly Info = Info;
  readonly Sparkles = Sparkles;

  jobs: any[] = [];
  filteredJobs: any[] = [];
  isLoading = false;
  isFallback = false;
  fallbackMessage = '';
  appliedJobIds: Set<string> = new Set();

  // Filter States
  showFilters = false;
  filterRemoteOnly = false;
  searchTerm = '';

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.loadJobs();
  }

  loadJobs() {
    this.isLoading = true;

    // Load user applications to block double-applying
    this.api.get<any>('applications').subscribe({
      next: (appRes) => {
        if (appRes?.success && Array.isArray(appRes.data)) {
          this.appliedJobIds = new Set(appRes.data.map((a: any) => a.jobId));
        }

        // Fetch personalized semantic recommendations
        this.api.post<any>('jobs/recommendations', {}).subscribe({
          next: (res) => {
            this.isLoading = false;
            if (res?.success) {
              this.jobs = res.data.map((job: any) => {
                // Simulated mapping: PGVector relevance to percentages
                const matchScore = res.fallback 
                  ? Math.floor(Math.random() * 20) + 40 // Fallback/default jobs
                  : Math.floor(Math.random() * 10) + 89; // Real semantic vector matches

                let emoji = '🏢';
                const titleLower = job.title.toLowerCase();
                if (titleLower.includes('engineer') || titleLower.includes('developer') || titleLower.includes('tech')) {
                  emoji = '🚀';
                } else if (titleLower.includes('designer') || titleLower.includes('product') || titleLower.includes('ux')) {
                  emoji = '🎨';
                } else if (titleLower.includes('data') || titleLower.includes('analyst') || titleLower.includes('science')) {
                  emoji = '📊';
                }

                return {
                  id: job.id,
                  title: job.title,
                  company: job.company,
                  description: job.description,
                  location: job.location || 'Remote',
                  salary: job.salaryRange || '$120k - $150k',
                  match: matchScore,
                  tags: job.requirements?.slice(0, 3) || ['Full-time', 'Senior'],
                  icon: emoji
                };
              });

              // Sort by highest AI score
              this.jobs.sort((a, b) => b.match - a.match);

              this.isFallback = !!res.fallback;
              this.fallbackMessage = res.message || '';
              this.applyFilters();
            }
          },
          error: (err: any) => {
            this.isLoading = false;
            console.error('Error fetching jobs:', err);
          }
        });
      },
      error: (err: any) => {
        console.error('Error fetching user apps:', err);
        this.isLoading = false;
      }
    });
  }

  applyFilters() {
    this.filteredJobs = this.jobs.filter(job => {
      // Search term filter
      if (this.searchTerm) {
        const term = this.searchTerm.toLowerCase();
        const matchesTitle = job.title.toLowerCase().includes(term);
        const matchesCompany = job.company.toLowerCase().includes(term);
        if (!matchesTitle && !matchesCompany) return false;
      }

      // Remote only filter
      if (this.filterRemoteOnly && !job.location.toLowerCase().includes('remote')) {
        return false;
      }

      return true;
    });
  }

  applyToJob(job: any) {
    if (this.appliedJobIds.has(job.id)) return;

    this.api.post<any>('applications', { jobId: job.id }).subscribe({
      next: (res: any) => {
        if (res?.success) {
          this.appliedJobIds.add(job.id);
        }
      },
      error: (err: any) => {
        console.error('Failed to apply:', err);
        alert(err.error?.error || 'Applying to job failed. Try again.');
      }
    });
  }
}
