import { NgModule } from '@angular/core';
import { ChartjsComponent } from '../components/chartjs/chartjs.component';
import { CommonModule } from '@angular/common';

@NgModule({
  declarations: [ChartjsComponent],
  imports: [CommonModule],
  exports: [ChartjsComponent]
})
export class ChartjsModule { }
