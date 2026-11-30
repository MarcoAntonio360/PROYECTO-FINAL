import { Component, ElementRef, OnDestroy, effect, input, viewChild } from '@angular/core';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

@Component({
  selector: 'app-grafica',
  templateUrl: './grafica.html',
  styleUrl: './grafica.css',
})
export class Grafica implements OnDestroy {
  tipo = input<'bar' | 'doughnut' | 'line' | 'pie'>('bar');
  titulo = input('');
  nombreDatos = input('Total');
  etiquetas = input<string[]>([]);
  valores = input<number[]>([]);

  private readonly lienzo = viewChild<ElementRef<HTMLCanvasElement>>('lienzo');
  private grafico: Chart | null = null;
  private readonly paleta = ['#14532d', '#1e7a43', '#2f9e5c', '#5cb985', '#8fd1ab', '#c4e8d3'];

  constructor() {
    effect(() => {
      const lienzo = this.lienzo();
      const tipo = this.tipo();
      const titulo = this.titulo();
      const nombreDatos = this.nombreDatos();
      const etiquetas = this.etiquetas();
      const valores = this.valores();

      if (!lienzo) return;

      this.destruir();

      const circular = tipo === 'pie' || tipo === 'doughnut';
      const linea = tipo === 'line';

      this.grafico = new Chart(lienzo.nativeElement, {
        type: tipo,
        data: {
          labels: etiquetas,
          datasets: [
            {
              label: nombreDatos,
              data: valores,
              backgroundColor: linea ? 'rgba(30, 122, 67, 0.15)' : this.paleta,
              borderColor: linea ? '#1e7a43' : circular ? 'white' : this.paleta,
              borderWidth: linea ? 3 : circular ? 3 : 0,
              borderRadius: tipo === 'bar' ? 8 : 0,
              fill: linea,
              tension: 0.35,
              pointBackgroundColor: '#14532d',
              pointRadius: 5
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            title: {
              display: true,
              text: titulo,
              color: '#14532d',
              font: { size: 16, weight: 'bold' },
              padding: { bottom: 12 }
            },
            legend: { display: circular, position: 'bottom' }
          },
          scales: circular
            ? {}
            : {
                x: { grid: { display: false } },
                y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#e3e8e5' } }
              }
        }
      });
    });
  }

  ngOnDestroy(): void {
    this.destruir();
  }

  private destruir(): void {
    if (this.grafico) {
      this.grafico.destroy();
      this.grafico = null;
    }
  }
}