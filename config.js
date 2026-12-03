// =========================================================================
// CONFIGURACIÓN DE ACCESO (SUPABASE) Y DONACIONES - TECNOCHINPEDRO
// =========================================================================

const APP_CONFIG = {
  // 1. Pega aquí los datos de tu proyecto gratuito de Supabase (Project Settings -> API)
  // Mientras estén vacíos, la app funcionará en "Modo Demo Local" con el usuario de prueba de abajo.
  supabaseUrl: "https://iimwgdkdnvzfduheasey.supabase.co",
  supabaseAnonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlpbXdnZGtkbnZ6ZmR1aGVhc2V5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzMTA1MjcsImV4cCI6MjExMTg4NjUyN30.ILQYmgYnDzh9dTZp8sLKNn2pD0e_5RLuKp6PIGBIdFM",

  // 2. Usuario de prueba local (solo aplica mientras no conectes Supabase)
  demoEmail: "comunidad@tecnochinpedro.com",
  demoPassword: "cnc2026",

  // 3. Tus enlaces reales de PayPal y Mercado Pago para "Regálame para un café"
  donaciones: {
    paypalUrl: "https://www.paypal.me/olazagarre",
    mercadoPagoUrl: "https://link.mercadopago.com.mx/tecnochin"
  }
};
