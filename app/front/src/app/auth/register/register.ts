import { Component, inject, signal, computed, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { Subscription } from 'rxjs';
import { AuthService } from '../auth.service';
import { AuthThemeToggleComponent } from '../../theme/auth-theme-toggle.component';
import { LanguageSelectorComponent } from '../../language-selector/language-selector.component';

/** Validateur : le mot de passe et sa confirmation doivent correspondre */
function passwordsMatch(control: AbstractControl): ValidationErrors | null {
  const password = control.get('password')?.value;
  const confirm = control.get('confirmPassword')?.value;
  return password && confirm && password !== confirm ? { passwordsMismatch: true } : null;
}

@Component({
  selector: 'app-register',
  imports: [CommonModule, ReactiveFormsModule, RouterLink, TranslateModule, AuthThemeToggleComponent, LanguageSelectorComponent],
  templateUrl: './register.html',
  styleUrl: '../auth-page.css'
})
export class Register implements OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly translate = inject(TranslateService);

  readonly error = signal<string | null>(null);
  readonly loading = signal(false);
  readonly success = signal(false);
  readonly shake = signal(false);
  readonly showPassword = signal(false);
  readonly showConfirm = signal(false);

  /** Mot de passe saisi (pour l'indicateur de force) */
  readonly passwordValue = signal('');
  private readonly sub: Subscription;

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', [Validators.required]]
  }, { validators: passwordsMatch });

  constructor() {
    this.sub = this.form.controls.password.valueChanges.subscribe(v => this.passwordValue.set(v));
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }

  /** Force du mot de passe : 0 à 4 */
  readonly strength = computed(() => {
    const p = this.passwordValue();
    if (!p) return 0;
    let score = 0;
    if (p.length >= 8) score++;
    if (p.length >= 12) score++;
    if (/[a-z]/.test(p) && /[A-Z]/.test(p)) score++;
    if (/\d/.test(p) || /[^a-zA-Z0-9]/.test(p)) score++;
    return Math.max(1, Math.min(4, score));
  });

  readonly strengthLabel = computed(() => {
    const s = this.strength();
    const key = s <= 1 ? 'auth.strength_weak' : s === 2 ? 'auth.strength_fair' : s === 3 ? 'auth.strength_good' : 'auth.strength_strong';
    return this.translate.instant(key);
  });

  readonly min8Ok = computed(() => this.passwordValue().length >= 8);

  get emailInvalid(): boolean {
    const c = this.form.controls.email;
    return c.invalid && (c.touched || c.dirty);
  }

  get passwordInvalid(): boolean {
    const c = this.form.controls.password;
    return c.invalid && (c.touched || c.dirty);
  }

  get confirmInvalid(): boolean {
    const c = this.form.controls.confirmPassword;
    return (c.invalid || this.form.hasError('passwordsMismatch')) && (c.touched || c.dirty);
  }

  togglePasswordVisibility(): void {
    this.showPassword.update(v => !v);
  }

  toggleConfirmVisibility(): void {
    this.showConfirm.update(v => !v);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    // Le back n'attend que email + password (pas de confirmation côté serveur)
    const { email, password } = this.form.getRawValue();
    this.auth.register(email, password).subscribe({
      next: () => {
        this.loading.set(false);
        this.success.set(true);
        setTimeout(() => this.router.navigate(['/']), 650);
      },
      error: (e) => {
        this.loading.set(false);
        this.error.set(e.status === 409
          ? this.translate.instant('auth.error.email_exists')
          : this.translate.instant('auth.error.registration_error'));
        this.shake.set(false);
        setTimeout(() => this.shake.set(true), 20);
      }
    });
  }
}
