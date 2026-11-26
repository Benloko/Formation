<?php
// =============================================================================
// API CENTRALE SÉCURISÉE MR BEN (SYNCHRONISATION UNIVERSELLE)
// =============================================================================

ini_set('display_errors', '0');
error_reporting(E_ALL);
date_default_timezone_set('Africa/Porto-Novo');

header('Content-Type: application/json; charset=UTF-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, X-Admin-Token, X-Promoter-Token');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/smtp.php';

try {
    $pdo = getDatabaseConnection();
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => 'Erreur de connexion à la base de données.'
    ]);
    exit();
}

// Récupération de l'action demandée
$action = $_GET['action'] ?? $_POST['action'] ?? '';
$inputData = [];

$rawInput = file_get_contents('php://input');
if (!empty($rawInput)) {
    $decoded = json_decode($rawInput, true);
    if (is_array($decoded)) {
        $inputData = $decoded;
        if (empty($action) && isset($inputData['action'])) {
            $action = $inputData['action'];
        }
    }
}

// =============================================================================
// UTILITAIRES DE SÉCURITÉ, AUTHENTIFICATION & FORMATAGE
// =============================================================================

function getSigningSecret() {
    static $secret = null;
    if ($secret !== null) return $secret;

    $parts = [];
    if (defined('FEDAPAY_SECRET_KEY') && !empty(FEDAPAY_SECRET_KEY)) {
        $parts[] = FEDAPAY_SECRET_KEY;
    }
    if (defined('DB_PASS') && !empty(DB_PASS)) {
        $parts[] = DB_PASS;
    }
    if (!empty($parts)) {
        $secret = hash('sha256', implode('|', $parts) . '|mrben_auth_v2');
        return $secret;
    }

    // Fallback autonome persisté si aucune clé n'est définie dans config.php
    $dataDir = __DIR__ . '/data';
    if (!is_dir($dataDir)) {
        @mkdir($dataDir, 0755, true);
    }
    $keyFile = $dataDir . '/.secret_key';
    if (file_exists($keyFile)) {
        $stored = trim((string)@file_get_contents($keyFile));
        if (strlen($stored) >= 32) {
            $secret = $stored;
            return $secret;
        }
    }
    $secret = bin2hex(random_bytes(32));
    @file_put_contents($keyFile, $secret);
    @chmod($keyFile, 0600);
    return $secret;
}

function base64UrlEncode($data) {
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function base64UrlDecode($data) {
    $pad = strlen($data) % 4;
    if ($pad > 0) {
        $data .= str_repeat('=', 4 - $pad);
    }
    return base64_decode(strtr($data, '-_', '+/'));
}

function generateSignedToken($role, $subject, $ttlSeconds = 604800) {
    $payload = [
        'role' => $role,
        'sub' => (string)$subject,
        'iat' => time(),
        'exp' => time() + $ttlSeconds
    ];
    $encoded = base64UrlEncode(json_encode($payload));
    $sig = hash_hmac('sha256', $encoded, getSigningSecret(), true);
    return $encoded . '.' . base64UrlEncode($sig);
}

function verifySignedToken($token, $expectedRole) {
    if (empty($token) || !is_string($token)) return null;
    $parts = explode('.', trim($token));
    if (count($parts) !== 2) return null;

    [$encoded, $sigEncoded] = $parts;
    $expectedSig = base64UrlEncode(hash_hmac('sha256', $encoded, getSigningSecret(), true));
    if (!hash_equals($expectedSig, $sigEncoded)) return null;

    $decoded = json_decode(base64UrlDecode($encoded), true);
    if (!is_array($decoded)) return null;
    if (($decoded['role'] ?? '') !== $expectedRole) return null;
    if (empty($decoded['exp']) || time() > (int)$decoded['exp']) return null;
    if (empty($decoded['sub'])) return null;

    return $decoded;
}

function getHeaderValue($headerName) {
    $serverKey = 'HTTP_' . strtoupper(str_replace('-', '_', $headerName));
    if (!empty($_SERVER[$serverKey])) {
        return trim((string)$_SERVER[$serverKey]);
    }
    if (function_exists('getallheaders')) {
        $headers = getallheaders();
        if (is_array($headers)) {
            foreach ($headers as $k => $v) {
                if (strcasecmp($k, $headerName) === 0 && !empty($v)) {
                    return trim((string)$v);
                }
            }
        }
    }
    return '';
}

function getBearerToken() {
    $auth = getHeaderValue('Authorization');
    if (stripos($auth, 'Bearer ') === 0) {
        return trim(substr($auth, 7));
    }
    return '';
}

function getAdminTokenFromRequest($inputData = []) {
    $header = getHeaderValue('X-Admin-Token');
    if (!empty($header)) return $header;
    if (!empty($inputData['adminToken'])) return trim((string)$inputData['adminToken']);
    if (!empty($_GET['adminToken'])) return trim((string)$_GET['adminToken']);
    $bearer = getBearerToken();
    if (!empty($bearer) && verifySignedToken($bearer, 'admin') !== null) {
        return $bearer;
    }
    return '';
}

function isAdminAuthenticated($inputData = []) {
    $token = getAdminTokenFromRequest($inputData);
    return verifySignedToken($token, 'admin') !== null;
}

function requireAdminAuth($inputData = []) {
    if (!isAdminAuthenticated($inputData)) {
        http_response_code(401);
        echo json_encode([
            'success' => false,
            'authRequired' => true,
            'error' => 'Authentification administrateur requise.',
            'message' => 'Votre session administrateur a expiré ou n\'est pas autorisée. Veuillez vous reconnecter.'
        ]);
        exit();
    }
}

function getPromoterTokenFromRequest($inputData = []) {
    $header = getHeaderValue('X-Promoter-Token');
    if (!empty($header)) return $header;
    if (!empty($inputData['promoterToken'])) return trim((string)$inputData['promoterToken']);
    if (!empty($_GET['promoterToken'])) return trim((string)$_GET['promoterToken']);
    $bearer = getBearerToken();
    if (!empty($bearer) && verifySignedToken($bearer, 'promoter') !== null) {
        return $bearer;
    }
    return '';
}

function getAuthenticatedPromoterId($inputData = []) {
    $token = getPromoterTokenFromRequest($inputData);
    $payload = verifySignedToken($token, 'promoter');
    return $payload ? $payload['sub'] : null;
}

function verifyPasswordCompatible($plain, $stored) {
    $stored = trim((string)$stored);
    if ($stored === '') return false;
    if (password_verify($plain, $stored)) return true;
    // Rétrocompatibilité avec les anciens mots de passe en clair stockés avant la migration
    return hash_equals($stored, $plain);
}

function isLegacyPlaintextPassword($stored) {
    $info = password_get_info((string)$stored);
    return empty($info['algo']);
}

function maskEmailAddress($email) {
    $email = strtolower(trim((string)$email));
    if (empty($email) || strpos($email, '@') === false) return '';
    [$userPart, $domainPart] = explode('@', $email, 2);
    $maskedUser = strlen($userPart) <= 2
        ? $userPart
        : substr($userPart, 0, 2) . str_repeat('*', max(2, strlen($userPart) - 2));
    return $maskedUser . '@' . $domainPart;
}

function getFormationTitleById($bookId) {
    if ($bookId === 'livre-videos-ia') {
        return "Création de Vidéos Virales avec l'IA";
    }
    if ($bookId === 'pack-duo-mr-ben') {
        return "Pack VIP Duo : BD Storytelling + Vidéos IA";
    }
    return "L'Art du Storytelling & Bandes Dessinées";
}

function getFormationPricesMap($pdo) {
    $stmt = $pdo->prepare("SELECT setting_key, setting_value FROM settings WHERE setting_key IN ('formation_prices', 'formation_original_prices')");
    $stmt->execute();
    $settingsRows = $stmt->fetchAll(PDO::FETCH_KEY_PAIR);

    $prices = [
        'livre-bd-storytelling' => 2500,
        'livre-videos-ia' => 3100
    ];
    $originalPrices = [
        'livre-bd-storytelling' => 5000,
        'livre-videos-ia' => 6000
    ];

    if (!empty($settingsRows['formation_prices'])) {
        $decodedPrices = json_decode($settingsRows['formation_prices'], true);
        if (is_array($decodedPrices)) {
            $prices = array_merge($prices, $decodedPrices);
        }
    }
    if (!empty($settingsRows['formation_original_prices'])) {
        $decodedOriginalPrices = json_decode($settingsRows['formation_original_prices'], true);
        if (is_array($decodedOriginalPrices)) {
            $originalPrices = array_merge($originalPrices, $decodedOriginalPrices);
        }
    }

    return ['prices' => $prices, 'originalPrices' => $originalPrices];
}

function formatPublicPromoter($p) {
    return [
        'id' => $p['id'],
        'codePromo' => $p['code_promo'] ?? '',
        'targetBookId' => $p['target_book_id'] ?? 'all',
        'reductionPct' => (int)($p['reduction_pct'] ?? 20),
        'status' => $p['status'] ?? 'ACTIF'
    ];
}

function formatPromoterAuthInfo($p) {
    $hasPassword = !empty(trim((string)($p['password'] ?? '')));
    return [
        'id' => $p['id'],
        'nom' => $p['nom'] ?? '',
        'prenom' => $p['prenom'] ?? '',
        'codePromo' => $p['code_promo'] ?? '',
        'targetBookId' => $p['target_book_id'] ?? 'all',
        'reductionPct' => (int)($p['reduction_pct'] ?? 20),
        'commissionPct' => (int)($p['commission_pct'] ?? 50),
        'status' => $p['status'] ?? 'ACTIF',
        'hasPassword' => $hasPassword,
        'maskedEmail' => maskEmailAddress($p['email'] ?? '')
    ];
}

function formatPrivatePromoter($p) {
    $phone = !empty($p['whatsapp']) ? $p['whatsapp'] : (!empty($p['payout_phone']) ? $p['payout_phone'] : '');
    $hasPassword = !empty(trim((string)($p['password'] ?? '')));
    return [
        'id' => $p['id'],
        'nom' => $p['nom'] ?? '',
        'prenom' => $p['prenom'] ?? '',
        'codePromo' => $p['code_promo'] ?? '',
        'whatsapp' => $phone,
        'email' => $p['email'] ?? '',
        'payoutPhone' => $phone,
        'targetBookId' => $p['target_book_id'] ?? 'all',
        'reductionPct' => (int)($p['reduction_pct'] ?? 20),
        'commissionPct' => (int)($p['commission_pct'] ?? 50),
        'hasPassword' => $hasPassword,
        'passwordSetAt' => $p['password_set_at'] ?? '',
        'status' => $p['status'] ?? 'ACTIF',
        'salesCount' => (int)($p['sales_count'] ?? 0),
        'totalEarned' => (int)($p['total_earned'] ?? 0),
        'salesHistory' => json_decode($p['sales_history'] ?? '[]', true) ?: [],
        'createdAt' => $p['created_at'] ?? ''
    ];
}

function formatOrderRow($o) {
    return [
        'id' => $o['id'],
        'clientName' => $o['client_name'] ?? '',
        'clientEmail' => $o['client_email'] ?? '',
        'clientPhone' => $o['client_phone'] ?? '',
        'itemId' => $o['item_id'] ?? '',
        'itemTitle' => $o['item_title'] ?? '',
        'amount' => (int)($o['amount'] ?? 0),
        'currency' => $o['currency'] ?? 'FCFA',
        'code' => $o['code'] ?? '',
        'promoCode' => $o['promo_code'] ?? null,
        'discountAmount' => (int)($o['discount_amount'] ?? 0),
        'paymentMethod' => $o['payment_method'] ?? '',
        'status' => $o['status'] ?? 'Actif',
        'date' => !empty($o['date']) ? $o['date'] : (isset($o['created_at']) ? date('d/m/Y, H:i', strtotime($o['created_at'])) : date('d/m/Y, H:i')),
        'createdAt' => $o['created_at'] ?? '',
        'transactionId' => $o['transaction_id'] ?? ''
    ];
}

function formatAdminCodeRow($c) {
    return [
        'id' => $c['id'],
        'code' => $c['code'] ?? '',
        'itemId' => $c['item_id'] ?? '',
        'itemTitle' => $c['item_title'] ?? '',
        'recipientName' => $c['recipient_name'] ?? '',
        'status' => $c['status'] ?? 'DISPONIBLE',
        'usedBy' => $c['used_by'] ?? null,
        'usedAt' => $c['used_at'] ?? null,
        'blockedAt' => $c['blocked_at'] ?? null,
        'createdAt' => $c['created_at'] ?? ''
    ];
}

function fetchJsonHttp($url, $headers = [], $timeout = 8) {
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => $timeout,
            CURLOPT_CONNECTTIMEOUT => 5,
            CURLOPT_HTTPHEADER => $headers,
            CURLOPT_SSL_VERIFYPEER => true
        ]);
        $body = curl_exec($ch);
        $httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $err = curl_error($ch);
        curl_close($ch);
        if ($body === false) {
            return ['ok' => false, 'httpCode' => 0, 'error' => $err, 'data' => null];
        }
        return [
            'ok' => ($httpCode >= 200 && $httpCode < 300),
            'httpCode' => $httpCode,
            'error' => null,
            'data' => json_decode($body, true)
        ];
    }

    $headerStr = implode("\r\n", $headers);
    $ctx = stream_context_create([
        'http' => [
            'method' => 'GET',
            'header' => $headerStr,
            'timeout' => $timeout,
            'ignore_errors' => true
        ]
    ]);
    $body = @file_get_contents($url, false, $ctx);
    if ($body === false) {
        return ['ok' => false, 'httpCode' => 0, 'error' => 'HTTP request failed', 'data' => null];
    }
    $httpCode = 200;
    if (!empty($http_response_header[0]) && preg_match('/\s(\d{3})\s/', $http_response_header[0], $m)) {
        $httpCode = (int)$m[1];
    }
    return [
        'ok' => ($httpCode >= 200 && $httpCode < 300),
        'httpCode' => $httpCode,
        'error' => null,
        'data' => json_decode($body, true)
    ];
}

