import { Component, inject, signal, OnInit, Input, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminService, CreatePackRequest, UpdatePackRequest, PackAdminView } from '../../admin.service';
import { TranslateModule } from '@ngx-translate/core';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-pack-form',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatInputModule,
    MatFormFieldModule,
    MatSelectModule,
    MatCheckboxModule,
    MatIconModule,
    ReactiveFormsModule,
    TranslateModule
  ],
  template: `
    <div class="form-container">
      <div class="form-header">
        <mat-icon class="form-icon">{{ editMode() ? 'edit' : 'add' }}</mat-icon>
        <h2>{{ editMode() ? ('admin.edit_pack' | translate) : ('admin.add_pack' | translate) }}</h2>
        <button mat-icon-button (click)="closeDialog()" class="close-button">
          <mat-icon>close</mat-icon>
        </button>
      </div>
      
      <form [formGroup]="form" (ngSubmit)="onSubmit()" class="pack-form">
        
        <!-- Nom -->
        <mat-form-field appearance="outline" class="form-field">
          <mat-label>{{ 'admin.name' | translate }} *</mat-label>
          <input
            matInput
            formControlName="nom"
            placeholder="{{ 'admin.enter_pack_name' | translate }}"
          />
          <mat-error *ngIf="form.get('nom')?.hasError('required')">
            {{ 'admin.name_required' | translate }}
          </mat-error>
        </mat-form-field>
        
        <!-- Description -->
        <mat-form-field appearance="outline" class="form-field">
          <mat-label>{{ 'admin.description' | translate }} *</mat-label>
          <textarea
            matInput
            formControlName="description"
            placeholder="{{ 'admin.enter_description' | translate }}"
            rows="3"
          ></textarea>
          <mat-error *ngIf="form.get('description')?.hasError('required')">
            {{ 'admin.description_required' | translate }}
          </mat-error>
        </mat-form-field>
        
        <!-- Prix -->
        <mat-form-field appearance="outline" class="form-field">
          <mat-label>{{ 'admin.price' | translate }} *</mat-label>
          <input
            matInput
            type="number"
            formControlName="prix"
            placeholder="{{ 'admin.enter_price' | translate }}"
            min="0"
            step="0.01"
          />
          <span matSuffix>€</span>
          <mat-error *ngIf="form.get('prix')?.hasError('required')">
            {{ 'admin.price_required' | translate }}
          </mat-error>
          <mat-error *ngIf="form.get('prix')?.hasError('min')">
            {{ 'admin.price_min' | translate }}
          </mat-error>
        </mat-form-field>
        
        <!-- Image URL -->
        <mat-form-field appearance="outline" class="form-field">
          <mat-label>{{ 'admin.image_url' | translate }}</mat-label>
          <input
            matInput
            formControlName="image"
            placeholder="https://example.com/image.jpg"
          />
          <mat-hint>{{ 'admin.image_url_hint' | translate }}</mat-hint>
        </mat-form-field>
        
        <!-- Catégorie -->
        <mat-form-field appearance="outline" class="form-field">
          <mat-label>{{ 'admin.category' | translate }} *</mat-label>
          <select matNativeControl formControlName="categorie">
            <option value="">{{ 'admin.select_category' | translate }}</option>
            <option *ngFor="let category of categories" [value]="category">
              {{ category }}
            </option>
          </select>
          <mat-error *ngIf="form.get('categorie')?.hasError('required')">
            {{ 'admin.category_required' | translate }}
          </mat-error>
        </mat-form-field>
        
        <!-- Nouvelle Catégorie (si non dans la liste) -->
        <div *ngIf="showNewCategory()" class="new-category-field">
          <mat-form-field appearance="outline" class="form-field">
            <mat-label>{{ 'admin.new_category' | translate }}</mat-label>
            <input
              matInput
              [(ngModel)]="newCategory"
              [formControlName]="'newCategory'"
              placeholder="{{ 'admin.enter_new_category' | translate }}"
            />
          </mat-form-field>
        </div>
        
        <!-- Actif -->
        <mat-checkbox
          formControlName="isActive"
          class="checkbox-field"
        >
          {{ 'admin.active' | translate }}
        </mat-checkbox>
        
        <!-- Actions -->
        <div class="form-actions">
          <button
            mat-button
            type="button"
            (click)="closeDialog()"
            class="cancel-button"
          >
            {{ 'admin.cancel' | translate }}
          </button>
          <button
            mat-raised-button
            color="primary"
            type="submit"
            [disabled]="form.invalid || loading()"
            class="submit-button"
          >
            <span *ngIf="!loading()">
              {{ editMode() ? ('admin.update' | translate) : ('admin.create' | translate) }}
            </span>
            <mat-spinner *ngIf="loading()" diameter="20"></mat-spinner>
          </button>
        </div>
        
      </form>
    </div>
  `,
  styles: [`
    .form-container {
      padding: 0;
    }
    
    .form-header {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 20px 24px;
      border-bottom: 1px solid #e0e0e0;
      background: #f8f9fa;
    }
    
    .form-icon {
      font-size: 24px;
      color: #3498db;
    }
    
    .form-header h2 {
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
    
    .pack-form {
      padding: 24px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    
    .form-field {
      width: 100%;
    }
    
    .new-category-field {
      margin-top: -8px;
    }
    
    .checkbox-field {
      margin: 8px 0;
    }
    
    .form-actions {
      display: flex;
      justify-content: flex-end;
      gap: 12px;
      margin-top: 16px;
      padding-top: 16px;
      border-top: 1px solid #e0e0e0;
    }
    
    .cancel-button {
      color: #7f8c8d;
    }
    
    .submit-button {
      min-width: 100px;
    }
    
    mat-form-field {
      width: 100%;
    }
    
    mat-label {
      font-size: 14px;
      font-weight: 500;
    }
    
    mat-error {
      font-size: 12px;
    }
    
    mat-hint {
      font-size: 12px;
      color: #7f8c8d;
    }
    
    .mat-mdc-form-field {
      border-radius: 8px;
    }
    
    .mat-mdc-form-field-infix {
      padding: 0.5em 0;
    }
    
    .mat-mdc-text-field-wrapper {
      padding: 0;
    }
    
    button[mat-button], button[mat-raised-button] {
      border-radius: 8px;
      min-width: 80px;
    }
    
    .mat-spinner {
      display: inline-block;
      margin-right: 8px;
    }
    
    .form-header {
      position: sticky;
      top: 0;
      z-index: 100;
      background: #f8f9fa;
    }
    
    .form-actions {
      position: sticky;
      bottom: 0;
      background: white;
      z-index: 100;
    }
  `]
})
export class PackFormComponent implements OnInit {
  private readonly dialogRef = inject(MatDialogRef<PackFormComponent>);
  private readonly data = inject(MAT_DIALOG_DATA);
  private readonly fb = inject(FormBuilder);
  private readonly adminService = inject(AdminService);
  private readonly snackBar = inject(MatSnackBar);
  
