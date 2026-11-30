import { Injectable, inject, signal } from '@angular/core';
import { Api } from './api';
import { Almacenamiento } from './almacenamiento';
import { Usuario, RegistroUsuario } from '../modelos/usuario';

@Injectable({
  providedIn: 'root'
})
export class Usuarios {
  private readonly api = inject(Api);
  private readonly almacenamiento = inject(Almacenamiento);

  usuarioActual = signal<Usuario | null>(this.almacenamiento.leerSesion());

  async iniciarSesion(correo: string, contrasena: string): Promise<Usuario> {
    const usuario = await this.api.enviar<Usuario>('/api/usuarios/login', 'POST', {
      correo: correo,
      contrasena: contrasena
    });
    this.almacenamiento.guardarSesion(usuario);
    this.usuarioActual.set(usuario);
    return usuario;
  }

  async registrar(datos: RegistroUsuario): Promise<{ mensaje: string; correo: string }> {
    return await this.api.enviar<{ mensaje: string; correo: string }>('/api/usuarios/registro', 'POST', datos);
  }

  async verificarCodigo(correo: string, codigo: string): Promise<{ mensaje: string; usuario: Usuario | null }> {
    const respuesta = await this.api.enviar<{ mensaje: string; usuario: Usuario | null }>('/api/usuarios/verificar', 'POST', {
      correo: correo,
      codigo: codigo
    });
    if (respuesta.usuario) {
      this.almacenamiento.guardarSesion(respuesta.usuario);
      this.usuarioActual.set(respuesta.usuario);
    }
    return respuesta;
  }

  async reenviarCodigo(correo: string): Promise<{ mensaje: string }> {
    return await this.api.enviar<{ mensaje: string }>('/api/usuarios/reenviar-codigo', 'POST', {
      correo: correo
    });
  }

  cerrarSesion(): void {
    this.almacenamiento.borrarSesion();
    this.usuarioActual.set(null);
  }

  esAdministrador(): boolean {
    const usuario = this.usuarioActual();
    return usuario !== null && usuario.rol === 'administrador';
  }
}