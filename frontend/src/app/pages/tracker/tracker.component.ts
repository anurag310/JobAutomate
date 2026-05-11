import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { 
  CdkDragDrop, 
  moveItemInArray, 
  transferArrayItem, 
  CdkDrag, 
  CdkDropList, 
  CdkDropListGroup 
} from '@angular/cdk/drag-drop';
import { LucideAngularModule, MoreVertical, Calendar, Building, Info, Sparkles } from 'lucide-angular';
import { ApiService } from '../../services/api.service';

interface BoardCard {
  id: string; // Application UUID
  title: string;
  company: string;
  date: string;
  jobId: string;
}

@Component({
  selector: 'app-tracker',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, CdkDropListGroup, CdkDropList, CdkDrag],
  templateUrl: './tracker.component.html',
  styleUrl: './tracker.component.scss'
})
export class TrackerComponent implements OnInit {
  readonly MoreVertical = MoreVertical;
  readonly Calendar = Calendar;
  readonly Building = Building;
  readonly Info = Info;
  readonly Sparkles = Sparkles;

  isLoading = false;

  applied: BoardCard[] = [];
  interview: BoardCard[] = [];
  rejected: BoardCard[] = [];
  offer: BoardCard[] = [];

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.loadApplications();
  }

  loadApplications() {
    this.isLoading = true;
    this.api.get<any>('applications').subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res?.success && Array.isArray(res.data)) {
          this.applied = [];
          this.interview = [];
          this.rejected = [];
          this.offer = [];

          res.data.forEach((app: any) => {
            const dateObj = new Date(app.updatedAt);
            const dateStr = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

            const card: BoardCard = {
              id: app.id,
              title: app.job.title,
              company: app.job.company,
              date: dateStr,
              jobId: app.jobId
            };

            switch (app.status) {
              case 'Interview':
                this.interview.push(card);
                break;
              case 'Rejected':
                this.rejected.push(card);
                break;
              case 'Offer':
              case 'Accepted':
                this.offer.push(card);
                break;
              default:
                this.applied.push(card);
                break;
            }
          });
        }
      },
      error: (err) => {
        this.isLoading = false;
        console.error('Failed to load applications:', err);
      }
    });
  }

  drop(event: CdkDragDrop<BoardCard[]>) {
    if (event.previousContainer === event.container) {
      moveItemInArray(event.container.data, event.previousIndex, event.currentIndex);
    } else {
      const card = event.previousContainer.data[event.previousIndex];
      
      let newStatus = 'Applied';
      const containerStatus = event.container.element.nativeElement.getAttribute('data-status');
      if (containerStatus) {
        newStatus = containerStatus;
      }

      // Optimistically transfer array item in UI
      transferArrayItem(
        event.previousContainer.data,
        event.container.data,
        event.previousIndex,
        event.currentIndex,
      );

      // Persist the changes via API
      this.api.patch<any>(`applications/${card.id}`, { status: newStatus }).subscribe({
        next: (res: any) => {
          // Success. The backend automatically blends embeddings if status became 'Interview'.
        },
        error: (err: any) => {
          console.error('Failed to persist drag drop status:', err);
          // Revert and sync if failed
          this.loadApplications();
        }
      });
    }
  }
}
