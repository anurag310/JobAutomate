import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { LucideAngularModule, LayoutDashboard, Briefcase, FileText, Settings, Search, Bell, User, Star, LogOut, Check } from 'lucide-angular';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [CommonModule, RouterModule, LucideAngularModule],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss'
})
export class ShellComponent implements OnInit, OnDestroy {
  readonly Dashboard = LayoutDashboard;
  readonly Jobs = Briefcase;
  readonly Tracker = FileText;
  readonly AI = Star;
  readonly Settings = Settings;
  readonly Search = Search;
  readonly Bell = Bell;
  readonly User = User;
  readonly LogOut = LogOut;
  readonly Check = Check;

  unreadCount = 0;
  notifications: any[] = [];
  showNotificationsDropdown = false;
  private pollIntervalId: any;

  constructor(private api: ApiService, private router: Router) {}

  ngOnInit() {
    this.loadNotifications();
    // Start background alert poll (every 15 seconds)
    this.pollIntervalId = setInterval(() => this.loadNotifications(), 15000);
  }

  ngOnDestroy() {
    if (this.pollIntervalId) {
      clearInterval(this.pollIntervalId);
    }
  }

  loadNotifications() {
    this.api.get<any>('notifications').subscribe({
      next: (res) => {
        if (res?.success && Array.isArray(res.data)) {
          this.notifications = res.data;
          this.unreadCount = this.notifications.filter((n: any) => !n.read).length;
        }
      },
      error: (err) => console.error('Failed to retrieve notifications:', err)
    });
  }

  toggleNotifications() {
    this.showNotificationsDropdown = !this.showNotificationsDropdown;
  }

  markAsRead(notification: any, event: Event) {
    event.stopPropagation();
    if (notification.read) return;

    this.api.patch<any>(`notifications/${notification.id}/read`, {}).subscribe({
      next: (res) => {
        if (res?.success) {
          notification.read = true;
          this.unreadCount = Math.max(0, this.unreadCount - 1);
        }
      },
      error: (err) => console.error('Failed to mark read:', err)
    });
  }

  logout() {
    localStorage.removeItem('token');
    this.router.navigate(['/login']);
  }
}