function verifyFedaPayTransaction($txId) {
    $txId = trim((string)$txId);
    if ($txId === '' || !defined('FEDAPAY_SECRET_KEY') || empty(FEDAPAY_SECRET_KEY)) {
        return ['checked' => false, 'approved' => false, 'rejected' => false, 'amount' => null, 'tx' => null];
    }

    $env = (defined('FEDAPAY_ENVIRONMENT') && strtolower(FEDAPAY_ENVIRONMENT) === 'sandbox') ? 'sandbox' : 'live';
    $baseUrl = ($env === 'sandbox') ? 'https://sandbox-api.fedapay.com/v1' : 'https://api.fedapay.com/v1';
    $res = fetchJsonHttp("{$baseUrl}/transactions/" . rawurlencode($txId), [
        'Authorization: Bearer ' . FEDAPAY_SECRET_KEY,
        'Accept: application/json'
    ], 8);

    if ($res['httpCode'] === 0) {
        // Erreur réseau temporaire : ne pas bloquer l'élève
        return ['checked' => false, 'approved' => false, 'rejected' => false, 'amount' => null, 'tx' => null];
    }

    if ($res['httpCode'] === 404) {
        return ['checked' => true, 'approved' => false, 'rejected' => true, 'amount' => null, 'tx' => null];
    }

    if (!$res['ok'] || !is_array($res['data'])) {
        return ['checked' => false, 'approved' => false, 'rejected' => false, 'amount' => null, 'tx' => null];
    }

    $tx = $res['data']['v1/transaction'] ?? $res['data']['transaction'] ?? $res['data']['data'] ?? $res['data'];
    $status = strtolower((string)($tx['status'] ?? ''));

    if (in_array($status, ['approved', 'transferred', 'completed'], true)) {
        return [
            'checked' => true,
            'approved' => true,
            'rejected' => false,
            'amount' => isset($tx['amount']) ? (int)$tx['amount'] : null,
            'tx' => $tx
        ];
    }

    if (in_array($status, ['declined', 'canceled', 'cancelled', 'refunded'], true)) {
        return [
            'checked' => true,
            'approved' => false,
            'rejected' => true,
            'amount' => isset($tx['amount']) ? (int)$tx['amount'] : null,
            'tx' => $tx
        ];
    }

    return [
        'checked' => true,
        'approved' => false,
        'rejected' => false,
        'amount' => isset($tx['amount']) ? (int)$tx['amount'] : null,
        'tx' => $tx
    ];
}

function verifyGoogleAccessToken($accessToken) {
    $accessToken = trim((string)$accessToken);
    if ($accessToken === '') return null;

    $res = fetchJsonHttp('https://www.googleapis.com/oauth2/v3/userinfo', [
        'Authorization: Bearer ' . $accessToken,
        'Accept: application/json'
    ], 8);

    if (!$res['ok'] || !is_array($res['data']) || empty($res['data']['email'])) {
        return null;
    }

    return strtolower(trim((string)$res['data']['email']));
}

function creditPromoterForOrder($pdo, $promoCode, $orderId, $txId, $itemId, $itemTitle, $clientEmail, $amount, $date) {
    $promoCode = strtoupper(trim((string)$promoCode));
    if ($promoCode === '' || $amount <= 0) return false;

    $stmt = $pdo->prepare("SELECT * FROM promoters WHERE UPPER(code_promo) = ?");
    $stmt->execute([$promoCode]);
    $promoter = $stmt->fetch();
    if (!$promoter || ($promoter['status'] ?? 'ACTIF') === 'BLOQUÉ') {
        return false;
    }

    $targetBookId = $promoter['target_book_id'] ?? 'all';
    if (!empty($targetBookId) && $targetBookId !== 'all' && $targetBookId !== $itemId && $itemId !== 'pack-duo-mr-ben') {
        return false;
    }

    $salesHistory = json_decode($promoter['sales_history'] ?? '[]', true);
    if (!is_array($salesHistory)) $salesHistory = [];

    // Anti double-commission : vérifier si cette commande ou transaction a déjà été créditée
    foreach ($salesHistory as $sale) {
        if (!empty($orderId) && isset($sale['orderId']) && $sale['orderId'] === $orderId) {
            return false;
        }
        if (!empty($txId) && isset($sale['transactionId']) && $sale['transactionId'] === $txId) {
            return false;
        }
    }

    $commPct = max(0, min(90, (int)($promoter['commission_pct'] ?? 50)));
    $commAmount = (int)round(($amount * $commPct) / 100);

    array_unshift($salesHistory, [
        'id' => 'sale_' . time() . '_' . substr(md5(uniqid('', true)), 0, 4),
        'date' => $date,
        'orderId' => $orderId,
        'transactionId' => $txId,
        'bookId' => $itemId,
        'bookTitle' => $itemTitle,
        'buyerEmail' => $clientEmail,
        'paidAmount' => $amount,
        'commissionEarned' => $commAmount
    ]);

    $newSalesCount = (int)($promoter['sales_count'] ?? 0) + 1;
    $newTotalEarned = (int)($promoter['total_earned'] ?? 0) + $commAmount;

    $upStmt = $pdo->prepare("UPDATE promoters SET sales_count = ?, total_earned = ?, sales_history = ? WHERE id = ?");
    $upStmt->execute([$newSalesCount, $newTotalEarned, json_encode($salesHistory), $promoter['id']]);
    return true;
}

function getSiteBaseUrl() {
    if (defined('SITE_BASE_URL') && !empty(SITE_BASE_URL)) {
        return rtrim((string)SITE_BASE_URL, '/');
    }
    $host = trim((string)($_SERVER['HTTP_HOST'] ?? ''));
    if ($host !== '' && stripos($host, 'localhost') === false && strpos($host, '127.0.0.1') === false) {
        $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'https';
        return "{$scheme}://{$host}";
    }
    return 'https://formation.gpower-store.com';
}

function buildPurchaseConfirmationEmailHtml(array $order) {
    $baseUrl = getSiteBaseUrl();
    $clientName = htmlspecialchars((string)($order['clientName'] ?? 'Cher(e) élève'), ENT_QUOTES, 'UTF-8');
    $clientEmail = htmlspecialchars((string)($order['clientEmail'] ?? ''), ENT_QUOTES, 'UTF-8');
    $itemId = (string)($order['itemId'] ?? 'livre-bd-storytelling');
    $itemTitle = htmlspecialchars((string)($order['itemTitle'] ?? getFormationTitleById($itemId)), ENT_QUOTES, 'UTF-8');
    $code = (string)($order['code'] ?? '');
    $codeHtml = htmlspecialchars($code, ENT_QUOTES, 'UTF-8');
    $amount = max(0, (int)($order['amount'] ?? 0));
    $date = htmlspecialchars((string)($order['date'] ?? date('d/m/Y, H:i')), ENT_QUOTES, 'UTF-8');
    $paymentMethod = htmlspecialchars((string)($order['paymentMethod'] ?? 'Paiement validé'), ENT_QUOTES, 'UTF-8');

    $amountLine = $amount > 0
        ? number_format($amount, 0, ',', ' ') . ' FCFA'
        : 'Accès VIP offert';

    $encodedCode = rawurlencode($code);
    $isDuo = ($itemId === 'pack-duo-mr-ben');
    $directUrlBD = "{$baseUrl}/?book=livre-bd-storytelling&access={$encodedCode}#lecture?book=livre-bd-storytelling";
    $directUrlVideo = "{$baseUrl}/?book=livre-videos-ia&access={$encodedCode}#lecture?book=livre-videos-ia";
    $directUrlMain = $isDuo
        ? $directUrlBD
        : "{$baseUrl}/?book=" . rawurlencode($itemId) . "&access={$encodedCode}#lecture?book=" . rawurlencode($itemId);

    $buttonsHtml = '';
    if ($isDuo) {
        $buttonsHtml = '
            <div style="text-align:center;margin:24px 0;">
                <a href="' . htmlspecialchars($directUrlBD, ENT_QUOTES, 'UTF-8') . '" style="display:inline-block;background:#d97706;color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:13px 24px;border-radius:10px;margin:6px 4px;">📖 Ouvrir Formation 1 : BD &amp; Storytelling</a>
                <a href="' . htmlspecialchars($directUrlVideo, ENT_QUOTES, 'UTF-8') . '" style="display:inline-block;background:#1e293b;color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:13px 24px;border-radius:10px;margin:6px 4px;">🎬 Ouvrir Formation 2 : Vidéos IA</a>
            </div>';
    } else {
        $buttonsHtml = '
            <div style="text-align:center;margin:24px 0;">
                <a href="' . htmlspecialchars($directUrlMain, ENT_QUOTES, 'UTF-8') . '" style="display:inline-block;background:#d97706;color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:14px 28px;border-radius:10px;">📖 Ouvrir ma formation maintenant &rarr;</a>
            </div>';
    }

    $homeLinkHtml = htmlspecialchars($baseUrl . '/#formations', ENT_QUOTES, 'UTF-8');

    return '<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1.0" />
<title>Accès débloqué — Mr Ben Formations</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f3ef;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1c1917;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f4f3ef;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background-color:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e7e5e4;">
          <!-- En-tête sobre -->
          <tr>
            <td style="background:linear-gradient(135deg,#18181b 0%,#292524 100%);padding:24px 26px;text-align:center;">
              <div style="display:inline-block;background:rgba(245,158,11,0.18);border:1px solid rgba(245,158,11,0.45);color:#fbbf24;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;padding:5px 12px;border-radius:999px;margin-bottom:10px;">ACCÈS À VIE ACTIVÉ</div>
              <h1 style="margin:0;color:#ffffff;font-size:21px;line-height:1.3;font-weight:800;">Merci pour votre confiance !</h1>
              <p style="margin:6px 0 0 0;color:#d6d3d1;font-size:13px;">Mr Ben — Formations Storytelling &amp; IA</p>
            </td>
          </tr>

          <!-- Corps principal -->
          <tr>
            <td style="padding:26px 24px 22px 24px;">
              <p style="margin:0 0 14px 0;font-size:15px;line-height:1.6;">Bonjour <strong>' . $clientName . '</strong>,</p>
              <p style="margin:0 0 16px 0;font-size:14px;line-height:1.65;color:#44403c;">
                Votre accès complet à la formation <strong>« ' . $itemTitle . ' »</strong> est officiellement activé sur votre compte Gmail.
                <strong>Conservez cet e-mail précieusement :</strong> il contient le lien direct pour rouvrir votre livre à tout moment, même si vous fermez votre navigateur ou changez de téléphone.
              </p>

              ' . $buttonsHtml . '

              <!-- Carte récapitulative -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#faf9f6;border:1px solid #e7e5e4;border-radius:10px;margin:18px 0;">
                <tr>
                  <td style="padding:16px 18px;">
                    <div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;color:#b45309;margin-bottom:10px;">Vos informations d\'accès à conserver</div>
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:13px;line-height:1.65;color:#292524;">
                      <tr>
                        <td style="padding:3px 0;color:#78716c;width:42%;">Formation :</td>
                        <td style="padding:3px 0;font-weight:700;">' . $itemTitle . '</td>
                      </tr>
                      <tr>
                        <td style="padding:3px 0;color:#78716c;">Compte Gmail lié :</td>
                        <td style="padding:3px 0;font-weight:700;">' . $clientEmail . '</td>
                      </tr>
                      <tr>
                        <td style="padding:3px 0;color:#78716c;">Code d\'accès personnel :</td>
                        <td style="padding:3px 0;"><span style="display:inline-block;background:#fef3c7;color:#92400e;font-family:monospace;font-weight:800;font-size:14px;padding:2px 8px;border-radius:5px;border:1px solid #fcd34d;">' . $codeHtml . '</span></td>
                      </tr>
                      <tr>
                        <td style="padding:3px 0;color:#78716c;">Lien de la plateforme :</td>
                        <td style="padding:3px 0;"><a href="' . $homeLinkHtml . '" style="color:#b45309;font-weight:700;text-decoration:underline;">' . htmlspecialchars($baseUrl, ENT_QUOTES, 'UTF-8') . '</a></td>
                      </tr>
                      <tr>
                        <td style="padding:3px 0;color:#78716c;">Règlement :</td>
                        <td style="padding:3px 0;">' . $amountLine . ' (' . $paymentMethod . ') • ' . $date . '</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <div style="background-color:#fffbeb;border-left:3px solid #d97706;border-radius:0 8px 8px 0;padding:12px 14px;font-size:13px;line-height:1.58;color:#57534e;margin:16px 0;">
                <strong style="color:#92400e;">Astuce pour ne jamais perdre l\'application :</strong><br />
                Cliquez simplement sur le bouton <em>« Ouvrir ma formation »</em> ci-dessus, ou revenez sur <a href="' . $homeLinkHtml . '" style="color:#b45309;font-weight:600;">formation.gpower-store.com</a> et connectez-vous avec votre compte Google <strong>' . $clientEmail . '</strong> (ou entrez votre code <strong>' . $codeHtml . '</strong>). Votre formation s\'ouvrira immédiatement sans rien repayer.
              </div>

              <p style="margin:18px 0 0 0;font-size:13px;line-height:1.6;color:#57534e;">
                Besoin d\'aide ? Écrivez directement à Mr Ben sur WhatsApp :
                <a href="https://wa.me/2290199728385" style="color:#059669;font-weight:700;text-decoration:none;">+229 01 99 72 83 85</a>.
              </p>
            </td>
          </tr>

          <!-- Pied de page -->
          <tr>
            <td style="background-color:#fafaf9;border-top:1px solid #e7e5e4;padding:14px 20px;text-align:center;font-size:11px;color:#78716c;">
              Mr Ben — Plateforme Officielle de Formations • <a href="' . $homeLinkHtml . '" style="color:#78716c;">' . htmlspecialchars($baseUrl, ENT_QUOTES, 'UTF-8') . '</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>';
}

function sendPurchaseConfirmationEmail($pdo, $orderId, array $orderData, $forceResend = false) {
    $clientEmail = strtolower(trim((string)($orderData['clientEmail'] ?? '')));
    if (
        $clientEmail === '' ||
        !filter_var($clientEmail, FILTER_VALIDATE_EMAIL) ||
        in_array($clientEmail, ['client@mrben.com', 'eleve@mrben.com'], true)
    ) {
        return ['sent' => false, 'alreadySent' => false, 'skipped' => 'invalid_email'];
    }

    // Vérifier si l'e-mail a déjà été envoyé pour cette commande (anti-doublon checkout + webhook)
    if (!$forceResend && !empty($orderId)) {
        try {
            $chk = $pdo->prepare("SELECT confirmation_email_sent FROM orders WHERE id = ? LIMIT 1");
            $chk->execute([$orderId]);
            $row = $chk->fetch();
            if ($row && !empty($row['confirmation_email_sent'])) {
                return ['sent' => false, 'alreadySent' => true];
            }
        } catch (Exception $e) {}
    }

    $itemTitle = (string)($orderData['itemTitle'] ?? getFormationTitleById($orderData['itemId'] ?? ''));
    $subject = "✅ Accès débloqué : {$itemTitle} — Mr Ben";
    $html = buildPurchaseConfirmationEmailHtml($orderData);

    // Mode test automatisé (ne pas envoyer de vrais e-mails pendant les tests locaux)
    if (getenv('MRBEN_SKIP_SMTP') === '1') {
        if (!empty($orderId)) {
            try {
                $pdo->prepare("UPDATE orders SET confirmation_email_sent = 1 WHERE id = ?")->execute([$orderId]);
            } catch (Exception $e) {}
        }
        return ['sent' => true, 'alreadySent' => false, 'simulated' => true];
    }

    try {
        $mailRes = sendSmtpMail($clientEmail, $subject, $html);
        if (!empty($mailRes['success'])) {
            if (!empty($orderId)) {
                try {
                    $pdo->prepare("UPDATE orders SET confirmation_email_sent = 1 WHERE id = ?")->execute([$orderId]);
                } catch (Exception $e) {}
            }
            return ['sent' => true, 'alreadySent' => false];
        }
        error_log("Echec envoi e-mail confirmation commande {$orderId} vers {$clientEmail}: " . ($mailRes['error'] ?? 'inconnu'));
        return ['sent' => false, 'alreadySent' => false, 'error' => $mailRes['error'] ?? 'mail_failed'];
    } catch (Throwable $e) {
        error_log("Exception envoi e-mail confirmation commande {$orderId}: " . $e->getMessage());
        return ['sent' => false, 'alreadySent' => false, 'error' => $e->getMessage()];
    }
}

