import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Productos } from '../../servicios/productos';
import { Usuarios } from '../../servicios/usuarios';
import { CarritoCompras } from '../../servicios/carrito';
import { Producto } from '../../modelos/producto';
import { urlDeImagen } from '../../configuracion';

@Component({
  selector: 'app-inicio',
  imports: [CurrencyPipe, RouterLink],
  templateUrl: './inicio.html',
  styleUrl: './inicio.css',
})
export class Inicio implements OnInit {
  productos = inject(Productos);
  usuarios = inject(Usuarios);
  private readonly carrito = inject(CarritoCompras);

  error = signal('');
  aviso = signal('');

  async ngOnInit(): Promise<void> {
    try {
      await this.productos.cargar();
    } catch (err) {
      const fallo = err as Error;
      this.error.set(fallo.message);
    }
  }

  destacados(): Producto[] {
    return this.productos.productos().slice(0, 4);
  }

  foto(producto: Producto): string {
    return urlDeImagen(producto.imagen);
  }

  agregar(producto: Producto): void {
    this.carrito.agregar(producto, 1);
    this.aviso.set(producto.nombre + ' se agregó al carrito.');
  }
}
