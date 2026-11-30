import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { TranslateModule } from '@ngx-translate/core';

export interface ConfirmationDialogData {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  color?: 'primary' | 'accent' | 'warn';
  icon?: string;
}

@Component({
  selector: 'app-confirmation-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    TranslateModule
  ],
  template: `
    <div class="dialog-container">
      <div class="dialog-header">
        <mat-icon *ngIf="data.icon" class="header-icon" [style.color]="getIconColor()">
          {{ data.icon }}
        </mat-icon>
        <h2>{{ data.title | translate }}</h2>
        <button mat-icon-button (click)="close()" class="close-button">
          <mat-icon>close</mat-icon>
        </button>
      </div>
      
      <div class="dialog-content">
        <p>{{ data.message | translate }}</p>
      </div>
      
      <div class="dialog-actions">
        <button
          mat-button
          (click)="close(false)"
          class="cancel-button"
        >
          {{ getCancelText() | translate }}
        </button>
        <button
          mat-raised-button
          [color]="data.color || 'primary'"
          (click)="close(true)"
          class="confirm-button"
          cdkFocusInitial
        >
          {{ getConfirmText() | translate }}
        </button>
      </div>
    </div>
  `,
  styles: [`
    .dialog-container {
      min-width: 350px;
      max-width: 500px;
    }
    
    .dialog-header {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 20px 24px;
      border-bottom: 1px solid #e0e0e0;
      background: #f8f9fa;
    }
    
    .header-icon {
      font-size: 24px;
    }
    
    .dialog-header h2 {
      font-size: 18px;
      font-weight: 600;
      color: #2c3e50;
      margin: 0;
      flex: 1;
    }
    
    .close-button {
      margin-left: auto;
      color: #7f8c8d;
    }
    
    .dialog-content {
      padding: 24px;
      color: #2c3e50;
    }
    
    .dialog-content p {
      margin: 0;
      line-height: 1.5;
    }
    
    .dialog-actions {
      display: flex;
      justify-content: flex-end;
      gap: 12px;
      padding: 16px 24px;
      border-top: 1px solid #e0e0e0;
      background: #f8f9fa;
    }
    
    .cancel-button {
      color: #7f8c8d;
    }
    
    button[mat-button], button[mat-raised-button] {
      border-radius: 8px;
      min-width: 80px;
    }
    
    .close-button {
      width: 32px;
      height: 32px;
      line-height: 32px;
    }
  `]
})
export class ConfirmationDialogComponent {
  private readonly dialogRef = inject(MatDialogRef<ConfirmationDialogComponent>);
  readonly data = inject<ConfirmationDialogData>(MAT_DIALOG_DATA);
  
  close(result: boolean = false): void {
    this.dialogRef.close(result);
  }
  
  getCancelText(): string {
    return this.data.cancelText || 'admin.cancel';
  }
  
  getConfirmText(): string {
    return this.data.confirmText || 'admin.confirm';
  }
  
  getIconColor(): string {
    switch (this.data.color) {
      case 'warn': return '#e74c3c';
      case 'accent': return '#f39c12';
      default: return '#3498db';
    }
  }
}