function recordOrderIdempotent($pdo, array $params) {
    $id = trim((string)($params['id'] ?? ('ord_' . time())));
    $clientName = trim((string)($params['clientName'] ?? 'Client'));
    $clientEmail = strtolower(trim((string)($params['clientEmail'] ?? '')));
    $clientPhone = trim((string)($params['clientPhone'] ?? ''));
    $itemId = trim((string)($params['itemId'] ?? ''));
    $itemTitle = trim((string)($params['itemTitle'] ?? getFormationTitleById($itemId)));
    $amount = max(0, (int)($params['amount'] ?? 0));
    $code = trim((string)($params['code'] ?? ('MB-' . strtoupper(substr(md5(uniqid('', true)), 0, 8)))));
    $promoCode = !empty($params['promoCode']) ? strtoupper(trim((string)$params['promoCode'])) : null;
    $discountAmount = max(0, (int)($params['discountAmount'] ?? 0));
    $paymentMethod = trim((string)($params['paymentMethod'] ?? 'FedaPay Live'));
    $txId = trim((string)($params['transactionId'] ?? ''));
    $date = trim((string)($params['date'] ?? date('d/m/Y, H:i')));

    if ($clientEmail === '' || $itemId === '') {
        return ['success' => false, 'message' => 'Email et identifiant de formation requis.'];
    }

    $oneHourAgo = date('Y-m-d H:i:s', time() - 3600);
    $existing = null;

    // 1. Déduplication par ID ou transaction_id
    if ($txId !== '') {
        $stmt = $pdo->prepare("SELECT * FROM orders WHERE id = ? OR transaction_id = ? LIMIT 1");
        $stmt->execute([$id, $txId]);
        $existing = $stmt->fetch();
    } else {
        $stmt = $pdo->prepare("SELECT * FROM orders WHERE id = ? LIMIT 1");
        $stmt->execute([$id]);
        $existing = $stmt->fetch();
    }

    // 2. Déduplication temporelle (même élève + même formation dans la dernière heure, ex: checkout + webhook)
    if (!$existing) {
        $stmt = $pdo->prepare("SELECT * FROM orders WHERE LOWER(client_email) = ? AND item_id = ? AND created_at >= ? AND (status IS NULL OR UPPER(status) != 'BLOQUÉ') LIMIT 1");
        $stmt->execute([$clientEmail, $itemId, $oneHourAgo]);
        $existing = $stmt->fetch();
    }

    $insertIgnore = insertIgnorePrefix($pdo);

    if ($existing) {
        // Mettre à jour transaction_id s'il manquait encore
        if ($txId !== '' && empty($existing['transaction_id'])) {
            $upd = $pdo->prepare("UPDATE orders SET transaction_id = ? WHERE id = ?");
            $upd->execute([$txId, $existing['id']]);
        }
        $effectiveCode = $existing['code'] ?: $code;
        $effectiveTitle = $existing['item_title'] ?: $itemTitle;

        // S'assurer que le livre est bien débloqué
        $uStmt = $pdo->prepare("{$insertIgnore} INTO unlocked_books (email, book_id, book_title, code) VALUES (?, ?, ?, ?)");
        $uStmt->execute([$clientEmail, $itemId, $effectiveTitle, $effectiveCode]);

        // Si l'e-mail de confirmation n'avait pas encore été envoyé (ex: échec réseau temporaire), tenter une fois
        $mailStatus = ['sent' => false, 'alreadySent' => !empty($existing['confirmation_email_sent'])];
        if (empty($existing['confirmation_email_sent'])) {
            $mailStatus = sendPurchaseConfirmationEmail($pdo, $existing['id'], [
                'clientName' => $existing['client_name'] ?: $clientName,
                'clientEmail' => $clientEmail,
                'itemId' => $itemId,
                'itemTitle' => $effectiveTitle,
                'code' => $effectiveCode,
                'amount' => (int)($existing['amount'] ?? $amount),
                'date' => $existing['date'] ?: $date,
                'paymentMethod' => $existing['payment_method'] ?: $paymentMethod
            ]);
        }

        return [
            'success' => true,
            'duplicate' => true,
            'orderId' => $existing['id'],
            'code' => $effectiveCode,
            'emailSent' => !empty($mailStatus['sent']) || !empty($mailStatus['alreadySent'])
        ];
    }

    $insStmt = $pdo->prepare("INSERT INTO orders (
        id, client_name, client_email, client_phone, item_id, item_title, amount, code, promo_code, discount_amount, payment_method, status, date, transaction_id, confirmation_email_sent
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Actif', ?, ?, 0)");
    $insStmt->execute([
        $id, $clientName, $clientEmail, $clientPhone, $itemId, $itemTitle,
        $amount, $code, $promoCode, $discountAmount, $paymentMethod, $date, $txId
    ]);

    $uStmt = $pdo->prepare("{$insertIgnore} INTO unlocked_books (email, book_id, book_title, code) VALUES (?, ?, ?, ?)");
    $uStmt->execute([$clientEmail, $itemId, $itemTitle, $code]);

    $usrStmt = $pdo->prepare("{$insertIgnore} INTO users (id, email, name) VALUES (?, ?, ?)");
    $usrStmt->execute(['usr_' . time() . '_' . substr(md5($clientEmail), 0, 4), $clientEmail, $clientName]);

    if (!empty($promoCode)) {
        creditPromoterForOrder($pdo, $promoCode, $id, $txId, $itemId, $itemTitle, $clientEmail, $amount, $date);
    }

    // Envoi automatique de l'e-mail de confirmation avec le lien direct vers la formation
    $mailStatus = sendPurchaseConfirmationEmail($pdo, $id, [
        'clientName' => $clientName,
        'clientEmail' => $clientEmail,
        'itemId' => $itemId,
        'itemTitle' => $itemTitle,
        'code' => $code,
        'amount' => $amount,
        'date' => $date,
        'paymentMethod' => $paymentMethod
    ]);

    return [
        'success' => true,
        'duplicate' => false,
        'orderId' => $id,
        'code' => $code,
        'emailSent' => !empty($mailStatus['sent'])
    ];
}

if (!function_exists('getCountryNameByCode')) {
    function getCountryNameByCode($code) {
        $map = [
            'BJ' => 'Bénin',
            'CI' => "Côte d'Ivoire",
            'SN' => 'Sénégal',
            'TG' => 'Togo',
            'CM' => 'Cameroun',
            'FR' => 'France',
            'BF' => 'Burkina Faso',
            'ML' => 'Mali',
            'NE' => 'Niger',
            'GA' => 'Gabon',
            'CG' => 'Congo',
            'CD' => 'RD Congo',
            'GN' => 'Guinée',
            'TD' => 'Tchad',
            'BE' => 'Belgique',
            'CA' => 'Canada',
            'US' => 'États-Unis',
            'CH' => 'Suisse',
            'MA' => 'Maroc',
            'TN' => 'Tunisie',
            'DZ' => 'Algérie'
        ];
        return $map[strtoupper($code)] ?? $code;
    }
}

// =============================================================================
// ROUTEUR DES ACTIONS API
// =============================================================================

switch ($action) {
    case 'where_am_i':
        echo json_encode([
            'success' => true,
            'status' => 'ok',
            'time' => date('Y-m-d H:i:s')
        ]);
        exit();

    // -------------------------------------------------------------------------
    // 1. Synchronisation globale (données filtrées selon le niveau d'autorisation)
    // -------------------------------------------------------------------------
    case 'get_all':
        $email = strtolower(trim((string)($_GET['email'] ?? $inputData['email'] ?? '')));
        $isAdmin = isAdminAuthenticated($inputData);

        // Promoteurs : complets (sans mot de passe) pour Admin, uniquement publics pour visiteurs
        $stmt = $pdo->query("SELECT * FROM promoters ORDER BY created_at DESC");
        $rawPromoters = $stmt->fetchAll();
        $promoters = [];
        foreach ($rawPromoters as $p) {
            $promoters[] = $isAdmin ? formatPrivatePromoter($p) : formatPublicPromoter($p);
        }

        // Codes VIP bloqués (pour recouper les droits d'accès)
        $blockedStmt = $pdo->query("SELECT UPPER(code) FROM admin_codes WHERE status = 'BLOQUÉ'");
        $blockedCodes = array_flip($blockedStmt->fetchAll(PDO::FETCH_COLUMN) ?: []);

        // Codes Admin VIP : UNIQUEMENT pour l'administrateur authentifié
        $adminCodes = [];
        if ($isAdmin) {
            $stmt = $pdo->query("SELECT * FROM admin_codes ORDER BY id DESC");
            foreach ($stmt->fetchAll() as $c) {
                $adminCodes[] = formatAdminCodeRow($c);
            }
        }

        // Commandes : toutes pour Admin, ou uniquement celles de l'e-mail connecté
        $orders = [];
        if ($isAdmin) {
            $stmt = $pdo->query("SELECT * FROM orders ORDER BY created_at DESC");
            foreach ($stmt->fetchAll() as $o) {
                $orders[] = formatOrderRow($o);
            }
        } elseif (!empty($email)) {
            $stmt = $pdo->prepare("SELECT * FROM orders WHERE LOWER(client_email) = ? AND (status IS NULL OR UPPER(status) != 'BLOQUÉ') ORDER BY created_at DESC");
            $stmt->execute([$email]);
            foreach ($stmt->fetchAll() as $o) {
                $codeUpper = strtoupper(trim((string)($o['code'] ?? '')));
                if ($codeUpper !== '' && isset($blockedCodes[$codeUpper])) {
                    continue;
                }
                $orders[] = formatOrderRow($o);
            }
        }

        // Tarifs & Prix d'origine barrés
        $priceMap = getFormationPricesMap($pdo);

        // Formations débloquées pour l'e-mail connecté (en excluant les codes révoqués/bloqués)
        $unlocked = [];
        if (!empty($email)) {
            $stmt = $pdo->prepare("SELECT book_id, code FROM unlocked_books WHERE LOWER(email) = ?");
            $stmt->execute([$email]);
            $unlocked1 = [];
            foreach ($stmt->fetchAll() as $row) {
                $cUpper = strtoupper(trim((string)($row['code'] ?? '')));
                if ($cUpper !== '' && isset($blockedCodes[$cUpper])) {
                    continue;
                }
                $unlocked1[] = $row['book_id'];
            }

            $stmt2 = $pdo->prepare("SELECT item_id, code FROM orders WHERE LOWER(client_email) = ? AND (status IS NULL OR UPPER(status) != 'BLOQUÉ')");
            $stmt2->execute([$email]);
            $unlocked2 = [];
            foreach ($stmt2->fetchAll() as $row) {
                $cUpper = strtoupper(trim((string)($row['code'] ?? '')));
                if ($cUpper !== '' && isset($blockedCodes[$cUpper])) {
                    continue;
                }
                $unlocked2[] = $row['item_id'];
            }

            $stmt3 = $pdo->prepare("SELECT item_id FROM admin_codes WHERE LOWER(used_by) = ? AND status = 'UTILISÉ'");
            $stmt3->execute([$email]);
            $unlocked3 = $stmt3->fetchAll(PDO::FETCH_COLUMN) ?: [];

            $merged = array_values(array_unique(array_filter(array_merge($unlocked1, $unlocked2, $unlocked3))));
            $unlocked = $merged;

            // Assurer la persistance dans unlocked_books (compatible MySQL & SQLite)
            $insertIgnore = insertIgnorePrefix($pdo);
            foreach ($merged as $bId) {
                if (!in_array($bId, $unlocked1, true)) {
                    try {
                        $ins = $pdo->prepare("{$insertIgnore} INTO unlocked_books (email, book_id, book_title, code) VALUES (?, ?, ?, 'AUTO_SYNC')");
                        $ins->execute([$email, $bId, getFormationTitleById($bId)]);
                    } catch (Exception $e) {}
                }
            }
        }

        echo json_encode([
            'success' => true,
            'isAdmin' => $isAdmin,
            'promoters' => $promoters,
            'adminCodes' => $adminCodes,
            'orders' => $orders,
            'prices' => $priceMap['prices'],
            'originalPrices' => $priceMap['originalPrices'],
            'unlocked' => $unlocked
        ]);
        break;

    // -------------------------------------------------------------------------
    // 1b. Validation publique d'un code promo (lecture seule)
    // -------------------------------------------------------------------------
    case 'validate_promo':
        $code = strtoupper(trim((string)($_GET['code'] ?? $inputData['code'] ?? '')));
        $bookId = trim((string)($_GET['bookId'] ?? $inputData['bookId'] ?? 'livre-bd-storytelling'));

        if ($code === '') {
            echo json_encode(['valid' => false, 'message' => 'Veuillez saisir un code promo.']);
            exit();
        }

        $stmt = $pdo->prepare("SELECT * FROM promoters WHERE UPPER(code_promo) = ?");
        $stmt->execute([$code]);
        $p = $stmt->fetch();

        if (!$p) {
            echo json_encode(['valid' => false, 'message' => "Ce code promo n'existe pas."]);
            exit();
        }
        if (($p['status'] ?? 'ACTIF') === 'BLOQUÉ') {
            echo json_encode(['valid' => false, 'message' => 'Ce code promo a été désactivé.']);
            exit();
        }
        $targetBookId = $p['target_book_id'] ?? 'all';
        if (!empty($targetBookId) && $targetBookId !== 'all' && $targetBookId !== $bookId) {
            echo json_encode(['valid' => false, 'message' => "Ce code promo n'est pas valable pour cette formation."]);
            exit();
        }

        $priceMap = getFormationPricesMap($pdo);
        $basePrice = (int)($priceMap['prices'][$bookId] ?? ($bookId === 'livre-videos-ia' ? 3100 : 2500));
        $reductionPct = max(1, min(90, (int)($p['reduction_pct'] ?? 20)));
        $discountAmount = (int)round(($basePrice * $reductionPct) / 100);
        $finalPrice = max(0, $basePrice - $discountAmount);

        echo json_encode([
            'valid' => true,
            'promoter' => formatPublicPromoter($p),
            'originalPrice' => $basePrice,
            'reductionPct' => $reductionPct,
            'discountAmount' => $discountAmount,
            'finalPrice' => $finalPrice
        ]);
        break;

    // -------------------------------------------------------------------------
    // 2. Création d'un promoteur (Admin uniquement)
    // -------------------------------------------------------------------------
    case 'create_promoter':
        requireAdminAuth($inputData);

        $code = strtoupper(trim((string)($inputData['codePromo'] ?? '')));
        if ($code === '') {
            echo json_encode(['success' => false, 'message' => 'Code promo requis.']);
            exit();
        }

        $stmt = $pdo->prepare("SELECT id FROM promoters WHERE UPPER(code_promo) = ?");
        $stmt->execute([$code]);
        if ($stmt->fetch()) {
            echo json_encode(['success' => false, 'message' => "Le code promo \"$code\" existe déjà."]);
            exit();
        }

        $id = $inputData['id'] ?? ('prom_' . time() . '_' . substr(md5(uniqid('', true)), 0, 5));
        $nom = trim((string)($inputData['nom'] ?? ''));
        $prenom = trim((string)($inputData['prenom'] ?? ''));
        $whatsapp = trim((string)($inputData['whatsapp'] ?? ''));
        $targetBookId = $inputData['targetBookId'] ?? 'all';
        $reductionPct = max(1, min(90, (int)($inputData['reductionPct'] ?? 20)));
        $commissionPct = max(1, min(90, (int)($inputData['commissionPct'] ?? 50)));
        $createdAt = $inputData['createdAt'] ?? date('d/m/Y, H:i');

        $stmt = $pdo->prepare("INSERT INTO promoters (
            id, nom, prenom, code_promo, whatsapp, target_book_id, reduction_pct, commission_pct, status, sales_count, total_earned, sales_history, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'ACTIF', 0, 0, '[]', ?)");

        $stmt->execute([$id, $nom, $prenom, $code, $whatsapp, $targetBookId, $reductionPct, $commissionPct, $createdAt]);

        echo json_encode([
            'success' => true,
            'promoter' => [
                'id' => $id,
                'nom' => $nom,
                'prenom' => $prenom,
                'codePromo' => $code,
                'whatsapp' => $whatsapp,
                'payoutPhone' => $whatsapp,
                'email' => '',
                'targetBookId' => $targetBookId,
                'reductionPct' => $reductionPct,
                'commissionPct' => $commissionPct,
                'hasPassword' => false,
                'status' => 'ACTIF',
                'salesCount' => 0,
                'totalEarned' => 0,
                'salesHistory' => [],
                'createdAt' => $createdAt
            ]
        ]);
        break;

    // -------------------------------------------------------------------------
    // 2b. Mise à jour d'un promoteur (Admin uniquement)
    // -------------------------------------------------------------------------
    case 'update_promoter':
        requireAdminAuth($inputData);

        $id = trim((string)($inputData['promoterId'] ?? $inputData['id'] ?? ''));
        if ($id === '') {
            echo json_encode(['success' => false, 'message' => 'Identifiant du promoteur requis.']);
            exit();
        }

        $code = strtoupper(trim((string)($inputData['codePromo'] ?? '')));
        if ($code === '') {
            echo json_encode(['success' => false, 'message' => 'Le code promo ne peut pas être vide.']);
            exit();
        }

        $stmt = $pdo->prepare("SELECT id FROM promoters WHERE UPPER(code_promo) = ? AND id != ?");
        $stmt->execute([$code, $id]);
        if ($stmt->fetch()) {
            echo json_encode(['success' => false, 'message' => "Le code promo \"$code\" est déjà attribué à un autre partenaire."]);
            exit();
        }

        $stmt = $pdo->prepare("SELECT * FROM promoters WHERE id = ?");
        $stmt->execute([$id]);
        $existing = $stmt->fetch();
        if (!$existing) {
            echo json_encode(['success' => false, 'message' => 'Promoteur introuvable.']);
            exit();
        }

        $nom = isset($inputData['nom']) ? trim((string)$inputData['nom']) : ($existing['nom'] ?? '');
        $prenom = isset($inputData['prenom']) ? trim((string)$inputData['prenom']) : ($existing['prenom'] ?? '');
        $whatsapp = isset($inputData['whatsapp']) ? trim((string)$inputData['whatsapp']) : ($existing['whatsapp'] ?? '');
        $targetBookId = isset($inputData['targetBookId']) ? $inputData['targetBookId'] : ($existing['target_book_id'] ?? 'all');
        $reductionPct = max(1, min(90, (int)($inputData['reductionPct'] ?? $existing['reduction_pct'] ?? 20)));
        $commissionPct = max(1, min(90, (int)($inputData['commissionPct'] ?? $existing['commission_pct'] ?? 50)));

        $stmt = $pdo->prepare("UPDATE promoters SET
            nom = ?,
            prenom = ?,
            code_promo = ?,
            whatsapp = ?,
            target_book_id = ?,
            reduction_pct = ?,
            commission_pct = ?
            WHERE id = ?");
        $stmt->execute([$nom, $prenom, $code, $whatsapp, $targetBookId, $reductionPct, $commissionPct, $id]);

        $stmt = $pdo->prepare("SELECT * FROM promoters WHERE id = ?");
        $stmt->execute([$id]);
        $updated = $stmt->fetch();

        echo json_encode([
            'success' => true,
            'message' => 'Promoteur et code promo mis à jour avec succès.',
            'promoter' => $updated ? formatPrivatePromoter($updated) : null
        ]);
        break;

    // -------------------------------------------------------------------------
    // 3. Suppression d'un promoteur (Admin uniquement)
    // -------------------------------------------------------------------------
    case 'delete_promoter':
        requireAdminAuth($inputData);

        $id = trim((string)($inputData['promoterId'] ?? $inputData['id'] ?? ''));
        $stmt = $pdo->prepare("DELETE FROM promoters WHERE id = ?");
        $stmt->execute([$id]);
        echo json_encode(['success' => true]);
        break;

    // -------------------------------------------------------------------------
    // 4. Activer / Bloquer un promoteur (Admin uniquement)
    // -------------------------------------------------------------------------
    case 'toggle_promoter_status':
        requireAdminAuth($inputData);

        $id = trim((string)($inputData['promoterId'] ?? $inputData['id'] ?? ''));
        $stmt = $pdo->prepare("SELECT status FROM promoters WHERE id = ?");
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        if ($row) {
            $newStatus = ($row['status'] === 'ACTIF') ? 'BLOQUÉ' : 'ACTIF';
            $stmt = $pdo->prepare("UPDATE promoters SET status = ? WHERE id = ?");
            $stmt->execute([$newStatus, $id]);
            echo json_encode(['success' => true, 'newStatus' => $newStatus]);
        } else {
            echo json_encode(['success' => false, 'message' => 'Promoteur introuvable.']);
        }
        break;

    // -------------------------------------------------------------------------
    // 4a. Informations publiques d'identification d'un promoteur (sans données sensibles)
    // -------------------------------------------------------------------------
    case 'get_promoter_public':
        $promoterId = trim((string)($_GET['id'] ?? $inputData['promoterId'] ?? $inputData['id'] ?? ''));
        $codePromo = strtoupper(trim((string)($_GET['code'] ?? $_GET['promo'] ?? $inputData['codePromo'] ?? $inputData['code'] ?? '')));

        if ($promoterId === '' && $codePromo === '') {
            echo json_encode(['success' => false, 'message' => 'Code ou identifiant partenaire requis.']);
            exit();
        }

        $p = null;
        if ($promoterId !== '') {
            $stmt = $pdo->prepare("SELECT * FROM promoters WHERE id = ? LIMIT 1");
            $stmt->execute([$promoterId]);
            $p = $stmt->fetch();
        }
        if (!$p && $codePromo !== '') {
            $stmt = $pdo->prepare("SELECT * FROM promoters WHERE UPPER(code_promo) = ? LIMIT 1");
            $stmt->execute([$codePromo]);
            $p = $stmt->fetch();
        }

        if (!$p) {
            echo json_encode(['success' => false, 'message' => 'Compte promoteur introuvable.']);
            exit();
        }

        echo json_encode([
            'success' => true,
            'promoter' => formatPromoterAuthInfo($p)
        ]);
        break;

    // -------------------------------------------------------------------------
    // 4a-bis. Connexion sécurisée d'un promoteur (mot de passe vérifié côté serveur)
    // -------------------------------------------------------------------------
    case 'promoter_login':
        $promoterId = trim((string)($inputData['promoterId'] ?? $inputData['id'] ?? ''));
        $codePromo = strtoupper(trim((string)($inputData['codePromo'] ?? $inputData['code'] ?? '')));
        $password = trim((string)($inputData['password'] ?? ''));

        if (($promoterId === '' && $codePromo === '') || $password === '') {
            echo json_encode(['success' => false, 'message' => 'Identifiant et mot de passe requis.']);
            exit();
        }

        $stmt = $pdo->prepare("SELECT * FROM promoters WHERE id = ? OR UPPER(code_promo) = ? OR UPPER(code_promo) = ? LIMIT 1");
        $stmt->execute([$promoterId, strtoupper($promoterId), $codePromo]);
        $p = $stmt->fetch();

        if (!$p) {
            echo json_encode(['success' => false, 'message' => 'Compte promoteur introuvable.']);
            exit();
        }
        if (($p['status'] ?? 'ACTIF') === 'BLOQUÉ') {
            echo json_encode(['success' => false, 'message' => "Ce compte promoteur a été bloqué par l'administration."]);
            exit();
        }
        $storedPwd = trim((string)($p['password'] ?? ''));
        if ($storedPwd === '') {
            echo json_encode(['success' => false, 'needsSetup' => true, 'message' => "Vous devez d'abord créer votre mot de passe."]);
            exit();
        }
        if (!verifyPasswordCompatible($password, $storedPwd)) {
            echo json_encode(['success' => false, 'message' => 'Mot de passe incorrect.']);
            exit();
        }

        // Migration transparente vers password_hash si ancien mot de passe en clair
        if (isLegacyPlaintextPassword($storedPwd)) {
            try {
                $hashed = password_hash($password, PASSWORD_DEFAULT);
                $up = $pdo->prepare("UPDATE promoters SET password = ? WHERE id = ?");
                $up->execute([$hashed, $p['id']]);
            } catch (Exception $e) {}
        }

        $token = generateSignedToken('promoter', $p['id'], 2592000); // 30 jours
        echo json_encode([
            'success' => true,
            'promoterToken' => $token,
            'promoter' => formatPrivatePromoter($p)
        ]);
        break;

    // -------------------------------------------------------------------------
    // 4a-ter. Rafraîchissement authentifié de l'espace promoteur (gains & historique live)
    // -------------------------------------------------------------------------
    case 'get_promoter_me':
        $authPromoterId = getAuthenticatedPromoterId($inputData);
        if (!$authPromoterId) {
            http_response_code(401);
            echo json_encode(['success' => false, 'authRequired' => true, 'message' => 'Session promoteur expirée.']);
            exit();
        }

        $stmt = $pdo->prepare("SELECT * FROM promoters WHERE id = ? LIMIT 1");
        $stmt->execute([$authPromoterId]);
        $p = $stmt->fetch();

        if (!$p) {
            echo json_encode(['success' => false, 'message' => 'Compte promoteur introuvable.']);
            exit();
        }
        if (($p['status'] ?? 'ACTIF') === 'BLOQUÉ') {
            http_response_code(403);
            echo json_encode(['success' => false, 'blocked' => true, 'message' => "Ce compte promoteur est actuellement bloqué par l'administration."]);
            exit();
        }

        echo json_encode([
            'success' => true,
            'promoter' => formatPrivatePromoter($p)
        ]);
        break;

    // -------------------------------------------------------------------------
    // 4b. Définition initiale ou mise à jour sécurisée du mot de passe promoteur
    // -------------------------------------------------------------------------
    case 'set_promoter_password':
        $promoterId = trim((string)($inputData['promoterId'] ?? $inputData['id'] ?? ''));
        $codePromo = strtoupper(trim((string)($inputData['codePromo'] ?? $inputData['code'] ?? '')));
        $password = trim((string)($inputData['password'] ?? ''));
        $email = strtolower(trim((string)($inputData['email'] ?? '')));
        $payoutPhone = trim((string)($inputData['payoutPhone'] ?? $inputData['payout_phone'] ?? ''));

        if (($promoterId === '' && $codePromo === '') || $password === '') {
            echo json_encode(['success' => false, 'error' => 'Identifiant et mot de passe requis.']);
            exit();
        }
        if (strlen($password) < 4) {
            echo json_encode(['success' => false, 'error' => 'Le mot de passe doit comporter au moins 4 caractères.']);
            exit();
        }

        $stmt = $pdo->prepare("SELECT * FROM promoters WHERE id = ? OR UPPER(code_promo) = ? OR UPPER(code_promo) = ? LIMIT 1");
        $stmt->execute([$promoterId, strtoupper($promoterId), $codePromo]);
        $existing = $stmt->fetch();

        if (!$existing) {
            echo json_encode(['success' => false, 'error' => 'Compte promoteur introuvable.']);
            exit();
        }
        if (($existing['status'] ?? 'ACTIF') === 'BLOQUÉ' && !isAdminAuthenticated($inputData)) {
            echo json_encode(['success' => false, 'error' => "Ce compte promoteur est actuellement bloqué par l'administration."]);
            exit();
        }

        // Sécurité : autorisé uniquement si 1ère configuration (aucun mot de passe défini), OU promoteur authentifié, OU admin
        $hasExistingPassword = !empty(trim((string)($existing['password'] ?? '')));
        $authPromoterId = getAuthenticatedPromoterId($inputData);
        $isAuthorized = !$hasExistingPassword
            || isAdminAuthenticated($inputData)
            || ($authPromoterId !== null && $authPromoterId === $existing['id']);

        if (!$isAuthorized) {
            http_response_code(403);
            echo json_encode([
                'success' => false,
                'error' => "Ce compte possède déjà un mot de passe. Utilisez la connexion ou la récupération officielle."
            ]);
            exit();
        }

        $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
        $now = date('d/m/Y, H:i');

        $stmt = $pdo->prepare("UPDATE promoters SET
            password = ?,
            password_set_at = ?,
            email = CASE WHEN ? != '' THEN ? ELSE email END,
            payout_phone = CASE WHEN ? != '' THEN ? ELSE payout_phone END,
            whatsapp = CASE WHEN ? != '' THEN ? ELSE whatsapp END,
            reset_code = NULL,
            reset_code_expires_at = NULL
            WHERE id = ?");
        $stmt->execute([
            $hashedPassword,
            $now,
            $email, $email,
            $payoutPhone, $payoutPhone,
            $payoutPhone, $payoutPhone,
            $existing['id']
        ]);

        $stmt = $pdo->prepare("SELECT * FROM promoters WHERE id = ?");
        $stmt->execute([$existing['id']]);
        $p = $stmt->fetch();

        $token = generateSignedToken('promoter', $existing['id'], 2592000);
        echo json_encode([
            'success' => true,
            'promoterToken' => $token,
            'promoter' => $p ? formatPrivatePromoter($p) : null
        ]);
        exit();

    // Réinitialisation ou modification du mot de passe d'un promoteur par l'administrateur
    case 'admin_reset_promoter_password':
        requireAdminAuth($inputData);

        $promoterId = trim((string)($inputData['promoterId'] ?? $inputData['id'] ?? ''));
        $codePromo = strtoupper(trim((string)($inputData['codePromo'] ?? $inputData['code'] ?? '')));
        $newPassword = trim((string)($inputData['password'] ?? ''));
        if ($promoterId === '' && $codePromo === '') {
            echo json_encode(['success' => false, 'error' => 'Identifiant promoteur requis.']);
            exit();
        }
        if ($newPassword === '') {
            $stmt = $pdo->prepare("UPDATE promoters SET password = '', password_set_at = NULL, reset_code = NULL, reset_code_expires_at = NULL WHERE id = ? OR UPPER(code_promo) = ? OR UPPER(code_promo) = ?");
            $stmt->execute([$promoterId, strtoupper($promoterId), $codePromo]);
        } else {
            if (strlen($newPassword) < 4) {
                echo json_encode(['success' => false, 'error' => 'Le mot de passe doit comporter au moins 4 caractères.']);
                exit();
            }
            $now = date('d/m/Y, H:i');
            $hashed = password_hash($newPassword, PASSWORD_DEFAULT);
            $stmt = $pdo->prepare("UPDATE promoters SET password = ?, password_set_at = ?, reset_code = NULL, reset_code_expires_at = NULL WHERE id = ? OR UPPER(code_promo) = ? OR UPPER(code_promo) = ?");
            $stmt->execute([$hashed, $now, $promoterId, strtoupper($promoterId), $codePromo]);
        }
        echo json_encode(['success' => true]);
        exit();

    // -------------------------------------------------------------------------
    // 4c. Mise à jour profil de retrait (Promoteur authentifié ou Admin)
    // -------------------------------------------------------------------------
    case 'update_promoter_profile':
        $promoterId = trim((string)($inputData['promoterId'] ?? $inputData['id'] ?? ''));
        $codePromo = strtoupper(trim((string)($inputData['codePromo'] ?? $inputData['code'] ?? '')));
        $email = strtolower(trim((string)($inputData['email'] ?? '')));
        $payoutPhone = trim((string)($inputData['payoutPhone'] ?? $inputData['payout_phone'] ?? ''));

        if ($promoterId === '' && $codePromo === '') {
            echo json_encode(['success' => false, 'error' => 'Identifiant requis.']);
            exit();
        }

        $stmt = $pdo->prepare("SELECT * FROM promoters WHERE id = ? OR UPPER(code_promo) = ? OR UPPER(code_promo) = ? LIMIT 1");
        $stmt->execute([$promoterId, strtoupper($promoterId), $codePromo]);
        $existing = $stmt->fetch();
        if (!$existing) {
            echo json_encode(['success' => false, 'error' => 'Compte promoteur introuvable.']);
            exit();
        }

        $authPromoterId = getAuthenticatedPromoterId($inputData);
        if (!isAdminAuthenticated($inputData) && $authPromoterId !== $existing['id']) {
            http_response_code(401);
            echo json_encode(['success' => false, 'authRequired' => true, 'error' => 'Authentification requise.']);
            exit();
        }

        $stmt = $pdo->prepare("UPDATE promoters SET
            email = CASE WHEN ? != '' THEN ? ELSE email END,
            payout_phone = CASE WHEN ? != '' THEN ? ELSE payout_phone END,
            whatsapp = CASE WHEN ? != '' THEN ? ELSE whatsapp END
            WHERE id = ?");
        $stmt->execute([$email, $email, $payoutPhone, $payoutPhone, $payoutPhone, $payoutPhone, $existing['id']]);

        echo json_encode(['success' => true]);
        exit();

    // -------------------------------------------------------------------------
    // 4d. Identification et récupération directe d'un promoteur via Google OAuth vérifié
    // -------------------------------------------------------------------------
    case 'find_promoter_by_google':
        $accessToken = trim((string)($inputData['accessToken'] ?? ''));
        $codePromo = strtoupper(trim((string)($inputData['codePromo'] ?? $inputData['promo'] ?? '')));

        if ($accessToken === '') {
            echo json_encode(['success' => false, 'error' => 'Jeton de vérification Google requis.']);
            exit();
        }

        // Vérification réelle du jeton auprès des serveurs officiels Google
        $email = verifyGoogleAccessToken($accessToken);
        if (empty($email)) {
            echo json_encode(['success' => false, 'error' => "Impossible de vérifier votre session Google. Veuillez réessayer."]);
            exit();
        }

        $p = null;
        if ($codePromo !== '') {
            $stmt = $pdo->prepare("SELECT * FROM promoters WHERE UPPER(code_promo) = ? LIMIT 1");
            $stmt->execute([$codePromo]);
            $candidate = $stmt->fetch();
            if ($candidate) {
                $candidateEmail = strtolower(trim((string)($candidate['email'] ?? '')));
                if ($candidateEmail === $email) {
                    $p = $candidate;
                } elseif ($candidateEmail === '' && empty(trim((string)($candidate['password'] ?? '')))) {
                    // Première association uniquement si le compte n'avait ni email ni mot de passe
                    $up = $pdo->prepare("UPDATE promoters SET email = ? WHERE id = ?");
                    $up->execute([$email, $candidate['id']]);
                    $candidate['email'] = $email;
                    $p = $candidate;
                }
            }
        }

        if (!$p) {
            $stmt = $pdo->prepare("SELECT * FROM promoters WHERE LOWER(email) = ? LIMIT 1");
            $stmt->execute([$email]);
            $p = $stmt->fetch();
        }

        if (!$p) {
            echo json_encode([
                'success' => false,
                'error' => "Ce compte Google ({$email}) n'est associé à aucun compte promoteur officiel."
            ]);
            exit();
        }

        if (($p['status'] ?? 'ACTIF') === 'BLOQUÉ') {
            echo json_encode([
                'success' => false,
                'error' => "Ce compte promoteur est actuellement bloqué par l'administration."
            ]);
            exit();
        }

        $token = generateSignedToken('promoter', $p['id'], 2592000);
        echo json_encode([
            'success' => true,
            'promoterToken' => $token,
            'promoter' => formatPrivatePromoter($p)
        ]);
        exit();

    // -------------------------------------------------------------------------
    // 4e. Envoi d'un code de confirmation par e-mail au Gmail du promoteur
    // -------------------------------------------------------------------------
    case 'send_promoter_reset_code':
        $promoterId = trim((string)($inputData['promoterId'] ?? $inputData['id'] ?? ''));
        $promoCode = strtoupper(trim((string)($inputData['codePromo'] ?? $inputData['promo'] ?? '')));
        $email = strtolower(trim((string)($inputData['email'] ?? '')));

        $promoter = null;
        if ($promoterId !== '') {
            $stmt = $pdo->prepare("SELECT * FROM promoters WHERE id = ? LIMIT 1");
            $stmt->execute([$promoterId]);
            $promoter = $stmt->fetch();
        }
        if (!$promoter && $promoCode !== '') {
            $stmt = $pdo->prepare("SELECT * FROM promoters WHERE UPPER(code_promo) = ? LIMIT 1");
            $stmt->execute([$promoCode]);
            $promoter = $stmt->fetch();
        }
        if (!$promoter && $email !== '') {
            $stmt = $pdo->prepare("SELECT * FROM promoters WHERE LOWER(email) = ? LIMIT 1");
            $stmt->execute([$email]);
            $promoter = $stmt->fetch();
        }

        if (!$promoter) {
            echo json_encode(['success' => false, 'error' => 'Compte promoteur introuvable.']);
            exit();
        }
        if (($promoter['status'] ?? 'ACTIF') === 'BLOQUÉ') {
            echo json_encode(['success' => false, 'error' => "Ce compte promoteur est actuellement bloqué par l'administration."]);
            exit();
        }

        $targetEmail = strtolower(trim((string)($promoter['email'] ?? '')));
        if ($targetEmail === '' || !filter_var($targetEmail, FILTER_VALIDATE_EMAIL)) {
            echo json_encode([
                'success' => false,
                'error' => "Aucune adresse Gmail n'est enregistrée pour ce promoteur. Veuillez contacter Mr Ben."
            ]);
            exit();
        }

        $code = strval(random_int(100000, 999999));
        $expiresAt = date('Y-m-d H:i:s', strtotime('+15 minutes'));

        $stmt = $pdo->prepare("UPDATE promoters SET reset_code = ?, reset_code_expires_at = ? WHERE id = ?");
        $stmt->execute([$code, $expiresAt, $promoter['id']]);

        $prenom = htmlspecialchars($promoter['prenom'] ?: 'Partenaire', ENT_QUOTES, 'UTF-8');
        $subject = "Mr Ben — Code de confirmation : {$code}";

        $htmlMessage = '
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Code de confirmation</title>
        </head>
        <body style="margin:0;padding:24px;background-color:#0b0f19;font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Helvetica,Arial,sans-serif;color:#f8fafc;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:500px;margin:0 auto;background:#131c31;border-radius:12px;border:1px solid rgba(255,255,255,0.08);overflow:hidden;">
            <tr>
              <td style="padding:28px 24px 20px;text-align:center;background:linear-gradient(180deg, rgba(99,102,241,0.15) 0%, transparent 100%);">
                <div style="display:inline-block;width:44px;height:44px;line-height:44px;border-radius:10px;background:linear-gradient(135deg,#6366f1,#4f46e5);color:#ffffff;font-weight:bold;font-size:18px;margin-bottom:12px;">MB</div>
                <h1 style="margin:0;font-size:20px;color:#ffffff;font-weight:700;">Code de Récupération</h1>
                <p style="margin:6px 0 0;font-size:13px;color:#94a3b8;">Espace Partenaire Promoteur Mr Ben</p>
              </td>
            </tr>
            <tr>
              <td style="padding:10px 28px 24px;">
                <p style="font-size:14px;color:#cbd5e1;line-height:1.5;margin:0 0 16px;">
                  Bonjour <strong>' . $prenom . '</strong>,
                </p>
                <p style="font-size:14px;color:#cbd5e1;line-height:1.5;margin:0 0 20px;">
                  Vous avez demandé la réinitialisation de votre mot de passe secret. Voici votre code de confirmation personnel :
                </p>
                <div style="background:#0a0f1d;border:2px dashed #6366f1;border-radius:10px;padding:18px;text-align:center;margin:20px 0;">
                  <span style="font-size:34px;font-weight:800;letter-spacing:8px;color:#ffffff;font-family:monospace;">' . $code . '</span>
                  <div style="font-size:12px;color:#818cf8;margin-top:6px;font-weight:500;">Valable 15 minutes</div>
                </div>
                <p style="font-size:13px;color:#94a3b8;line-height:1.5;margin:20px 0 0;">
                  Copiez ou saisissez ce code directement sur l\'application pour définir votre nouveau mot de passe.
                </p>
                <p style="font-size:12px;color:#64748b;line-height:1.4;margin:16px 0 0;padding-top:16px;border-top:1px solid rgba(255,255,255,0.06);">
                  Si vous n\'êtes pas à l\'origine de cette demande, vous pouvez ignorer cet e-mail. Votre compte reste parfaitement protégé.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:16px 24px;background:#0d1424;text-align:center;font-size:11px;color:#64748b;">
                © ' . date('Y') . ' Formations Mr Ben • Tous droits réservés
              </td>
            </tr>
          </table>
        </body>
        </html>';

        $mailRes = sendSmtpMail($targetEmail, $subject, $htmlMessage);
        if (empty($mailRes['success'])) {
            $errDetail = $mailRes['error'] ?? "Impossible d'acheminer le courriel.";
            echo json_encode([
                'success' => false,
                'error' => "Échec de l'envoi du code par e-mail : {$errDetail}"
            ]);
            exit();
        }

        echo json_encode([
            'success' => true,
            'message' => 'Un code de confirmation a été envoyé sur votre adresse Gmail.',
            'maskedEmail' => maskEmailAddress($targetEmail),
            'mailSent' => true
        ]);
        exit();

    // Test SMTP (Admin uniquement)
    case 'test_smtp':
        requireAdminAuth($inputData);

        $to = trim((string)($inputData['to'] ?? $_GET['to'] ?? ''));
        if ($to === '' || !filter_var($to, FILTER_VALIDATE_EMAIL)) {
            echo json_encode(['success' => false, 'error' => "Veuillez fournir une adresse email valide dans 'to'."]);
            exit();
        }
        $testSubject = "Mr Ben — Test de configuration SMTP";
        $testMsg = "<h1>Test SMTP Réussi !</h1><p>Votre serveur SMTP Mr Ben fonctionne parfaitement.</p>";
        echo json_encode(sendSmtpMail($to, $testSubject, $testMsg));
        exit();

    // -------------------------------------------------------------------------
    // 4f. Vérification du code reçu par e-mail et mise à jour du mot de passe
    // -------------------------------------------------------------------------
    case 'verify_promoter_reset_code':
        $promoterId = trim((string)($inputData['promoterId'] ?? $inputData['id'] ?? ''));
        $code = trim((string)($inputData['code'] ?? ''));
        $newPassword = trim((string)($inputData['newPassword'] ?? $inputData['password'] ?? ''));

        if ($promoterId === '' || $code === '' || $newPassword === '') {
            echo json_encode(['success' => false, 'error' => 'Veuillez saisir le code et votre nouveau mot de passe.']);
            exit();
        }
        if (strlen($newPassword) < 4) {
            echo json_encode(['success' => false, 'error' => 'Le mot de passe doit comporter au moins 4 caractères.']);
            exit();
        }

        $stmt = $pdo->prepare("SELECT * FROM promoters WHERE id = ? LIMIT 1");
        $stmt->execute([$promoterId]);
        $promoter = $stmt->fetch();

        if (!$promoter) {
            echo json_encode(['success' => false, 'error' => 'Compte promoteur introuvable.']);
            exit();
        }
        if (($promoter['status'] ?? 'ACTIF') === 'BLOQUÉ') {
            echo json_encode(['success' => false, 'error' => "Ce compte promoteur est actuellement bloqué par l'administration."]);
            exit();
        }

        $savedCode = trim((string)($promoter['reset_code'] ?? ''));
        $expiresAt = $promoter['reset_code_expires_at'] ?? '';

        if ($savedCode === '' || !hash_equals($savedCode, $code)) {
            echo json_encode(['success' => false, 'error' => 'Code de confirmation incorrect. Vérifiez vos e-mails.']);
            exit();
        }
        if (!empty($expiresAt) && strtotime($expiresAt) < time()) {
            echo json_encode(['success' => false, 'error' => 'Ce code a expiré (plus de 15 min). Veuillez en demander un nouveau.']);
            exit();
        }

        $now = date('d/m/Y, H:i');
        $hashed = password_hash($newPassword, PASSWORD_DEFAULT);
        $stmt = $pdo->prepare("UPDATE promoters SET password = ?, password_set_at = ?, reset_code = NULL, reset_code_expires_at = NULL WHERE id = ?");
        $stmt->execute([$hashed, $now, $promoterId]);

        $stmt = $pdo->prepare("SELECT * FROM promoters WHERE id = ?");
        $stmt->execute([$promoterId]);
        $p = $stmt->fetch();

        $token = generateSignedToken('promoter', $promoterId, 2592000);
        echo json_encode([
            'success' => true,
            'message' => 'Mot de passe mis à jour avec succès !',
            'promoterToken' => $token,
            'promoter' => $p ? formatPrivatePromoter($p) : null
        ]);
        exit();

    // -------------------------------------------------------------------------
    // 5. Création d'un code d'accès gratuit VIP par Mr Ben (Admin uniquement)
    // -------------------------------------------------------------------------
    case 'create_admin_code':
        requireAdminAuth($inputData);

        $code = strtoupper(trim((string)($inputData['code'] ?? '')));
        $itemId = trim((string)($inputData['itemId'] ?? 'livre-bd-storytelling'));
        $itemTitle = trim((string)($inputData['itemTitle'] ?? getFormationTitleById($itemId)));
        $recipientName = trim((string)($inputData['recipientName'] ?? 'Bénéficiaire Privilégié'));
        $id = $inputData['id'] ?? ('code-' . time());
        $createdAt = $inputData['createdAt'] ?? date('d/m/Y, H:i');

        if ($code === '') {
            echo json_encode(['success' => false, 'message' => 'Code requis.']);
            exit();
        }

        $stmt = $pdo->prepare("INSERT INTO admin_codes (
            id, code, item_id, item_title, recipient_name, status, created_at
        ) VALUES (?, ?, ?, ?, ?, 'DISPONIBLE', ?)");
        $stmt->execute([$id, $code, $itemId, $itemTitle, $recipientName, $createdAt]);

        echo json_encode([
            'success' => true,
            'code' => [
                'id' => $id,
                'code' => $code,
                'itemId' => $itemId,
                'itemTitle' => $itemTitle,
                'recipientName' => $recipientName,
                'status' => 'DISPONIBLE',
                'createdAt' => $createdAt
            ]
        ]);
        break;

    // -------------------------------------------------------------------------
    // 6. Bloquer / Débloquer / Supprimer un code VIP (Admin uniquement)
    // -------------------------------------------------------------------------
    case 'block_admin_code':
        requireAdminAuth($inputData);

        $codeId = trim((string)($inputData['codeId'] ?? $inputData['id'] ?? ''));
        $stmt = $pdo->prepare("SELECT * FROM admin_codes WHERE id = ? OR UPPER(code) = UPPER(?) LIMIT 1");
        $stmt->execute([$codeId, $codeId]);
        $codeRow = $stmt->fetch();

        if (!$codeRow) {
            echo json_encode(['success' => false, 'message' => 'Code introuvable.']);
            exit();
        }

        $blockedAt = date('d/m/Y, H:i');
        $pdo->prepare("UPDATE admin_codes SET status = 'BLOQUÉ', blocked_at = ? WHERE id = ?")
            ->execute([$blockedAt, $codeRow['id']]);

        // Révoquer la commande et le déblocage sur le serveur !
        $pdo->prepare("UPDATE orders SET status = 'BLOQUÉ' WHERE UPPER(code) = UPPER(?)")
            ->execute([$codeRow['code']]);

        $pdo->prepare("DELETE FROM unlocked_books WHERE UPPER(code) = UPPER(?)")
            ->execute([$codeRow['code']]);

        // Si une entrée AUTO_SYNC existait pour cet élève et qu'il n'a aucune autre commande active, la nettoyer aussi
        if (!empty($codeRow['used_by'])) {
            $usedEmail = strtolower(trim((string)$codeRow['used_by']));
            $otherOrder = $pdo->prepare("SELECT id FROM orders WHERE LOWER(client_email) = ? AND item_id = ? AND (status IS NULL OR UPPER(status) != 'BLOQUÉ') LIMIT 1");
            $otherOrder->execute([$usedEmail, $codeRow['item_id']]);
            if (!$otherOrder->fetch()) {
                $pdo->prepare("DELETE FROM unlocked_books WHERE LOWER(email) = ? AND book_id = ?")
                    ->execute([$usedEmail, $codeRow['item_id']]);
            }
        }

        echo json_encode(['success' => true]);
        break;

    case 'unblock_admin_code':
        requireAdminAuth($inputData);

        $codeId = trim((string)($inputData['codeId'] ?? $inputData['id'] ?? ''));
        $stmt = $pdo->prepare("SELECT * FROM admin_codes WHERE id = ? OR UPPER(code) = UPPER(?) LIMIT 1");
        $stmt->execute([$codeId, $codeId]);
        $codeRow = $stmt->fetch();

        if (!$codeRow) {
            echo json_encode(['success' => false, 'message' => 'Code introuvable.']);
            exit();
        }

        $hasUser = !empty(trim((string)($codeRow['used_by'] ?? '')));
        $restoredStatus = $hasUser ? 'UTILISÉ' : 'DISPONIBLE';
        $pdo->prepare("UPDATE admin_codes SET status = ?, blocked_at = NULL WHERE id = ?")
            ->execute([$restoredStatus, $codeRow['id']]);

        if ($hasUser) {
            $usedEmail = strtolower(trim((string)$codeRow['used_by']));
            $pdo->prepare("UPDATE orders SET status = 'Actif' WHERE UPPER(code) = UPPER(?)")
                ->execute([$codeRow['code']]);

            $insertIgnore = insertIgnorePrefix($pdo);
            $pdo->prepare("{$insertIgnore} INTO unlocked_books (email, book_id, book_title, code) VALUES (?, ?, ?, ?)")
                ->execute([$usedEmail, $codeRow['item_id'], $codeRow['item_title'] ?: getFormationTitleById($codeRow['item_id']), $codeRow['code']]);
        }

        echo json_encode(['success' => true]);
        break;

    case 'delete_admin_code':
        requireAdminAuth($inputData);

        $codeId = trim((string)($inputData['codeId'] ?? $inputData['id'] ?? ''));
        $stmt = $pdo->prepare("SELECT * FROM admin_codes WHERE id = ? OR UPPER(code) = UPPER(?) LIMIT 1");
        $stmt->execute([$codeId, $codeId]);
        $codeRow = $stmt->fetch();

        if ($codeRow && ($codeRow['status'] ?? '') === 'UTILISÉ') {
            echo json_encode([
                'success' => false,
                'message' => "Ce code est actuellement activé par un élève. Veuillez d'abord le bloquer avant de le supprimer."
            ]);
            exit();
        }

        $stmt = $pdo->prepare("DELETE FROM admin_codes WHERE id = ? OR UPPER(code) = UPPER(?)");
        $stmt->execute([$codeId, $codeId]);
        echo json_encode(['success' => true]);
        break;

    // -------------------------------------------------------------------------
    // 7. Utilisation / Validation d'un code d'accès VIP ou code commande par un élève
    // -------------------------------------------------------------------------
    case 'redeem_admin_code':
        $code = strtoupper(trim((string)($inputData['code'] ?? '')));
        $email = strtolower(trim((string)($inputData['email'] ?? '')));
        $bookId = trim((string)($inputData['bookId'] ?? ''));

        if ($code === '') {
            echo json_encode(['success' => false, 'message' => "Veuillez entrer un code d'accès."]);
            exit();
        }

        // Recherche insensible aux tirets pour plus de confort sur mobile
        $normalizedInput = preg_replace('/[^A-Z0-9]/', '', $code);
        $stmt = $pdo->prepare("SELECT * FROM admin_codes WHERE UPPER(code) = ? LIMIT 1");
        $stmt->execute([$code]);
        $codeRow = $stmt->fetch();

        if (!$codeRow && $normalizedInput !== '') {
            $allStmt = $pdo->query("SELECT * FROM admin_codes");
            foreach ($allStmt->fetchAll() as $candidate) {
                if (preg_replace('/[^A-Z0-9]/', '', strtoupper($candidate['code'])) === $normalizedInput) {
                    $codeRow = $candidate;
                    break;
                }
            }
        }

        $insertIgnore = insertIgnorePrefix($pdo);

        if ($codeRow) {
            if ($codeRow['status'] === 'BLOQUÉ') {
                echo json_encode(['success' => false, 'message' => "Ce code d'accès a été révoqué par l'administration."]);
                exit();
            }

            // Vérification stricte de la formation ciblée
            if ($bookId !== '' && $codeRow['item_id'] !== 'pack-duo-mr-ben' && $codeRow['item_id'] !== $bookId) {
                $targetLabel = $codeRow['item_title'] ?: getFormationTitleById($codeRow['item_id']);
                echo json_encode([
                    'success' => false,
                    'message' => "Ce code est strictement réservé à la formation \"{$targetLabel}\". Il ne peut pas débloquer ce livre."
                ]);
                exit();
            }

            $effectiveEmail = $email !== '' ? $email : strtolower(trim((string)($codeRow['used_by'] ?? '')));

            if ($codeRow['status'] === 'UTILISÉ') {
                $usedByLower = strtolower(trim((string)($codeRow['used_by'] ?? '')));
                if ($effectiveEmail === '' || $usedByLower !== $effectiveEmail) {
                    echo json_encode(['success' => false, 'message' => 'Ce code a déjà été utilisé par un autre compte et n\'est plus valable.']);
                    exit();
                }

                // Déjà activé par le MÊME compte : réassurer l'accès sans dupliquer la commande !
                $targetId = $codeRow['item_id'] ?: $bookId;
                $targetTitle = $codeRow['item_title'] ?: getFormationTitleById($targetId);
                $pdo->prepare("{$insertIgnore} INTO unlocked_books (email, book_id, book_title, code) VALUES (?, ?, ?, ?)")
                    ->execute([$effectiveEmail, $targetId, $targetTitle, $codeRow['code']]);

                echo json_encode([
                    'success' => true,
                    'alreadyUnlocked' => true,
                    'bookId' => $targetId,
                    'bookTitle' => $targetTitle,
                    'order' => [
                        'itemId' => $targetId,
                        'itemTitle' => $targetTitle,
                        'code' => $codeRow['code'],
                        'clientEmail' => $effectiveEmail,
                        'amount' => 0,
                        'status' => 'Actif'
                    ]
                ]);
                exit();
            }

            if ($effectiveEmail === '') {
                echo json_encode(['success' => false, 'message' => 'Veuillez connecter votre compte Google avant d\'activer ce code.']);
                exit();
            }

            $usedAt = date('d/m/Y, H:i');
            $pdo->prepare("UPDATE admin_codes SET status = 'UTILISÉ', used_by = ?, used_at = ? WHERE id = ?")
                ->execute([$effectiveEmail, $usedAt, $codeRow['id']]);

            $targetId = $codeRow['item_id'] ?: $bookId;
            $targetTitle = $codeRow['item_title'] ?: getFormationTitleById($targetId);

            $pdo->prepare("{$insertIgnore} INTO users (id, email, name) VALUES (?, ?, ?)")
                ->execute(['usr_' . time() . '_' . substr(md5($effectiveEmail), 0, 4), $effectiveEmail, explode('@', $effectiveEmail)[0]]);

            $pdo->prepare("{$insertIgnore} INTO unlocked_books (email, book_id, book_title, code) VALUES (?, ?, ?, ?)")
                ->execute([$effectiveEmail, $targetId, $targetTitle, $codeRow['code']]);

            $orderId = 'ord_' . time() . '_' . substr(md5(uniqid('', true)), 0, 4);
            $pdo->prepare("INSERT INTO orders (
                id, client_name, client_email, item_id, item_title, amount, code, payment_method, status, date, confirmation_email_sent
            ) VALUES (?, ?, ?, ?, ?, 0, ?, 'Code VIP Offert', 'Actif', ?, 0)")
                ->execute([$orderId, explode('@', $effectiveEmail)[0], $effectiveEmail, $targetId, $targetTitle, $codeRow['code'], $usedAt]);

            $vipMailStatus = sendPurchaseConfirmationEmail($pdo, $orderId, [
                'clientName' => explode('@', $effectiveEmail)[0],
                'clientEmail' => $effectiveEmail,
                'itemId' => $targetId,
                'itemTitle' => $targetTitle,
                'code' => $codeRow['code'],
                'amount' => 0,
                'date' => $usedAt,
                'paymentMethod' => 'Code VIP Offert'
            ]);

            echo json_encode([
                'success' => true,
                'bookId' => $targetId,
                'bookTitle' => $targetTitle,
                'emailSent' => !empty($vipMailStatus['sent']),
                'order' => [
                    'id' => $orderId,
                    'clientName' => explode('@', $effectiveEmail)[0],
                    'clientEmail' => $effectiveEmail,
                    'itemId' => $targetId,
                    'itemTitle' => $targetTitle,
                    'amount' => 0,
                    'code' => $codeRow['code'],
                    'paymentMethod' => 'Code VIP Offert',
                    'status' => 'Actif',
                    'date' => $usedAt
                ]
            ]);
            exit();
        }

        // Sinon, vérifier s'il s'agit d'un code issu d'une commande déjà payée (réactivation sur nouvel appareil)
        $ordStmt = $pdo->prepare("SELECT * FROM orders WHERE UPPER(code) = ? AND (status IS NULL OR UPPER(status) != 'BLOQUÉ') LIMIT 1");
        $ordStmt->execute([$code]);
        $ordRow = $ordStmt->fetch();

        if ($ordRow) {
            if ($bookId !== '' && $ordRow['item_id'] !== 'pack-duo-mr-ben' && $ordRow['item_id'] !== $bookId) {
                echo json_encode([
                    'success' => false,
                    'message' => "Ce code correspond à la formation \"{$ordRow['item_title']}\"."
                ]);
                exit();
            }

            $ownerEmail = $email !== '' ? $email : strtolower(trim((string)$ordRow['client_email']));
            if ($ownerEmail !== '') {
                $pdo->prepare("{$insertIgnore} INTO unlocked_books (email, book_id, book_title, code) VALUES (?, ?, ?, ?)")
                    ->execute([$ownerEmail, $ordRow['item_id'], $ordRow['item_title'], $ordRow['code']]);
            }

            echo json_encode([
                'success' => true,
                'bookId' => $ordRow['item_id'],
                'bookTitle' => $ordRow['item_title'],
                'order' => formatOrderRow($ordRow)
            ]);
            exit();
        }

        echo json_encode(['success' => false, 'message' => "Code d'accès introuvable ou incorrect."]);
        break;

    // -------------------------------------------------------------------------
    // 8. Enregistrement idempotent d'une commande réussie (FedaPay Live / Admin)
    // -------------------------------------------------------------------------
    case 'create_order':
        $clientEmail = strtolower(trim((string)($inputData['clientEmail'] ?? '')));
        $itemId = trim((string)($inputData['itemId'] ?? ''));
        $amount = max(0, (int)($inputData['amount'] ?? 0));
        $txId = trim((string)($inputData['transactionId'] ?? ''));
        $isAdmin = isAdminAuthenticated($inputData);

        if ($clientEmail === '' || $itemId === '') {
            echo json_encode(['success' => false, 'message' => 'Informations de commande incomplètes.']);
            exit();
        }

        // Sécurité : empêcher la création gratuite arbitraire sans droit Admin
        if ($amount <= 0 && !$isAdmin) {
            http_response_code(403);
            echo json_encode(['success' => false, 'message' => 'Utilisez un code VIP officiel pour un accès gratuit.']);
            exit();
        }

        // Vérification côté serveur FedaPay si un transactionId est fourni
        if ($txId !== '' && !$isAdmin) {
            $fpCheck = verifyFedaPayTransaction($txId);
            if ($fpCheck['rejected']) {
                http_response_code(402);
                echo json_encode(['success' => false, 'message' => "La transaction FedaPay n'a pas été approuvée."]);
                exit();
            }
            if ($fpCheck['approved'] && $fpCheck['amount'] !== null && $fpCheck['amount'] > 0) {
                $amount = $fpCheck['amount'];
            }
        }

        $result = recordOrderIdempotent($pdo, [
            'id' => $inputData['id'] ?? ('ord_' . time() . '_' . substr(md5(uniqid('', true)), 0, 4)),
            'clientName' => $inputData['clientName'] ?? explode('@', $clientEmail)[0],
            'clientEmail' => $clientEmail,
            'clientPhone' => $inputData['clientPhone'] ?? '',
            'itemId' => $itemId,
            'itemTitle' => $inputData['itemTitle'] ?? getFormationTitleById($itemId),
            'amount' => $amount,
            'code' => $inputData['code'] ?? ('MB-' . strtoupper(substr(md5(uniqid('', true)), 0, 8))),
            'promoCode' => $inputData['promoCode'] ?? null,
            'discountAmount' => $inputData['discountAmount'] ?? 0,
            'paymentMethod' => $inputData['paymentMethod'] ?? 'FedaPay Live',
            'transactionId' => $txId,
            'date' => $inputData['date'] ?? date('d/m/Y, H:i')
        ]);

        echo json_encode($result);
        break;

    // -------------------------------------------------------------------------
    // 8b. Renvoyer manuellement l'e-mail d'accès à un élève (Admin uniquement)
    // -------------------------------------------------------------------------
    case 'resend_order_email':
        requireAdminAuth($inputData);

        $orderId = trim((string)($inputData['orderId'] ?? $inputData['id'] ?? ''));
        if ($orderId === '') {
            echo json_encode(['success' => false, 'message' => 'Identifiant de commande requis.']);
            exit();
        }

        $stmt = $pdo->prepare("SELECT * FROM orders WHERE id = ? LIMIT 1");
        $stmt->execute([$orderId]);
        $ordRow = $stmt->fetch();
        if (!$ordRow) {
            echo json_encode(['success' => false, 'message' => 'Commande introuvable.']);
            exit();
        }

        $mailRes = sendPurchaseConfirmationEmail($pdo, $ordRow['id'], [
            'clientName' => $ordRow['client_name'] ?: explode('@', (string)$ordRow['client_email'])[0],
            'clientEmail' => $ordRow['client_email'],
            'itemId' => $ordRow['item_id'],
            'itemTitle' => $ordRow['item_title'] ?: getFormationTitleById($ordRow['item_id']),
            'code' => $ordRow['code'],
            'amount' => (int)($ordRow['amount'] ?? 0),
            'date' => $ordRow['date'] ?: date('d/m/Y, H:i'),
            'paymentMethod' => $ordRow['payment_method'] ?: 'FedaPay Live'
        ], true);

        echo json_encode([
            'success' => !empty($mailRes['sent']),
            'message' => !empty($mailRes['sent'])
                ? 'E-mail d\'accès renvoyé avec succès à ' . $ordRow['client_email']
                : ('Échec de l\'envoi : ' . ($mailRes['error'] ?? 'vérifiez la configuration SMTP.'))
        ]);
        break;

    // -------------------------------------------------------------------------
    // 9. Mise à jour des tarifs des formations (Admin uniquement)
    // -------------------------------------------------------------------------
    case 'update_prices':
        requireAdminAuth($inputData);

        $prices = $inputData['prices'] ?? [];
        $originalPrices = $inputData['originalPrices'] ?? [];

        if (!empty($prices) || !empty($originalPrices)) {
            if (!empty($prices) && is_array($prices)) {
                upsertSetting($pdo, 'formation_prices', json_encode($prices));
            }
            if (!empty($originalPrices) && is_array($originalPrices)) {
                upsertSetting($pdo, 'formation_original_prices', json_encode($originalPrices));
            }

            $fresh = getFormationPricesMap($pdo);
            echo json_encode([
                'success' => true,
                'prices' => $fresh['prices'],
                'originalPrices' => $fresh['originalPrices']
            ]);
        } else {
            echo json_encode(['success' => false, 'message' => 'Données de prix manquantes.']);
        }
        break;

    // -------------------------------------------------------------------------
    // 9.1. Vérification du mot de passe administrateur (+ émission token signé)
    // -------------------------------------------------------------------------
    case 'verify_admin_password':
        $password = trim((string)($inputData['password'] ?? ''));
        if ($password === '') {
            echo json_encode(['success' => false, 'message' => 'Veuillez saisir votre mot de passe.']);
            break;
        }

        $stmt = $pdo->prepare("SELECT setting_value FROM settings WHERE setting_key = 'admin_password'");
        $stmt->execute();
        $storedRow = $stmt->fetch();
        $storedHash = $storedRow ? trim((string)($storedRow['setting_value'] ?? '')) : '';

        $isValid = false;
        if ($storedHash === '') {
            $isValid = hash_equals('ben2026', $password);
        } else {
            $isValid = verifyPasswordCompatible($password, $storedHash);
        }

        if ($isValid) {
            $adminToken = generateSignedToken('admin', 'mrben', 604800); // 7 jours
            echo json_encode(['success' => true, 'adminToken' => $adminToken]);
        } else {
            echo json_encode(['success' => false, 'message' => 'Mot de passe administrateur incorrect.']);
        }
        break;

    // -------------------------------------------------------------------------
    // 9.2. Mise à jour du mot de passe administrateur
    // -------------------------------------------------------------------------
    case 'update_admin_password':
        requireAdminAuth($inputData);

        $currentPassword = trim((string)($inputData['currentPassword'] ?? ''));
        $newPassword = trim((string)($inputData['newPassword'] ?? ''));

        if ($newPassword === '') {
            echo json_encode(['success' => false, 'message' => 'Le nouveau mot de passe ne peut pas être vide.']);
            break;
        }
        if (strlen($newPassword) < 6) {
            echo json_encode(['success' => false, 'message' => 'Le mot de passe doit comporter au moins 6 caractères.']);
            break;
        }

        $stmt = $pdo->prepare("SELECT setting_value FROM settings WHERE setting_key = 'admin_password'");
        $stmt->execute();
        $storedRow = $stmt->fetch();
        $storedHash = $storedRow ? trim((string)($storedRow['setting_value'] ?? '')) : '';

        $isCurrentValid = ($storedHash === '')
            ? hash_equals('ben2026', $currentPassword)
            : verifyPasswordCompatible($currentPassword, $storedHash);

        if (!$isCurrentValid) {
            echo json_encode(['success' => false, 'message' => 'Le mot de passe actuel est incorrect.']);
            break;
        }

        $newHash = password_hash($newPassword, PASSWORD_DEFAULT);
        upsertSetting($pdo, 'admin_password', $newHash);

        $adminToken = generateSignedToken('admin', 'mrben', 604800);
        echo json_encode([
            'success' => true,
            'adminToken' => $adminToken,
            'message' => 'Mot de passe administrateur mis à jour avec succès.'
        ]);
        break;

    // -------------------------------------------------------------------------
    // 10. Enregistrement d'une visite ou interaction en direct
    // -------------------------------------------------------------------------
    case 'record_visit':
        $visitorId = trim((string)($inputData['visitorId'] ?? ''));
        $sessionId = trim((string)($inputData['sessionId'] ?? ''));
        $page = substr(trim((string)($inputData['page'] ?? '/')), 0, 128);
        $eventType = substr(trim((string)($inputData['eventType'] ?? 'page_view')), 0, 64);
        $formationViewed = substr(trim((string)($inputData['formationViewed'] ?? '')), 0, 64);
        $promoCode = substr(strtoupper(trim((string)($inputData['promoCode'] ?? ''))), 0, 64);
        $clientCountry = trim((string)($inputData['country'] ?? ''));
        $clientCountryCode = strtoupper(trim((string)($inputData['countryCode'] ?? '')));
        $deviceType = trim((string)($inputData['deviceType'] ?? 'Mobile'));
        $os = trim((string)($inputData['os'] ?? 'Android'));
        $browser = trim((string)($inputData['browser'] ?? 'Chrome'));

        if ($visitorId === '') {
            $visitorId = 'anon_' . substr(md5($_SERVER['REMOTE_ADDR'] ?? microtime()), 0, 16);
        }

        if ($clientCountryCode === '' || $clientCountryCode === 'XX') {
            $cfCountry = $_SERVER['HTTP_CF_IPCOUNTRY'] ?? '';
            if (!empty($cfCountry) && strlen($cfCountry) === 2 && $cfCountry !== 'XX') {
                $clientCountryCode = strtoupper($cfCountry);
                $clientCountry = getCountryNameByCode($clientCountryCode);
            }
        }
        if ($clientCountry === '') {
            $clientCountry = $clientCountryCode !== '' ? getCountryNameByCode($clientCountryCode) : 'Bénin';
            if ($clientCountryCode === '') $clientCountryCode = 'BJ';
        }

        $dateDay = date('Y-m-d');
        $ipHash = substr(hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . 'mrben_salt'), 0, 24);

        try {
            $fiveSecAgo = date('Y-m-d H:i:s', time() - 5);
            $stmt = $pdo->prepare("SELECT id FROM site_visits WHERE visitor_id = ? AND event_type = ? AND formation_viewed = ? AND visited_at >= ? LIMIT 1");
            $stmt->execute([$visitorId, $eventType, $formationViewed, $fiveSecAgo]);
            if ($stmt->fetch()) {
                echo json_encode(['success' => true, 'dedup' => true]);
                exit();
            }
        } catch (Exception $e) {}

        $stmt = $pdo->prepare("INSERT INTO site_visits (
            visitor_id, session_id, country, country_code, device_type, os, browser, page, formation_viewed, event_type, promo_code, ip_hash, date_day
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");

        $stmt->execute([
            $visitorId, $sessionId, $clientCountry, $clientCountryCode, $deviceType, $os, $browser, $page, $formationViewed, $eventType, $promoCode, $ipHash, $dateDay
        ]);

        echo json_encode(['success' => true]);
        break;

    // -------------------------------------------------------------------------
    // 11. Récupération des statistiques & graphes (Admin uniquement)
    // -------------------------------------------------------------------------
    case 'get_analytics':
        requireAdminAuth($inputData);

        $period = $inputData['period'] ?? $_GET['period'] ?? '7d';

        $whereClause = "1=1";
        $daysCount = 7;
        if ($period === 'today') {
            $whereClause = "date_day = '" . date('Y-m-d') . "'";
            $daysCount = 1;
        } elseif ($period === '7d') {
            $whereClause = "date_day >= '" . date('Y-m-d', strtotime('-6 days')) . "'";
            $daysCount = 7;
        } elseif ($period === '30d') {
            $whereClause = "date_day >= '" . date('Y-m-d', strtotime('-29 days')) . "'";
            $daysCount = 30;
        }

        $stmt = $pdo->query("SELECT
            COUNT(*) as total_views,
            COUNT(DISTINCT visitor_id) as unique_visitors,
            COUNT(CASE WHEN event_type != 'page_view' THEN 1 END) as total_interactions,
            COUNT(CASE WHEN event_type LIKE '%unlock%' THEN 1 END) as unlock_clicks,
            COUNT(CASE WHEN event_type LIKE '%whatsapp%' THEN 1 END) as whatsapp_clicks,
            COUNT(CASE WHEN event_type LIKE '%demo%' THEN 1 END) as demo_reads
        FROM site_visits WHERE $whereClause");
        $kpis = $stmt->fetch() ?: [
            'total_views' => 0, 'unique_visitors' => 0, 'total_interactions' => 0,
            'unlock_clicks' => 0, 'whatsapp_clicks' => 0, 'demo_reads' => 0
        ];

        $dailyData = [];

        if ($period === 'today') {
            $slots = ['00h', '03h', '06h', '09h', '12h', '15h', '18h', '21h'];
            foreach ($slots as $slot) {
                $dailyData[$slot] = [
                    'date' => $slot,
                    'label' => $slot,
                    'views' => 0,
                    'visitors' => 0,
                    'clicks' => 0
                ];
            }

            $stmt = $pdo->query("SELECT visited_at, visitor_id, event_type FROM site_visits WHERE date_day = '" . date('Y-m-d') . "'");
            $visBySlot = [];
            while ($row = $stmt->fetch()) {
                $hour = (int)date('H', strtotime($row['visited_at'] ?? 'now'));
                $slotIndex = min(7, (int)floor($hour / 3));
                $slotKey = $slots[$slotIndex];

                $dailyData[$slotKey]['views']++;
                if ($row['event_type'] !== 'page_view') {
                    $dailyData[$slotKey]['clicks']++;
                }
                $visBySlot[$slotKey][$row['visitor_id']] = true;
            }

            foreach ($slots as $slot) {
                $dailyData[$slot]['visitors'] = isset($visBySlot[$slot]) ? count($visBySlot[$slot]) : 0;
            }
        } else {
            for ($i = $daysCount - 1; $i >= 0; $i--) {
                $d = date('Y-m-d', strtotime("-$i days"));
                $dailyData[$d] = [
                    'date' => $d,
                    'label' => date('d/m', strtotime($d)),
                    'views' => 0,
                    'visitors' => 0,
                    'clicks' => 0
                ];
            }

            $stmt = $pdo->query("SELECT
                date_day,
                COUNT(*) as views,
                COUNT(DISTINCT visitor_id) as visitors,
                COUNT(CASE WHEN event_type != 'page_view' THEN 1 END) as clicks
            FROM site_visits WHERE $whereClause GROUP BY date_day ORDER BY date_day ASC");
            while ($row = $stmt->fetch()) {
                $d = $row['date_day'];
                if (isset($dailyData[$d])) {
                    $dailyData[$d]['views'] = (int)$row['views'];
                    $dailyData[$d]['visitors'] = (int)$row['visitors'];
                    $dailyData[$d]['clicks'] = (int)$row['clicks'];
                } elseif ($period === 'all') {
                    $dailyData[$d] = [
                        'date' => $d,
                        'label' => date('d/m', strtotime($d)),
                        'views' => (int)$row['views'],
                        'visitors' => (int)$row['visitors'],
                        'clicks' => (int)$row['clicks']
                    ];
                }
            }

            ksort($dailyData);
        }

        $topCountries = [];
        $stmt = $pdo->query("SELECT country, country_code, COUNT(*) as count FROM site_visits WHERE $whereClause GROUP BY country, country_code ORDER BY count DESC LIMIT 8");
        $totV = max(1, (int)$kpis['total_views']);
        while ($row = $stmt->fetch()) {
            $topCountries[] = [
                'country' => $row['country'] ?: 'Bénin',
                'code' => strtoupper($row['country_code'] ?: 'BJ'),
                'count' => (int)$row['count'],
                'pct' => round(((int)$row['count'] / $totV) * 100, 1)
            ];
        }

        $devices = [];
        $stmt = $pdo->query("SELECT os, device_type, COUNT(*) as count FROM site_visits WHERE $whereClause GROUP BY os, device_type ORDER BY count DESC LIMIT 6");
        while ($row = $stmt->fetch()) {
            $devices[] = [
                'os' => $row['os'] ?: 'Android',
                'type' => $row['device_type'] ?: 'Mobile',
                'count' => (int)$row['count'],
                'pct' => round(((int)$row['count'] / $totV) * 100, 1)
            ];
        }

        $pagesBreakdown = [];
        $stmt = $pdo->query("SELECT
            page,
            COUNT(*) as views,
            COUNT(DISTINCT visitor_id) as visitors
        FROM site_visits
        WHERE $whereClause AND event_type = 'page_view'
        GROUP BY page
        ORDER BY views DESC");

        while ($row = $stmt->fetch()) {
            $rawPage = trim((string)($row['page'] ?: '/'));
            $cleanKey = '/';
            $pageTitle = "Page d'Accueil (Mr Ben)";

            if (strpos($rawPage, '#formations') !== false || strpos($rawPage, 'formation') !== false) {
                $cleanKey = '#formations';
                $pageTitle = "Catalogue des Formations";
            } elseif (strpos($rawPage, '#lecture') !== false || strpos($rawPage, 'lecture') !== false) {
                $cleanKey = '#lecture';
                $pageTitle = "Espace Lecteur & Formation";
            } elseif (strpos($rawPage, '#services') !== false || strpos($rawPage, 'services') !== false) {
                $cleanKey = '#services';
                $pageTitle = "Services & Prestations";
            } elseif (strpos($rawPage, '#contact') !== false || strpos($rawPage, 'contact') !== false) {
                $cleanKey = '#contact';
                $pageTitle = "Page Contact Mr Ben";
            } elseif (strpos($rawPage, '#a-propos') !== false || strpos($rawPage, 'a-propos') !== false) {
                $cleanKey = '#a-propos';
                $pageTitle = "À Propos de Mr Ben";
            }

            if (!isset($pagesBreakdown[$cleanKey])) {
                $pagesBreakdown[$cleanKey] = [
                    'path' => $cleanKey,
                    'name' => $pageTitle,
                    'views' => 0,
                    'visitors' => 0
                ];
            }
            $pagesBreakdown[$cleanKey]['views'] += (int)$row['views'];
            $pagesBreakdown[$cleanKey]['visitors'] = max($pagesBreakdown[$cleanKey]['visitors'], (int)$row['visitors']);
        }

        $totalPViews = max(1, array_sum(array_column($pagesBreakdown, 'views')));
        $pagesDetail = [];
        foreach ($pagesBreakdown as $p) {
            $p['pct'] = round(($p['views'] / $totalPViews) * 100, 1);
            $pagesDetail[] = $p;
        }
        usort($pagesDetail, fn($a, $b) => $b['views'] <=> $a['views']);

        $buttonsMap = [
            'livre-bd-storytelling' => [
                'formationId' => 'livre-bd-storytelling',
                'formationTitle' => "Bandes Dessinées & Storytelling IA",
                'color' => 'purple',
                'totalClicks' => 0,
                'buttons' => [
                    'unlock' => ['id' => 'unlock', 'name' => "Bouton « Débloquer cette formation »", 'count' => 0, 'tag' => 'Déblocage'],
                    'demo' => ['id' => 'demo', 'name' => "Bouton « Lire l'extrait gratuit »", 'count' => 0, 'tag' => 'Lecture Démo'],
                    'fedapay' => ['id' => 'fedapay', 'name' => "Paiement en ligne FedaPay (Mobile Money)", 'count' => 0, 'tag' => 'Paiement Live'],
                    'switch' => ['id' => 'switch', 'name' => "Bouton « Voir formation Vidéos IA »", 'count' => 0, 'tag' => 'Navigation']
                ]
            ],
            'livre-videos-ia' => [
                'formationId' => 'livre-videos-ia',
                'formationTitle' => "Création de Vidéos Virales avec l'IA",
                'color' => 'sky',
                'totalClicks' => 0,
                'buttons' => [
                    'unlock' => ['id' => 'unlock', 'name' => "Bouton « Débloquer cette formation »", 'count' => 0, 'tag' => 'Déblocage'],
                    'demo' => ['id' => 'demo', 'name' => "Bouton « Lire l'extrait gratuit »", 'count' => 0, 'tag' => 'Lecture Démo'],
                    'fedapay' => ['id' => 'fedapay', 'name' => "Paiement en ligne FedaPay (Mobile Money)", 'count' => 0, 'tag' => 'Paiement Live'],
                    'switch' => ['id' => 'switch', 'name' => "Bouton « Voir formation BD »", 'count' => 0, 'tag' => 'Navigation']
                ]
            ],
            'general' => [
                'formationId' => 'general',
                'formationTitle' => "Boutons Globaux & Appels à l'Action",
                'color' => 'amber',
                'totalClicks' => 0,
                'buttons' => [
                    'cta_home' => ['id' => 'cta_home', 'name' => "Bouton Accueil « Débloquer ma formation »", 'count' => 0, 'tag' => 'CTA Accueil'],
                    'vip_code' => ['id' => 'vip_code', 'name' => "Bouton « Débloquer par code d'accès VIP »", 'count' => 0, 'tag' => 'Code VIP'],
                    'services' => ['id' => 'services', 'name' => "Bouton « Nos Services & Prestations »", 'count' => 0, 'tag' => 'Services']
                ]
            ]
        ];

        $stmt = $pdo->query("SELECT
            event_type,
            formation_viewed,
            COUNT(*) as clicks
        FROM site_visits
        WHERE $whereClause AND event_type != 'page_view'
        GROUP BY event_type, formation_viewed");

        while ($row = $stmt->fetch()) {
            $evt = strtolower((string)$row['event_type']);
            $fId = $row['formation_viewed'];
            $cnt = (int)$row['clicks'];

            $targetF = 'general';
            if ($fId === 'livre-bd-storytelling' || strpos($evt, '_bd') !== false) {
                $targetF = 'livre-bd-storytelling';
            } elseif ($fId === 'livre-videos-ia' || strpos($evt, '_video') !== false || strpos($evt, '_videos') !== false) {
                $targetF = 'livre-videos-ia';
            }

            if (strpos($evt, 'fedapay') !== false || strpos($evt, 'pay') !== false || strpos($evt, 'whatsapp') !== false) {
                $btnKey = ($targetF !== 'general') ? 'fedapay' : 'cta_home';
            } elseif (strpos($evt, 'unlock') !== false) {
                $btnKey = 'unlock';
            } elseif (strpos($evt, 'demo') !== false) {
                $btnKey = 'demo';
            } elseif (strpos($evt, 'switch_video') !== false) {
                $targetF = 'livre-bd-storytelling';
                $btnKey = 'switch';
            } elseif (strpos($evt, 'switch_bd') !== false) {
                $targetF = 'livre-videos-ia';
                $btnKey = 'switch';
            } elseif (strpos($evt, 'cta_home') !== false) {
                $targetF = 'general';
                $btnKey = 'cta_home';
            } elseif (strpos($evt, 'vip') !== false) {
                $targetF = 'general';
                $btnKey = 'vip_code';
            } elseif (strpos($evt, 'service') !== false) {
                $targetF = 'general';
                $btnKey = 'services';
            } else {
                $btnKey = 'unlock';
            }

            if (isset($buttonsMap[$targetF]['buttons'][$btnKey])) {
                $buttonsMap[$targetF]['buttons'][$btnKey]['count'] += $cnt;
                $buttonsMap[$targetF]['totalClicks'] += $cnt;
            } else {
                $buttonsMap[$targetF]['buttons'][$btnKey] = [
                    'id' => $btnKey,
                    'name' => "Bouton « " . ucfirst(str_replace(['btn_', '_'], ['', ' '], $evt)) . " »",
                    'count' => $cnt,
                    'tag' => 'Action'
                ];
                $buttonsMap[$targetF]['totalClicks'] += $cnt;
            }
        }

        $formationButtonsDetail = [];
        foreach ($buttonsMap as $f) {
            $f['buttons'] = array_values($f['buttons']);
            $formationButtonsDetail[] = $f;
        }

        $recentVisits = [];
        $stmt = $pdo->query("SELECT visitor_id, country, country_code, device_type, os, formation_viewed, event_type, visited_at FROM site_visits ORDER BY id DESC LIMIT 10");
        while ($row = $stmt->fetch()) {
            $recentVisits[] = [
                'visitorId' => substr((string)$row['visitor_id'], 0, 8),
                'country' => $row['country'],
                'code' => $row['country_code'],
                'device' => $row['device_type'] . ' (' . $row['os'] . ')',
                'event' => $row['event_type'],
                'formation' => $row['formation_viewed'],
                'time' => $row['visited_at']
            ];
        }

        echo json_encode([
            'success' => true,
            'period' => $period,
            'kpis' => [
                'totalViews' => (int)$kpis['total_views'],
                'uniqueVisitors' => (int)$kpis['unique_visitors'],
                'totalInteractions' => (int)$kpis['total_interactions'],
                'unlockClicks' => (int)$kpis['unlock_clicks'],
                'whatsappClicks' => (int)$kpis['whatsapp_clicks'],
                'demoReads' => (int)$kpis['demo_reads']
            ],
            'chartData' => array_values($dailyData),
            'topCountries' => $topCountries,
            'devices' => $devices,
            'pagesDetail' => $pagesDetail,
            'formationButtonsDetail' => $formationButtonsDetail,
            'recentVisits' => $recentVisits
        ]);
        break;

    // -------------------------------------------------------------------------
    // 13. Webhook officiel FedaPay Live (Traitement asynchrone vérifié & idempotent)
    // -------------------------------------------------------------------------
    case 'fedapay_webhook':
        $rawPayload = file_get_contents('php://input');
        $event = json_decode($rawPayload, true);

        if (!empty($event) && is_array($event)) {
            $eventName = $event['name'] ?? '';
            $tx = $event['entity'] ?? $event['data'] ?? [];
            if (!is_array($tx)) $tx = [];
            $txStatus = strtolower((string)($tx['status'] ?? ''));

            if ($eventName === 'transaction.approved' || $txStatus === 'approved') {
                $txId = trim((string)($tx['id'] ?? ''));

                // Vérifier la transaction auprès de FedaPay API si la clé secrète est présente
                if ($txId !== '' && defined('FEDAPAY_SECRET_KEY') && !empty(FEDAPAY_SECRET_KEY)) {
                    $fpCheck = verifyFedaPayTransaction($txId);
                    if ($fpCheck['checked'] && !$fpCheck['approved']) {
                        http_response_code(200);
                        echo json_encode(['received' => true, 'ignored' => 'unverified_transaction']);
                        exit();
                    }
                    if (!empty($fpCheck['tx']) && is_array($fpCheck['tx'])) {
                        $tx = array_merge($tx, $fpCheck['tx']);
                    }
                }

                $customer = (isset($tx['customer']) && is_array($tx['customer'])) ? $tx['customer'] : [];
                $metadata = (isset($tx['custom_metadata']) && is_array($tx['custom_metadata'])) ? $tx['custom_metadata'] : [];

                $amount = (int)($tx['amount'] ?? 0);
                $clientEmail = strtolower(trim((string)($metadata['buyerEmail'] ?? $customer['email'] ?? '')));
                $clientName = trim((string)(($customer['firstname'] ?? '') . ' ' . ($customer['lastname'] ?? '')));
                if ($clientName === '') {
                    $clientName = $clientEmail !== '' ? explode('@', $clientEmail)[0] : 'Client';
                }

                $phoneRaw = $customer['phone_number'] ?? '';
                if (is_array($phoneRaw)) {
                    $clientPhone = trim((string)($phoneRaw['number'] ?? ''));
                } else {
                    $clientPhone = trim((string)$phoneRaw);
                }

                $itemId = trim((string)($metadata['bookId'] ?? ''));
                if ($itemId === '') {
                    $desc = strtolower((string)($tx['description'] ?? ''));
                    $itemId = (strpos($desc, 'video') !== false || strpos($desc, 'vidéo') !== false)
                        ? 'livre-videos-ia'
                        : 'livre-bd-storytelling';
                }

                $itemTitle = getFormationTitleById($itemId);
                $promoCode = !empty($metadata['promoCode']) ? strtoupper(trim((string)$metadata['promoCode'])) : null;
                $orderId = 'ord_feda_' . ($txId !== '' ? $txId : time());
                $codePrefix = ($itemId === 'livre-videos-ia') ? 'MB-VID-' : 'MB-BD-';
                $code = $codePrefix . random_int(1000, 9999);
                $date = date('d/m/Y, H:i');

                if ($clientEmail !== '') {
                    recordOrderIdempotent($pdo, [
                        'id' => $orderId,
                        'clientName' => $clientName,
                        'clientEmail' => $clientEmail,
                        'clientPhone' => $clientPhone,
                        'itemId' => $itemId,
                        'itemTitle' => $itemTitle,
                        'amount' => $amount,
                        'code' => $code,
                        'promoCode' => $promoCode,
                        'discountAmount' => 0,
                        'paymentMethod' => 'FedaPay Live',
                        'transactionId' => $txId,
                        'date' => $date
                    ]);
                }
            }
        }
        http_response_code(200);
        echo json_encode(['received' => true]);
        exit();

    default:
        echo json_encode(['success' => true, 'message' => 'API Mr Ben opérationnelle.']);
        break;
}
