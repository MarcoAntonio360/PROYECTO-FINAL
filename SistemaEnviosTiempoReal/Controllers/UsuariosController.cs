using System.Security.Cryptography;
using System.Text;
using Datos;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Modelos;
using Servicios;

namespace Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class UsuariosController : ControllerBase
    {
        private readonly TiendaContext _bd;
        private readonly ServicioCorreo _correo;

        public UsuariosController(TiendaContext bd, ServicioCorreo correo)
        {
            _bd = bd;
            _correo = correo;
        }

        private static string CalcularHash(string texto)
        {
            var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(texto));
            return Convert.ToHexString(bytes);
        }

        private async Task EnviarCodigoAsync(Usuario usuario)
        {
            var codigo = RandomNumberGenerator.GetInt32(0, 1000000).ToString("D6");

            usuario.CodigoVerificacion = CalcularHash(codigo);
            usuario.CodigoExpira = DateTime.UtcNow.AddMinutes(15);
            usuario.IntentosCodigo = 0;
            await _bd.SaveChangesAsync();

            var cuerpo = "Hola " + usuario.Nombre + ",\n\n" +
                "Su código de verificación para Tienda Online es: " + codigo + "\n\n" +
                "El código vence en 15 minutos. Si usted no creó esta cuenta, ignore este mensaje.";

            await _correo.EnviarAsync(usuario.Correo, "Código de verificación - Tienda Online", cuerpo);
        }

        [HttpGet]
        public async Task<IActionResult> ObtenerTodos()
        {
            var usuarios = await _bd.Usuarios.OrderBy(u => u.Nombre).ToListAsync();
            return Ok(usuarios);
        }

        [HttpGet("{id:int}")]
        public async Task<IActionResult> ObtenerPorId(int id)
        {
            var usuario = await _bd.Usuarios.FindAsync(id);
            if (usuario == null)
            {
                return NotFound(new { mensaje = "Usuario no encontrado." });
            }
            return Ok(usuario);
        }

        [HttpPost("login")]
        public async Task<IActionResult> IniciarSesion(LoginSolicitud solicitud)
        {
            var correo = solicitud.Correo.Trim().ToLower();
            var hash = CalcularHash(solicitud.Contrasena);

            var usuario = await _bd.Usuarios
                .FirstOrDefaultAsync(u => u.Correo == correo && u.Contrasena == hash);

            if (usuario == null)
            {
                return Unauthorized(new { mensaje = "Correo o contraseña incorrectos." });
            }

            if (!usuario.Verificado)
            {
                return StatusCode(403, new { mensaje = "Su correo aún no está verificado. Entre a Registro y use la opción \"Ya tengo un código\"." });
            }

            return Ok(usuario);
        }

        [HttpPost("registro")]
        public async Task<IActionResult> Registrar(RegistroSolicitud solicitud)
        {
            var nombre = solicitud.Nombre.Trim();
            var correo = solicitud.Correo.Trim().ToLower();

            if (nombre == "" || correo == "" || solicitud.Contrasena == "")
            {
                return BadRequest(new { mensaje = "Nombre, correo y contraseña son obligatorios." });
            }

            var usuario = await _bd.Usuarios.FirstOrDefaultAsync(u => u.Correo == correo);

            if (usuario != null && usuario.Verificado)
            {
                return Conflict(new { mensaje = "Ya existe un usuario con ese correo." });
            }

            if (usuario == null)
            {
                usuario = new Usuario
                {
                    Correo = correo,
                    Rol = "cliente",
                    Verificado = false
                };
                _bd.Usuarios.Add(usuario);
            }

            usuario.Nombre = nombre;
            usuario.Contrasena = CalcularHash(solicitud.Contrasena);
            usuario.Telefono = solicitud.Telefono;
            usuario.Direccion = solicitud.Direccion;

            await _bd.SaveChangesAsync();

            try
            {
                await EnviarCodigoAsync(usuario);
            }
            catch (Exception)
            {
                return StatusCode(502, new { mensaje = "No se pudo enviar el correo de verificación. Intente de nuevo en unos minutos." });
            }

            return Ok(new { mensaje = "Enviamos un código de verificación a su correo.", correo = usuario.Correo });
        }

        [HttpPost("verificar")]
        public async Task<IActionResult> Verificar(VerificarSolicitud solicitud)
        {
            var correo = solicitud.Correo.Trim().ToLower();
            var usuario = await _bd.Usuarios.FirstOrDefaultAsync(u => u.Correo == correo);

            if (usuario == null)
            {
                return BadRequest(new { mensaje = "Código incorrecto o vencido." });
            }

            if (usuario.Verificado)
            {
                return Ok(new { mensaje = "Su correo ya estaba verificado. Puede iniciar sesión.", usuario = (Usuario?)null });
            }

            if (usuario.CodigoVerificacion == null
                || usuario.CodigoExpira == null
                || usuario.CodigoExpira < DateTime.UtcNow
                || usuario.IntentosCodigo >= 5)
            {
                return BadRequest(new { mensaje = "El código venció. Solicite uno nuevo." });
            }

            if (usuario.CodigoVerificacion != CalcularHash(solicitud.Codigo.Trim()))
            {
                usuario.IntentosCodigo++;
                await _bd.SaveChangesAsync();
                return BadRequest(new { mensaje = "Código incorrecto." });
            }

            usuario.Verificado = true;
            usuario.CodigoVerificacion = null;
            usuario.CodigoExpira = null;
            usuario.IntentosCodigo = 0;
            await _bd.SaveChangesAsync();

            return Ok(new { mensaje = "Correo verificado. Bienvenido.", usuario = usuario });
        }

        [HttpPost("reenviar-codigo")]
        public async Task<IActionResult> ReenviarCodigo(ReenviarSolicitud solicitud)
        {
            var correo = solicitud.Correo.Trim().ToLower();
            var usuario = await _bd.Usuarios.FirstOrDefaultAsync(u => u.Correo == correo);
            var respuesta = new { mensaje = "Si el correo está pendiente de verificar, enviamos un código nuevo.", correo = correo };

            if (usuario == null || usuario.Verificado)
            {
                return Ok(respuesta);
            }

            if (usuario.CodigoExpira != null && usuario.CodigoExpira > DateTime.UtcNow.AddMinutes(14))
            {
                return BadRequest(new { mensaje = "Espere un minuto antes de pedir otro código." });
            }

            try
            {
                await EnviarCodigoAsync(usuario);
            }
            catch (Exception)
            {
                return StatusCode(502, new { mensaje = "No se pudo enviar el correo de verificación. Intente de nuevo en unos minutos." });
            }

            return Ok(respuesta);
        }
    }
}