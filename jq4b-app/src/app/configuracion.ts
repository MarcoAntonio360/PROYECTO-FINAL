const enDesarrollo = window.location.port === '4200';
export const CONFIG = {
  apiUrl: enDesarrollo ? 'http://localhost:5000' : '',
  hubUrl: enDesarrollo ? 'http://localhost:5000/enviosHub' : '/enviosHub',
  centroMapa: [19.8167, -97.3667] as [number, number],
  zoomInicial: 13,
  ubicacionTienda: [19.8167, -97.3667] as [number, number],
  claveSesion: 'sesion_tienda',
  claveCarrito: 'carrito_tienda',
  claveFormularioEnvio: 'formulario_envio_tienda'
};

export function urlDeImagen(ruta: string | null | undefined): string {
  if (ruta && ruta.startsWith('/imagenes/')) {
    return CONFIG.apiUrl + ruta;
  }
  return '';
}