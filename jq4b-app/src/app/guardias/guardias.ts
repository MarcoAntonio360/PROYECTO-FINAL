import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Usuarios } from '../servicios/usuarios';

export const requiereSesion: CanActivateFn = () => {
  const usuarios = inject(Usuarios);
  const router = inject(Router);
  if (usuarios.usuarioActual() !== null) {
    return true;
  }
  return router.createUrlTree(['/login']);
};

export const requiereAdministrador: CanActivateFn = () => {
  const usuarios = inject(Usuarios);
  const router = inject(Router);
  if (usuarios.esAdministrador()) {
    return true;
  }
  return router.createUrlTree(['/login']);
};