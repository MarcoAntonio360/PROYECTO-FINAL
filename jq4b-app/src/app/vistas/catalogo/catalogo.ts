import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Productos } from '../../servicios/productos';
import { Categorias } from '../../servicios/categorias';
import { CarritoCompras } from '../../servicios/carrito';
import { Producto } from '../../modelos/producto';
import { urlDeImagen } from '../../configuracion';

@Component({
  selector: 'app-catalogo',
  imports: [CurrencyPipe, FormsModule, RouterLink],
  templateUrl: './catalogo.html',
  styleUrl: './catalogo.css',
})
export class Catalogo implements OnInit {
  productos = inject(Productos);
  categorias = inject(Categorias);
  private readonly carrito = inject(CarritoCompras);

  idCategoria = signal(0);

  filtrados = computed(() => {
    const palabras = this.normalizar(this.productos.texto()).split(' ').filter((x) => x);
    const lista = this.productos.productos();
    if (palabras.length === 0) return lista;
    return lista.filter((p) => {
      const texto = this.normalizar(
        p.nombre + ' ' + (p.categoria?.nombre || '') + ' ' + (p.descripcion || '')
      );
      const palabrasProducto = texto.split(' ');
      return palabras.every(
        (buscada) =>
          texto.includes(buscada) ||
          palabrasProducto.some((real) => this.parecida(buscada, real))
      );
    });
  });

  private normalizar(texto: string): string {
    return texto
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9ñ ]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private parecida(buscada: string, real: string): boolean {
    if (buscada.length < 3) return false;
    const tolerancia = buscada.length >= 7 ? 2 : 1;
    const inicio = real.slice(0, buscada.length);
    return (
      this.distancia(buscada, real) <= tolerancia ||
      this.distancia(buscada, inicio) <= tolerancia
    );
  }

  private distancia(a: string, b: string): number {
    const fila: number[] = [];
    for (let j = 0; j <= b.length; j++) fila[j] = j;
    for (let i = 1; i <= a.length; i++) {
      let anterior = fila[0];
      fila[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const temporal = fila[j];
        fila[j] = Math.min(
          fila[j] + 1,
          fila[j - 1] + 1,
          anterior + (a[i - 1] === b[j - 1] ? 0 : 1)
        );
        anterior = temporal;
      }
    }
    return fila[b.length];
  }

  cargando = signal(false);
  error = signal('');
  aviso = signal('');

  async ngOnInit(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');

    try {
      await this.categorias.cargar();
      await this.productos.cargar();
    } catch (err) {
      const fallo = err as Error;
      this.error.set(fallo.message);
    } finally {
      this.cargando.set(false);
    }
  }

  async cambiarCategoria(idCategoria: number): Promise<void> {
    this.idCategoria.set(idCategoria);
    this.cargando.set(true);
    this.error.set('');
    this.aviso.set('');

    try {
      await this.productos.cargar(idCategoria);
    } catch (err) {
      const fallo = err as Error;
      this.error.set(fallo.message);
    } finally {
      this.cargando.set(false);
    }
  }

  limpiarBusqueda(): void {
    this.productos.texto.set('');
  }

  foto(producto: Producto): string {
    return urlDeImagen(producto.imagen);
  }

  agregar(producto: Producto): void {
    this.carrito.agregar(producto, 1);
    this.aviso.set(producto.nombre + ' se agregó al carrito.');
  }
}