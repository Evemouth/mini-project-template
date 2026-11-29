import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PackService, PackDetail } from '../pack.service';
import { CartService } from '../cart.service';

@Component({
  selector: 'app-pack-detail',
  imports: [RouterLink],
  templateUrl: './pack-detail.html'
})
export class PackDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly packs = inject(PackService);
  protected readonly cart = inject(CartService);

  readonly pack = signal<PackDetail | null>(null);
  readonly error = signal<string | null>(null);

  ngOnInit(): void {
    const slug = this.route.snapshot.paramMap.get('slug') ?? '';
    this.packs.detail(slug).subscribe({
      next: (p) => this.pack.set(p),
      error: () => this.error.set('Pack introuvable')
    });
  }

  addToCart(p: PackDetail): void {
    this.cart.add(p);
  }
}
