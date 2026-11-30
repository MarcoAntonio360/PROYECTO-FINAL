using System.Net;
using System.Net.Mail;

namespace Servicios
{
    public class ServicioCorreo
    {
        private readonly IConfiguration _configuracion;
        private readonly IWebHostEnvironment _entorno;
        private readonly ILogger<ServicioCorreo> _registro;

        public ServicioCorreo(
            IConfiguration configuracion,
            IWebHostEnvironment entorno,
            ILogger<ServicioCorreo> registro)
        {
            _configuracion = configuracion;
            _entorno = entorno;
            _registro = registro;
        }

        public async Task EnviarAsync(string destino, string asunto, string cuerpo)
        {
            var servidor = _configuracion["Correo:Servidor"] ?? "";

            if (servidor == "")
            {
                if (_entorno.IsDevelopment())
                {
                    _registro.LogWarning("CORREO SIMULADO para {Destino} | {Asunto} | {Cuerpo}", destino, asunto, cuerpo);
                    return;
                }
                throw new InvalidOperationException("El correo no está configurado.");
            }

            var puerto = int.Parse(_configuracion["Correo:Puerto"] ?? "587");
            var usuario = _configuracion["Correo:Usuario"] ?? "";
            var contrasena = _configuracion["Correo:Contrasena"] ?? "";
            var remitente = _configuracion["Correo:Remitente"] ?? usuario;
            var usarSsl = (_configuracion["Correo:UsarSsl"] ?? "true") == "true";

            using var cliente = new SmtpClient(servidor, puerto)
            {
                EnableSsl = usarSsl,
                Credentials = new NetworkCredential(usuario, contrasena)
            };

            using var mensaje = new MailMessage(remitente, destino, asunto, cuerpo);
            await cliente.SendMailAsync(mensaje);
        }
    }
}
