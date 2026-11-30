import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Usuarios } from '../../servicios/usuarios';

@Component({
  selector: 'app-registro-usuario',
  imports: [FormsModule, RouterLink],
  templateUrl: './registro-usuario.html',
  styleUrl: './registro-usuario.css',
})
export class RegistroUsuario {
  private readonly usuarios = inject(Usuarios);
  private readonly router = inject(Router);

  paso = signal<'datos' | 'codigo'>('datos');
  nombre = signal('');
  correo = signal('');
  contrasena = signal('');
  confirmacion = signal('');
  telefono = signal('');
  direccion = signal('');
  codigo = signal('');
  mensaje = signal('');
  exito = signal(false);
  cargando = signal(false);
  verificado = signal(false);

  irACodigo(): void {
    this.mensaje.set('');
    this.exito.set(false);
    this.paso.set('codigo');
  }

  irADatos(): void {
    this.mensaje.set('');
    this.exito.set(false);
    this.paso.set('datos');
  }

  async registrar(): Promise<void> {
    const nombre = this.nombre().trim();
    const correo = this.correo().trim();
    const contrasena = this.contrasena();
    const telefono = this.telefono().trim();
    const direccion = this.direccion().trim();

    this.exito.set(false);

    if (!nombre || !correo || !contrasena) {
      this.mensaje.set('Nombre, correo y contraseña son obligatorios.');
      return;
    }

    if (!correo.includes('@')) {
      this.mensaje.set('Escriba un correo válido.');
      return;
    }

    if (contrasena.length < 6) {
      this.mensaje.set('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    if (contrasena !== this.confirmacion()) {
      this.mensaje.set('Las contraseñas no coinciden.');
      return;
    }

    this.cargando.set(true);
    this.mensaje.set('');

    try {
      const respuesta = await this.usuarios.registrar({
        nombre: nombre,
        correo: correo,
        contrasena: contrasena,
        telefono: telefono || null,
        direccion: direccion || null
      });
      this.contrasena.set('');
      this.confirmacion.set('');
      this.codigo.set('');
      this.paso.set('codigo');
      this.exito.set(true);
      this.mensaje.set(respuesta.mensaje);
    } catch (err) {
      const error = err as Error;
      this.mensaje.set(error.message);
    } finally {
      this.cargando.set(false);
    }
  }

  async verificar(): Promise<void> {
    const correo = this.correo().trim();
    const codigo = this.codigo().trim();

    this.exito.set(false);

    if (!correo.includes('@')) {
      this.mensaje.set('Escriba el correo con el que se registró.');
      return;
    }

    if (codigo.length !== 6) {
      this.mensaje.set('El código tiene 6 dígitos.');
      return;
    }

    this.cargando.set(true);
    this.mensaje.set('');

    try {
      const respuesta = await this.usuarios.verificarCodigo(correo, codigo);
      if (respuesta.usuario) {
        await this.router.navigate(['/inicio']);
        return;
      }
      this.verificado.set(true);
      this.exito.set(true);
      this.mensaje.set(respuesta.mensaje);
    } catch (err) {
      const error = err as Error;
      this.mensaje.set(error.message);
    } finally {
      this.cargando.set(false);
    }
  }

  async reenviar(): Promise<void> {
    const correo = this.correo().trim();

    this.exito.set(false);

    if (!correo.includes('@')) {
      this.mensaje.set('Escriba el correo con el que se registró.');
      return;
    }

    this.cargando.set(true);
    this.mensaje.set('');

    try {
      const respuesta = await this.usuarios.reenviarCodigo(correo);
      this.exito.set(true);
      this.mensaje.set(respuesta.mensaje);
    } catch (err) {
      const error = err as Error;
      this.mensaje.set(error.message);
    } finally {
      this.cargando.set(false);
    }
  }
}