import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup } from '@angular/forms';
import { AdminService } from '../../admin.service';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'app-admin-settings',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatInputModule,
    MatFormFieldModule,
    MatSelectModule,
    MatCheckboxModule,
    MatProgressSpinnerModule,
    TranslateModule,
    FormsModule,
    ReactiveFormsModule
  ],
  template: `
    <div class="settings-container">
      <!-- Page Header -->
      <div class="page-header">
        <div class="page-title">
          <mat-icon class="title-icon">settings</mat-icon>
          <h1>{{ 'admin.settings' | translate }}</h1>
        </div>
        <div class="header-actions">
          <button mat-raised-button color="primary" (click)="saveSettings()" [disabled]="loading()">
            <mat-icon>save</mat-icon>
            <span>{{ 'admin.save' | translate }}</span>
          </button>
        </div>
      </div>
      
      <!-- Loading -->
      <div *ngIf="loading()" class="loading-container">
        <mat-spinner diameter="50"></mat-spinner>
        <p>{{ 'admin.loading' | translate }}</p>
      </div>
      
      <!-- Settings Form -->
      <div *ngIf="!loading()" class="settings-content">
        
        <!-- General Settings Card -->
        <mat-card class="settings-card">
          <div class="card-header">
            <mat-icon class="card-icon">tune</mat-icon>
            <h3>{{ 'admin.general_settings' | translate }}</h3>
          </div>
          <div class="card-body">
            <form [formGroup]="settingsForm" class="settings-form">
              
              <div class="form-row">
                <mat-form-field appearance="outline" class="form-field">
                  <mat-label>{{ 'admin.site_name' | translate }}</mat-label>
                  <input matInput formControlName="siteName" />
                </mat-form-field>
                
                <mat-form-field appearance="outline" class="form-field">
                  <mat-label>{{ 'admin.site_description' | translate }}</mat-label>
                  <input matInput formControlName="siteDescription" />
                </mat-form-field>
              </div>
              
              <div class="form-row">
                <mat-form-field appearance="outline" class="form-field">
                  <mat-label>{{ 'admin.default_currency' | translate }}</mat-label>
                  <select matNativeControl formControlName="defaultCurrency">
                    <option value="EUR">EUR (€)</option>
                    <option value="USD">USD ($)</option>
                    <option value="GBP">GBP (£)</option>
                  </select>
                </mat-form-field>
                
                <mat-form-field appearance="outline" class="form-field">
                  <mat-label>{{ 'admin.default_language' | translate }}</mat-label>
                  <select matNativeControl formControlName="defaultLanguage">
                    <option value="fr">Français</option>
                    <option value="en">English</option>
                  </select>
                </mat-form-field>
              </div>
              
              <div class="form-row">
                <mat-form-field appearance="outline" class="form-field">
                  <mat-label>{{ 'admin.items_per_page' | translate }}</mat-label>
                  <input matInput type="number" formControlName="itemsPerPage" />
                </mat-form-field>
                
                <mat-form-field appearance="outline" class="form-field">
                  <mat-label>{{ 'admin.max_upload_size' | translate }} (MB)</mat-label>
                  <input matInput type="number" formControlName="maxUploadSize" />
                </mat-form-field>
              </div>
              
            </form>
          </div>
        </mat-card>
        
        <!-- Store Settings Card -->
        <mat-card class="settings-card">
          <div class="card-header">
            <mat-icon class="card-icon">store</mat-icon>
            <h3>{{ 'admin.store_settings' | translate }}</h3>
          </div>
          <div class="card-body">
            <div class="form-row">
              <mat-checkbox formControlName="enableReviews" class="checkbox-field">
                {{ 'admin.enable_reviews' | translate }}
              </mat-checkbox>
              
              <mat-checkbox formControlName="requireApproval" class="checkbox-field">
                {{ 'admin.require_review_approval' | translate }}
              </mat-checkbox>
            </div>
            
            <div class="form-row">
              <mat-checkbox formControlName="enableWishlist" class="checkbox-field">
                {{ 'admin.enable_wishlist' | translate }}
              </mat-checkbox>
              
              <mat-checkbox formControlName="enableCart" class="checkbox-field">
                {{ 'admin.enable_cart' | translate }}
              </mat-checkbox>
            </div>
            
            <div class="form-row">
              <mat-form-field appearance="outline" class="form-field">
                <mat-label>{{ 'admin.min_order_amount' | translate }} (€)</mat-label>
                <input matInput type="number" formControlName="minOrderAmount" />
              </mat-form-field>
              
              <mat-form-field appearance="outline" class="form-field">
                <mat-label>{{ 'admin.tax_rate' | translate }} (%)</mat-label>
                <input matInput type="number" formControlName="taxRate" />
              </mat-form-field>
            </div>
          </div>
        </mat-card>
        
        <!-- Email Settings Card -->
        <mat-card class="settings-card">
          <div class="card-header">
            <mat-icon class="card-icon">email</mat-icon>
            <h3>{{ 'admin.email_settings' | translate }}</h3>
          </div>
          <div class="card-body">
            <div class="form-row">
              <mat-form-field appearance="outline" class="form-field full-width">
                <mat-label>{{ 'admin.admin_email' | translate }}</mat-label>
                <input matInput type="email" formControlName="adminEmail" />
              </mat-form-field>
            </div>
            
            <div class="form-row">
              <mat-checkbox formControlName="sendOrderConfirmation" class="checkbox-field">
                {{ 'admin.send_order_confirmation' | translate }}
              </mat-checkbox>
              
              <mat-checkbox formControlName="sendShipmentNotification" class="checkbox-field">
                {{ 'admin.send_shipment_notification' | translate }}
              </mat-checkbox>
            </div>
            
            <div class="form-row">
              <mat-checkbox formControlName="sendPromotionalEmails" class="checkbox-field">
                {{ 'admin.send_promotional_emails' | translate }}
              </mat-checkbox>
            </div>
          </div>
        </mat-card>
        
        <!-- Social Media Card -->
        <mat-card class="settings-card">
          <div class="card-header">
            <mat-icon class="card-icon">share</mat-icon>
            <h3>{{ 'admin.social_media' | translate }}</h3>
          </div>
          <div class="card-body">
            <div class="form-row">
              <mat-form-field appearance="outline" class="form-field">
                <mat-label>{{ 'admin.facebook_url' | translate }}</mat-label>
                <input matInput formControlName="facebookUrl" />
              </mat-form-field>
              
              <mat-form-field appearance="outline" class="form-field">
                <mat-label>{{ 'admin.twitter_url' | translate }}</mat-label>
                <input matInput formControlName="twitterUrl" />
              </mat-form-field>
            </div>
            
            <div class="form-row">
              <mat-form-field appearance="outline" class="form-field">
                <mat-label>{{ 'admin.instagram_url' | translate }}</mat-label>
                <input matInput formControlName="instagramUrl" />
              </mat-form-field>
              
              <mat-form-field appearance="outline" class="form-field">
                <mat-label>{{ 'admin.linkedin_url' | translate }}</mat-label>
                <input matInput formControlName="linkedinUrl" />
              </mat-form-field>
            </div>
          </div>
        </mat-card>
        
        <!-- Save Button -->
        <div class="save-button-container">
          <button mat-raised-button color="primary" (click)="saveSettings()" [disabled]="loading() || !settingsForm.dirty">
            <mat-icon>save</mat-icon>
            <span>{{ 'admin.save_all_settings' | translate }}</span>
          </button>
        </div>
        
      </div>
    </div>
  `,
  styles: [`
    .settings-container {
      max-width: 100%;
      padding: 0;
    }
    
    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 24px;
      flex-wrap: wrap;
      gap: 16px;
    }
    
    .page-title {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    
    .title-icon {
      font-size: 32px;
      color: #7f8c8d;
    }
    
    .page-title h1 {
      font-size: 24px;
      font-weight: 600;
      color: #2c3e50;
      margin: 0;
    }
    
    .settings-content {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    
    .settings-card {
      border-radius: 12px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
    }
    
    .card-header {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 16px 20px;
      border-bottom: 1px solid #e0e0e0;
    }
    
    .card-icon {
      font-size: 24px;
      color: #3498db;
    }
    
    .card-header h3 {
      font-size: 16px;
      font-weight: 600;
      color: #2c3e50;
      margin: 0;
    }
    
    .card-body {
      padding: 20px;
    }
    
    .settings-form {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    
    .form-row {
      display: flex;
      gap: 16px;
      flex-wrap: wrap;
    }
    
    .form-field {
      flex: 1;
      min-width: 200px;
    }
    
    .form-field.full-width {
      flex: none;
      width: 100%;
    }
    
    .checkbox-field {
      margin: 8px 0;
    }
    
    .save-button-container {
      display: flex;
      justify-content: center;
      padding: 20px;
    }
    
    .save-button-container button {
      border-radius: 8px;
      min-width: 200px;
    }
    
    .loading-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 60px 20px;
    }
    
    .loading-container mat-spinner {
      margin-bottom: 16px;
    }
    
    .loading-container p {
      color: #7f8c8d;
    }
    
    mat-card {
      background: white;
    }
    
    mat-form-field {
      width: 100%;
    }
    
    .header-actions button {
      border-radius: 8px;
    }
    
    .mat-mdc-form-field {
      border-radius: 8px;
    }
    
    @media (max-width: 768px) {
      .form-row {
        flex-direction: column;
      }
      
      .form-field {
        width: 100%;
      }
    }
  `]
})
export class AdminSettingsComponent implements OnInit {
  private readonly adminService = inject(AdminService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly fb = inject(FormBuilder);
  
  settingsForm!: FormGroup;
  loading = signal(false);
  
  ngOnInit(): void {
    this.initializeForm();
    this.loadSettings();
  }
  
  private initializeForm(): void {
    this.settingsForm = this.fb.group({
      // General Settings
      siteName: ['PromptPack'],
      siteDescription: ['Your ultimate destination for premium packs'],
      defaultCurrency: ['EUR'],
      defaultLanguage: ['fr'],
      itemsPerPage: [25],
      maxUploadSize: [5],
      
      // Store Settings
      enableReviews: [true],
      requireApproval: [false],
      enableWishlist: [true],
      enableCart: [true],
      minOrderAmount: [0],
      taxRate: [0],
      
      // Email Settings
      adminEmail: ['admin@promptpack.com'],
      sendOrderConfirmation: [true],
      sendShipmentNotification: [true],
      sendPromotionalEmails: [false],
      
      // Social Media
      facebookUrl: [''],
      twitterUrl: [''],
      instagramUrl: [''],
      linkedinUrl: ['']
    });
  }
  
  private loadSettings(): void {
    this.loading.set(true);
    
    this.adminService.getSettings().subscribe({
      next: (settings) => {
        if (settings) {
          this.settingsForm.patchValue(settings);
        }
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error loading settings:', err);
        this.snackBar.open('Failed to load settings', 'Close', { duration: 5000 });
        this.loading.set(false);
      }
    });
  }
  
  saveSettings(): void {
    if (this.settingsForm.invalid || !this.settingsForm.dirty) {
      return;
    }
    
    this.loading.set(true);
    
    const settings = this.settingsForm.value;
    
    this.adminService.updateSettings(settings).subscribe({
      next: () => {
        this.snackBar.open('Settings saved successfully', 'Close', { duration: 3000 });
        this.settingsForm.markAsPristine();
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error saving settings:', err);
        this.snackBar.open('Failed to save settings', 'Close', { duration: 5000 });
        this.loading.set(false);
      }
    });
  }
}
