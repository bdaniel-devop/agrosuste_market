<?php
/**
 * AgroSuste — Email de Boas-Vindas
 *
 * Coloca este ficheiro em public_html no Hostinger.
 * Não tem segredos — usa o mail() do próprio servidor.
 */

$allowed_origins = ['https://agrosuste.co.mz', 'https://www.agrosuste.co.mz'];
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($origin, $allowed_origins)) {
    header("Access-Control-Allow-Origin: $origin");
}
header('Content-Type: application/json');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); echo json_encode(['ok' => false]); exit; }

$body = json_decode(file_get_contents('php://input'), true) ?: [];

$to       = trim($body['email'] ?? '');
$name     = trim($body['name']  ?? '');
$password = trim($body['password'] ?? '');

// Validação básica
if (!filter_var($to, FILTER_VALIDATE_EMAIL) || !$name) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'message' => 'Dados inválidos.']);
    exit;
}

$subject = '=?UTF-8?B?' . base64_encode('Bem-vindo ao AgroSuste Market!') . '?=';

$html = <<<HTML
<!DOCTYPE html>
<html lang="pt">
<head>
  <meta charset="UTF-8">
  <style>
    body { margin:0; padding:0; background:#f5f5f5; font-family: 'Helvetica Neue', Arial, sans-serif; }
    .wrap { max-width:560px; margin:40px auto; background:#ffffff; border-radius:16px; overflow:hidden; box-shadow:0 4px 24px rgba(0,0,0,.08); }
    .header { background:linear-gradient(135deg,#1B5E20 0%,#2E7D32 100%); padding:36px 32px; text-align:center; }
    .header h1 { margin:0; color:#fff; font-size:26px; font-weight:700; letter-spacing:-0.5px; }
    .header p  { margin:6px 0 0; color:rgba(255,255,255,.8); font-size:13px; }
    .body  { padding:32px; color:#1C1C1C; }
    .body h2 { margin:0 0 12px; font-size:20px; }
    .body p  { margin:0 0 16px; font-size:14px; line-height:1.6; color:#555; }
    .box { background:#f9fafb; border:1px solid #e5e7eb; border-radius:10px; padding:20px 24px; margin:20px 0; }
    .box .row { display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; }
    .box .row:last-child { margin-bottom:0; }
    .box .label { font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:.6px; color:#9ca3af; }
    .box .value { font-size:14px; font-weight:600; color:#1C1C1C; word-break:break-all; }
    .btn { display:block; background:#2E7D32; color:#fff; text-decoration:none; text-align:center; padding:14px 32px; border-radius:10px; font-weight:700; font-size:14px; margin:24px 0 0; }
    .footer { padding:20px 32px; border-top:1px solid #f3f4f6; text-align:center; font-size:11px; color:#9ca3af; }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="header">
      <h1>🌿 AgroSuste Market</h1>
      <p>O mercado digital para produtores moçambicanos</p>
    </div>
    <div class="body">
      <h2>Olá, {$name}! 👋</h2>
      <p>O teu registo no <strong>AgroSuste Market</strong> foi concluído com sucesso. Guarda os teus dados de acesso abaixo para iniciares sessão sempre que precisares.</p>
      <div class="box">
        <div class="row">
          <span class="label">Email</span>
          <span class="value">{$to}</span>
        </div>
        <div class="row">
          <span class="label">Palavra-passe</span>
          <span class="value">{$password}</span>
        </div>
      </div>
      <p style="font-size:12px;color:#9ca3af;">Por segurança, recomendamos que guarden esta informação num local privado e não a partilhes com ninguém.</p>
      <a href="https://agrosuste.co.mz/#/auth" class="btn">Entrar na minha conta →</a>
    </div>
    <div class="footer">
      AgroSuste Market · agrosuste.co.mz<br>
      Este email foi enviado porque acabaste de te registar na nossa plataforma.
    </div>
  </div>
</body>
</html>
HTML;

$headers  = "MIME-Version: 1.0\r\n";
$headers .= "Content-Type: text/html; charset=UTF-8\r\n";
$headers .= "From: AgroSuste Market <administration@agrosuste.org>\r\n";
$headers .= "Reply-To: administration@agrosuste.org\r\n";
$headers .= "X-Mailer: PHP/" . PHP_VERSION;

$sent = mail($to, $subject, $html, $headers);

echo json_encode(['ok' => $sent]);
