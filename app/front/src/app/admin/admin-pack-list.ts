import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { PackService, PackAdminView } from '../pack.service';

@Component({
  selector: 'app-admin-pack-list',
  imports: [RouterLink, TranslateModule],
  templateUrl: './admin-pack-list.html'
})
export class AdminPackList implements OnInit {
  private readonly packs = inject(PackService);

  readonly items = signal<PackAdminView[]>([]);

  ngOnInit(): void {
    this.refresh();
  }

  refresh(): void {
    this.packs.adminList().subscribe((items) => this.items.set(items));
  }

  remove(p: PackAdminView): void {
    if (!confirm('admin.packs.confirm_delete')) return;
    this.packs.deletePack(p.id).subscribe(() => this.refresh());
  }
}
