import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';

interface Job {
  id: number;
  company: string;
  role: string;
  portal: string;
  status: string;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent implements OnInit {
  private http = inject(HttpClient);
  private baseUrl = 'http://127.0.0.1:8000';

  // Auth state
  token: string | null = localStorage.getItem('token');
  currentUser: string | null = localStorage.getItem('username');
  isRegisterMode = false;
  usernameInput = '';
  passwordInput = '';
  showPassword = false;
  authMessage = '';
  authError = '';

  // Jobs state
  jobs: Job[] = [];
  company = '';
  role = '';
  portal = 'Naukri';
  status = 'Applied';

  ngOnInit() {
    if (this.token) {
      this.loadJobs();
    }
  }

  private getHeaders() {
    return {
      headers: new HttpHeaders({
        Authorization: `Bearer ${this.token}`
      })
    };
  }

  toggleMode() {
    this.isRegisterMode = !this.isRegisterMode;
    this.showPassword = false;
    this.authMessage = '';
    this.authError = '';
  }

  submitAuth() {
    this.authMessage = '';
    this.authError = '';
    if (!this.usernameInput.trim() || !this.passwordInput.trim()) return;

    const endpoint = this.isRegisterMode ? '/register' : '/login';
    this.http.post<any>(`${this.baseUrl}${endpoint}`, {
      username: this.usernameInput.trim(),
      password: this.passwordInput
    }).subscribe({
      next: (res) => {
        if (this.isRegisterMode) {
          this.isRegisterMode = false;
          this.authMessage = res.message || 'Account created! Please log in.';
          this.passwordInput = '';
          this.showPassword = false;
        } else {
          this.token = res.access_token;
          this.currentUser = res.username;
          localStorage.setItem('token', res.access_token);
          localStorage.setItem('username', res.username);
          this.usernameInput = '';
          this.passwordInput = '';
          this.showPassword = false;
          this.loadJobs();
        }
      },
      error: (err) => {
        this.authError = err.error?.detail || 'Authentication failed';
      }
    });
  }

  logout() {
    this.token = null;
    this.currentUser = null;
    this.jobs = [];
    localStorage.removeItem('token');
    localStorage.removeItem('username');
  }

  loadJobs() {
    this.http.get<Job[]>(`${this.baseUrl}/jobs`, this.getHeaders()).subscribe({
      next: (data) => (this.jobs = data),
      error: (err) => {
        if (err.status === 401) this.logout();
      }
    });
  }

  countByStatus(status: string): number {
    return this.jobs.filter((j) => j.status === status).length;
  }

  addJob() {
    if (!this.company.trim() || !this.role.trim()) return;
    this.http.post<Job>(`${this.baseUrl}/jobs`, {
      company: this.company,
      role: this.role,
      portal: this.portal,
      status: this.status
    }, this.getHeaders()).subscribe(() => {
      this.company = '';
      this.role = '';
      this.loadJobs();
    });
  }

  updateStatus(job: Job, newStatus: string) {
    this.http.put(`${this.baseUrl}/jobs/${job.id}`, { status: newStatus }, this.getHeaders()).subscribe(() => {
      this.loadJobs();
    });
  }

  deleteJob(id: number) {
    this.http.delete(`${this.baseUrl}/jobs/${id}`, this.getHeaders()).subscribe(() => {
      this.loadJobs();
    });
  }
}
