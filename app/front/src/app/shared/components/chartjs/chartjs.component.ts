import { Component, Input, OnInit, OnChanges, SimpleChanges, ElementRef, ViewChild } from '@angular/core';
import { Chart, ChartConfiguration, registerables } from 'chart.js';

Chart.register(...registerables);

@Component({
  selector: 'app-chartjs',
  template: `<canvas #chartCanvas></canvas>`,
  styles: [`
    canvas {
      display: block;
      width: 100%;
      height: 100%;
    }
  `]
})
export class ChartjsComponent implements OnInit, OnChanges {
  @Input() config!: ChartConfiguration;
  @Input() width: string = '100%';
  @Input() height: string = '400px';
  
  @ViewChild('chartCanvas') chartCanvas!: ElementRef<HTMLCanvasElement>;
  
  private chart: Chart | null = null;
  
  constructor() { }
  
  ngOnInit(): void {
    this.createChart();
  }
  
  ngOnChanges(changes: SimpleChanges): void {
    if (changes['config'] && this.chart) {
      this.chart.destroy();
      this.createChart();
    }
  }
  
  private createChart(): void {
    if (!this.config) return;
    
    const ctx = this.chartCanvas.nativeElement.getContext('2d');
    if (!ctx) return;
    
    if (this.chart) {
      this.chart.destroy();
    }
    
    this.chart = new Chart(ctx, this.config);
  }
}
