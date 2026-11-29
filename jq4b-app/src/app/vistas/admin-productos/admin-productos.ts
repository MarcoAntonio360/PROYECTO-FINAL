import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Productos } from '../../servicios/productos';
import { Categorias } from '../../servicios/categorias';
import { Api } from '../../servicios/api';
import { TablaProductos } from '../../componentes/tabla-productos/tabla-productos';
import { GestionCategorias } from '../../componentes/gestion-categorias/gestion-categorias';
import { Producto, ProductoNuevo } from '../../modelos/producto';
import { urlDeImagen } from '../../configuracion';

@Component({
  selector: 'app-admin-productos',
  imports: [FormsModule, TablaProductos, GestionCategorias],
  templateUrl: './admin-productos.html',
  styleUrl: './admin-productos.css',
})
export class AdminProductos implements OnInit {
  productos = inject(Productos);
  categorias = inject(Categorias);
  api = inject(Api);

  idEditando = signal(0);
  nombre = signal('');
  descripcion = signal('');
  precio = signal<number | null>(null);
  existencia = signal<number | null>(null);
  imagen = signal('');
  idCategoria = signal(0);

  cargando = signal(false);
  guardando = signal(false);
  subiendoImagen = signal(false);
  error = signal('');
  mensaje = signal('');
  exito = signal(false);

  urlImagen = computed(() => urlDeImagen(this.imagen()));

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

  async elegirImagen(evento: Event): Promise<void> {
    const campo = evento.target as HTMLInputElement;
    const archivo = campo.files ? campo.files[0] : null;
    if (!archivo) return;

    this.exito.set(false);
    this.mensaje.set('');

    if (!archivo.type.startsWith('image/')) {
      this.mensaje.set('El archivo seleccionado no es una imagen.');
      campo.value = '';
      return;
    }

    if (archivo.size > 2 * 1024 * 1024) {
      this.mensaje.set('La imagen no debe pesar más de 2 MB.');
      campo.value = '';
      return;
    }

    this.subiendoImagen.set(true);

    try {
      const respuesta = await this.api.subirArchivo<{ ruta: string }>('/api/productos/imagen', archivo);
      this.imagen.set(respuesta.ruta);
    } catch (err) {
      const fallo = err as Error;
      this.mensaje.set(fallo.message);
    } finally {
      this.subiendoImagen.set(false);
      campo.value = '';
    }
  }

  quitarImagen(): void {
    this.imagen.set('');
  }

  editar(producto: Producto): void {
    this.idEditando.set(producto.id);
    this.nombre.set(producto.nombre);
    this.descripcion.set(producto.descripcion || '');
    this.precio.set(producto.precio);
    this.existencia.set(producto.existencia);
    this.imagen.set(producto.imagen || '');
    this.idCategoria.set(producto.idCategoria);
    this.mensaje.set('');
    window.scrollTo(0, 0);
  }

  async eliminar(producto: Producto): Promise<void> {
    const seguro = confirm('¿Eliminar el producto "' + producto.nombre + '"?');
    if (!seguro) return;

    this.exito.set(false);
    this.mensaje.set('');

    try {
      await this.productos.eliminar(producto.id);
      if (this.idEditando() === producto.id) this.limpiar();
      this.exito.set(true);
      this.mensaje.set('Producto eliminado correctamente.');
    } catch (err) {
      const fallo = err as Error;
      this.mensaje.set(fallo.message);
    }

    window.scrollTo(0, 0);
  }

  cancelar(): void {
    this.limpiar();
    this.mensaje.set('');
  }

  async guardar(): Promise<void> {
    const nombre = this.nombre().trim();
    const descripcion = this.descripcion().trim();
    const precio = this.precio();
    const existencia = this.existencia();
    const imagen = this.imagen().trim();
    const idCategoria = this.idCategoria();

    this.exito.set(false);

    if (!nombre) {
      this.mensaje.set('El nombre es obligatorio.');
      return;
    }

    if (precio === null || precio <= 0) {
      this.mensaje.set('El precio debe ser mayor que cero.');
      return;
    }

    if (existencia === null || existencia < 0 || !Number.isInteger(existencia)) {
      this.mensaje.set('La existencia debe ser un número entero de cero en adelante.');
      return;
    }

    if (!idCategoria) {
      this.mensaje.set('Seleccione una categoría.');
      return;
    }

    const datos: ProductoNuevo = {
      nombre: nombre,
      descripcion: descripcion || null,
      precio: precio,
      existencia: existencia,
      imagen: imagen || null,
      idCategoria: idCategoria
    };

    this.guardando.set(true);
    this.mensaje.set('');

    try {
      if (this.idEditando()) {
        await this.productos.actualizar(this.idEditando(), datos);
        this.mensaje.set('Producto actualizado correctamente.');
      } else {
        await this.productos.crear(datos);
        this.mensaje.set('Producto creado correctamente.');
      }
      this.exito.set(true);
      this.limpiar();
    } catch (err) {
      const fallo = err as Error;
      this.mensaje.set(fallo.message);
    } finally {
      this.guardando.set(false);
    }
  }

  limpiar(): void {
    this.idEditando.set(0);
    this.nombre.set('');
    this.descripcion.set('');
    this.precio.set(null);
    this.existencia.set(null);
    this.imagen.set('');
    this.idCategoria.set(0);
  }
}