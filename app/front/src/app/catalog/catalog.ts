import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { PackService, PackSummary } from '../pack.service';

@Component({
  selector: 'app-catalog',
  imports: [RouterLink, FormsModule, TranslateModule],
  templateUrl: './catalog.html'
})
export class Catalog implements OnInit {
  private readonly packs = inject(PackService);

  readonly items = signal<PackSummary[]>([]);
  readonly tags = signal<string[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  query = '';
  tag = '';
  sort = 'recent';

  ngOnInit(): void {
    this.packs.tags().subscribe((t) => this.tags.set(t));
    this.refresh();
  }

  refresh(): void {
    this.loading.set(true);
    this.error.set(null);
    this.packs.list(this.query, this.tag, this.sort).subscribe({
      next: (items) => {
        this.items.set(items);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('catalog.load_error');
        this.loading.set(false);
      }
    });
  }
}
