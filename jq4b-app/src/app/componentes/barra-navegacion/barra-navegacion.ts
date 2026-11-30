import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { Usuarios } from '../../servicios/usuarios';
import { CarritoCompras } from '../../servicios/carrito';
import { Productos } from '../../servicios/productos';

@Component({
  selector: 'app-barra-navegacion',
  imports: [FormsModule, RouterLink, RouterLinkActive],
  templateUrl: './barra-navegacion.html',
  styleUrl: './barra-navegacion.css',
})
export class BarraNavegacion {
  usuarios = inject(Usuarios);
  carrito = inject(CarritoCompras);
  productos = inject(Productos);
  private readonly router = inject(Router);

  menuAbierto = signal(false);

  alternarMenu(): void {
    this.menuAbierto.update((abierto) => !abierto);
  }

  cerrarMenu(): void {
    this.menuAbierto.set(false);
  }

  buscar(): void {
    this.cerrarMenu();
    this.router.navigate(['/catalogo']);
  }

  cerrarSesion(): void {
    this.cerrarMenu();
    this.usuarios.cerrarSesion();
    this.router.navigate(['/inicio']);
  }
}