  editMode = signal(false);
  loading = signal(false);
  categories: string[] = ['Games', 'Art', 'Music', 'Books', 'Movies', 'Software', 'Other'];
  newCategory = '';
  
  form!: FormGroup;
  
  ngOnInit(): void {
    this.editMode.set(!!this.data.pack);
    
    this.form = this.fb.group({
      nom: [this.data.pack?.nom || '', Validators.required],
      description: [this.data.pack?.description || '', Validators.required],
      prix: [this.data.pack?.prix || 0, [Validators.required, Validators.min(0)]],
      image: [this.data.pack?.image || ''],
      categorie: [this.data.pack?.categorie || '', Validators.required],
      isActive: [this.data.pack?.isActive ?? true]
    });
    
    // Si une nouvelle catégorie est entrée, l'ajouter à la liste
    this.form.get('categorie')?.valueChanges.subscribe(cat => {
      if (cat && !this.categories.includes(cat)) {
        this.newCategory = cat;
      }
    });
  }
  
  showNewCategory(): boolean {
    const currentCat = this.form.get('categorie')?.value;
    return currentCat && !this.categories.includes(currentCat);
  }
  
  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    
    this.loading.set(true);
    
    const formValue = this.form.value;
    
    // Si nouvelle catégorie, l'ajouter
    if (this.newCategory) {
      this.categories.push(this.newCategory);
    }
    
    const request: CreatePackRequest | UpdatePackRequest = {
      nom: formValue.nom,
      description: formValue.description,
      prix: formValue.prix,
      image: formValue.image || 'https://via.placeholder.com/300x200?text=Pack+Image',
      categorie: formValue.categorie
    };
    
    if (this.editMode()) {
      (request as UpdatePackRequest).isActive = formValue.isActive;
      
      this.adminService.updatePack(this.data.pack.id, request).subscribe({
        next: (result) => {
          this.dialogRef.close(result);
          this.loading.set(false);
        },
        error: (err) => {
          console.error('Error updating pack:', err);
          this.snackBar.open('Failed to update pack', 'Close', { duration: 5000 });
          this.loading.set(false);
        }
      });
    } else {
      this.adminService.createPack(request).subscribe({
        next: (result) => {
          this.dialogRef.close(result);
          this.loading.set(false);
        },
        error: (err) => {
          console.error('Error creating pack:', err);
          this.snackBar.open('Failed to create pack', 'Close', { duration: 5000 });
          this.loading.set(false);
        }
      });
    }
  }
  
  closeDialog(): void {
    this.dialogRef.close();
  }
}
