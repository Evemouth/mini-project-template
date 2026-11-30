import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { PackService, PackAdminView, PackRequest } from '../pack.service';

@Component({
  selector: 'app-admin-pack-form',
  imports: [ReactiveFormsModule, RouterLink, TranslateModule],
  templateUrl: './admin-pack-form.html'
})
export class AdminPackForm implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly packs = inject(PackService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly error = signal<string | null>(null);
  protected packId: number | null = null;

  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    slug: ['', [Validators.required, Validators.pattern(/^[a-z0-9-]+$/)]],
    description: ['', Validators.required],
    extrait: [''],
    prix: [0, [Validators.required, Validators.min(0)]],
    tags: [''],
    contentPath: ['', Validators.required],
    version: ['1.0.0', Validators.required]
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.packId = Number(id);
      this.packs.adminList().subscribe((items) => {
        const p = items.find((x) => x.id === this.packId);
        if (p) {
          this.form.setValue({
            name: p.name,
            slug: p.slug,
            description: p.description,
            extrait: p.extrait ?? '',
            prix: p.prix,
            tags: p.tags.join(', '),
            contentPath: p.contentPath,
            version: p.version
          });
        }
      });
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const request: PackRequest = { ...v };
    const op = this.packId
      ? this.packs.updatePack(this.packId, request)
      : this.packs.createPack(request);
    op.subscribe({
      next: () => this.router.navigate(['/admin/packs']),
      error: (e) => this.error.set(e.status === 409 ? 'admin.packs.slug_used' : 'admin.packs.save_error')
    });
  }
}
