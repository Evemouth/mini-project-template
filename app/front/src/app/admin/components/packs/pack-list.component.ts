import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AdminService, PackAdminView } from '../../admin.service';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'app-pack-list',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    TranslateModule
  ],
  template: `
    <div class="packs-container">
      <div class="page-header">
        <h1>{{ 'admin.packs' | translate }}</h1>
        <button mat-raised-button color="primary">
          <mat-icon>add</mat-icon>
          <span>{{ 'admin.add_pack' | translate }}</span>
        </button>
      </div>
      
      <div *ngIf="loading()" class="loading-container">
        <mat-spinner diameter="50"></mat-spinner>
        <p>{{ 'admin.loading' | translate }}</p>
      </div>
      
      <div *ngIf="!loading()" class="packs-content">
        <p>Packs list - work in progress</p>
        <div *ngFor="let pack of packs()">
          {{ pack.nom }}
        </div>
      </div>
    </div>
  `,
  styles: [`
    .packs-container { padding: 20px; }
    .page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
    .page-header h1 { font-size: 24px; color: #2c3e50; }
    .loading-container { display: flex; flex-direction: column; align-items: center; padding: 40px; }
  `]
})
export class PackListComponent implements OnInit {
  private readonly adminService = inject(AdminService);
  
  packs = signal<PackAdminView[]>([]);
  loading = signal(true);
  
  ngOnInit(): void {
    this.adminService.getAllPacksAdmin().subscribe({
      next: (packs) => {
        this.packs.set(packs);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }
}
