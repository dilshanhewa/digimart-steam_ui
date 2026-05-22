# Koko Payment Method Integration — API Documentation

> **Version:** V1.05 (Payment Integration) + V1.0 (Order View)
> **Base URLs:**
> | Environment | URL |
> |-------------|-----|
> | Development | `devapi.paykoko.com` |
> | QA / Staging | `qaapi.paykoko.com` |
> | Production | `prodapi.paykoko.com` |

---

## Table of Contents

1. [Introduction](#introduction)
2. [Authentication](#authentication)
3. [Payment Flow Overview](#payment-flow-overview)
4. [API Endpoints](#api-endpoints)
   - [1. Create Order (Initiate Payment)](#1-create-order-initiate-payment)
   - [2. View Order (Check Payment Status)](#2-view-order-check-payment-status)
5. [Signature & DataString Reference](#signature--datastring-reference)
   - [Order Create — DataString](#order-create--datastring)
   - [Order View — DataString](#order-view--datastring)
   - [Response Signature Verification](#response-signature-verification)
6. [Callback URLs Reference](#callback-urls-reference)
   - [Return URL](#return-url-_returnurl)
   - [Cancel URL](#cancel-url-_cancelurl)
   - [Response URL (Server-to-Server)](#response-url-_responseurl)
7. [Full Code Examples](#full-code-examples)
   - [PHP — Create Order](#php--create-order)
   - [PHP — Verify Response Signature](#php--verify-response-signature)
8. [Error Handling](#error-handling)

---

## Introduction

Koko's Payment API allows merchants to initiate BNPL (Buy Now Pay Later) payments for their eCommerce platforms. The checkout flow redirects the user to Koko's payment page, and the result is communicated back via callback URLs and a server-to-server POST notification.

---

## Authentication

Koko uses **HTTP Basic Authentication** (via `Authorization` header) combined with **RSA-signed request payloads**.

You will receive the following credentials from the Koko Merchant Success team:

| Credential | Description |
|------------|-------------|
| `Merchant ID` | Unique identifier for your merchant account |
| `API Key` | Secret key tied to your Merchant ID |
| `RSA Public Key` (Koko's) | Used to **verify** Koko's response signatures |
| `RSA Private Key` (Merchant) | Used to **sign** your outgoing API requests |

> ⚠️ **Note:** API credentials are separate from your Merchant ID. Multiple API credentials can be associated with one Merchant ID (for different Cashier accounts).
>
> If credentials are missing or incorrect, Koko responds with **`401 Unauthorized`**.

---

## Payment Flow Overview

```
Customer clicks "Pay with Koko"
        │
        ▼
Merchant Backend creates order
  POST /api/merchants/orderCreate
        │
        ▼
Koko returns a payment URL
        │
        ▼
Merchant redirects customer to Koko Checkout
        │
   ┌────┴────┐
   │         │
Success    Cancelled
   │         │
   ▼         ▼
_returnUrl  _cancelUrl
   │
   ▼ (also triggers server-to-server)
_responseUrl  ← Backend POST from Koko (most reliable)
```

---

## API Endpoints

---

### 1. Create Order (Initiate Payment)

**Endpoint:**
```
POST https://prodapi.paykoko.com/api/merchants/orderCreate
```

**Content-Type:** `application/x-www-form-urlencoded`

#### Request Parameters

| Parameter | Required | Example | Description |
|-----------|----------|---------|-------------|
| `_mId` | ✅ | `508213dec440...` | Merchant ID *(encrypted value)* |
| `api_key` | ✅ | `zqSYURUTOdf1...` | API Key for authorization |
| `_amount` | ✅ | `300.00` | Total order amount including tax/discounts. Must be non-negative. |
| `_currency` | ✅ | `LKR` | ISO 4217 currency code (e.g., `USD`, `LKR`, `EUR`) |
| `_orderId` | ✅ | `53` | Unique Order ID from your platform |
| `_reference` | ✅ | `53` | Reference ID (can be same as `_orderId`) |
| `_firstName` | ✅ | `John` | Customer's first name |
| `_lastName` | ✅ | `Doe` | Customer's last name |
| `_email` | ✅ | `john@gmail.com` | Customer's email address |
| `_description` | ✅ | `2 products` | Brief order description |
| `_returnUrl` | ✅ | `https://yoursite.com/return` | Redirect URL after success or failure |
| `_cancelUrl` | ✅ | `https://yoursite.com/cancel` | Redirect URL if customer cancels |
| `_responseUrl` | ✅ | `https://yoursite.com/webhook` | Server-to-server callback URL for payment confirmation |
| `_pluginName` | ✅ | `customapi` | Name of your integration plugin |
| `_pluginVersion` | ✅ | `1.0.1` | Version of your integration plugin |
| `dataString` | ✅ | *(see below)* | Concatenated parameter string for RSA signing |
| `signature` | ✅ | *(RSA Base64)* | RSA signature of `dataString` using merchant private key |

#### Example Request Body (JSON representation)

```json
{
  "_mId": "5082323ec440c1009dd17dd914aaf8ed1",
  "api_key": "zqSYURUTOdf1xoDpgaF1mNTARXSAqdtU",
  "_returnUrl": "http://eComm.com/orders/66/returned/3",
  "_cancelUrl": "http://eComm.com/orders/66/cancel/3",
  "_responseUrl": "http://eComm.com/orders/66/response/3",
  "_amount": "300.00",
  "_currency": "LKR",
  "_reference": "53",
  "_orderId": "53",
  "_pluginName": "customapi",
  "_pluginVersion": "5.5.1",
  "_description": "2 products",
  "_firstName": "John",
  "_lastName": "Doe",
  "_email": "john@gmail.com",
  "dataString": "5082323ec440c1009dd17dd914aaf8ed1300.00LKRcustomapi5.5.1http://eComm.com/orders/66/returned/3http://eComm.com/orders/66/cancel/35353JohnDoejohn@gmail.com2 productszqSYURUTOdf1xoDpgaF1mNTARXSAqdtUhttp://eComm.com/orders/66/response/3",
  "signature": "JnK2CcsQCDvjSCIGkcrH1bVsqDIF3hLXlIh3aEY53hLXwsov6Lt/0pvFf..."
}
```

#### cURL Example

```bash
curl --location --request POST 'https://prodapi.paykoko.com/api/merchants/orderCreate' \
  --header 'Content-Type: application/x-www-form-urlencoded' \
  --data-urlencode '_mId=08cad12000cefda69d6de20e1abcd36' \
  --data-urlencode 'api_key=CEQBfz88LXwGxespepwMYCaOGu0wdoLE' \
  --data-urlencode '_returnUrl=http://localhost:3001/returnSuccess?orderId=62esjsjkfkfjsjjse8abcd' \
  --data-urlencode '_cancelUrl=http://localhost:3001/returnCanceled?orderId=62esjsjkfkfjsjjse8abcd' \
  --data-urlencode '_responseUrl=http://localhost:3001/returnSuccess?orderId=62esjsjkfkfjsjjse8abcd' \
  --data-urlencode '_amount=100' \
  --data-urlencode '_currency=LKR' \
  --data-urlencode '_reference=62esjsjkfkfjsjjse8abcd' \
  --data-urlencode '_orderId=62esjsjkfkfjsjjse8abcd' \
  --data-urlencode '_pluginName=customapi' \
  --data-urlencode '_pluginVersion=1.0.1' \
  --data-urlencode '_description=2 records' \
  --data-urlencode '_firstName=firstName' \
  --data-urlencode '_lastName=lastname' \
  --data-urlencode '_email=example@hotmail.com' \
  --data-urlencode 'dataString=YOUR_DATA_STRING' \
  --data-urlencode 'signature=YOUR_SIGNATURE'
```

---

### 2. View Order (Check Payment Status)

**Endpoint:**
```
POST https://prodapi.paykoko.com/api/merchants/orderView
```

**Content-Type:** `application/x-www-form-urlencoded`

#### Request Parameters

| Parameter | Required | Example | Description |
|-----------|----------|---------|-------------|
| `_mId` | ✅ | `c8cca514bdfa...` | Merchant ID |
| `api_key` | ✅ | `83fA5n1xUaj8...` | API Key |
| `_orderId` | ✅ | `123` | The `_orderId` used in the original `orderCreate` request |
| `_pluginName` | ✅ | `customapi` | Plugin name |
| `_pluginVersion` | ✅ | `1` | Plugin version |
| `signature` | ✅ | *(RSA Base64)* | RSA signature of `dataString` |

> ⚠️ **Important:** Each `_orderId` must be **unique** per payment request. Reusing an `orderId` causes tracking conflicts.

#### cURL Example

```bash
curl --location 'https://prodapi.paykoko.com/api/merchants/orderView' \
  --header 'Content-Type: application/x-www-form-urlencoded' \
  --data-urlencode '_mId=c8cca514bdfa0582cdc40c9703c71e9d' \
  --data-urlencode '_pluginName=customapi' \
  --data-urlencode '_pluginVersion=1' \
  --data-urlencode 'api_key=83fA5n1xUaj8OKnX23YY5vlni5q39gBi' \
  --data-urlencode '_orderId=123' \
  --data-urlencode 'signature=lNtd1Tucf0JhwhVu...'
```

#### Response

| Parameter | Example | Description |
|-----------|---------|-------------|
| `orderId` | `123` | The merchant's order ID |
| `trnId` | `f7ec3q588eq435zfc8c396d3ecd3306a` | Koko's internal transaction ID |
| `status` | `PENDING` \| `SUCCESS` \| `FAILED` | Current payment status |
| `desc` | `2 orders` | Description *(currently empty `""` — reserved for future use)* |
| `signature` | *(RSA Base64)* | Koko's signature for response verification |

---

## Signature & DataString Reference

All API requests require a **RSA-signed dataString**. The dataString is a specific concatenation of parameters — **order matters**.

---

### Order Create — DataString

Concatenate in this **exact order** (not alphabetical):

```
_mId + _amount + _currency + _pluginName + _pluginVersion + _returnUrl + _cancelUrl + _orderId + _reference + _firstName + _lastName + _email + _description + api_key + _responseUrl
```

**Java Reference:**
```java
String dataString = request.getMId() + request.getAmount() +
    request.getCurrency() + request.getPluginName() +
    request.getPluginVersion() + request.getReturnUrl() +
    request.getCancelUrl() + request.getOrderId() + request.getReference() +
    request.getFirstName() + request.getLastName() + request.getEmail() +
    request.getDescription() + request.getApiKey() + request.getResponseUrl();
```

**Example DataString:**
```
5082323ec440c1009dd17dd914aaf8ed1300.00LKRcustomapi5.5.1http://eComm.com/orders/66/returned/3http://eComm.com/orders/66/cancel/35353JohnDoejohn@gmail.com2 productszqSYURUTOdf1xoDpgaF1mNTARXSAqdtUhttp://eComm.com/orders/66/response/3
```

---

### Order View — DataString

Concatenate in this **exact order**:

```
_mId + _pluginName + _pluginVersion + _orderId + api_key
```

**Example DataString:**
```
c8cca514bdfa0582cdc40c9703c71e9dcustomapi112383fA5n1xUaj8OKnX23YY5vlni5q39gBi
```

---

### Response Signature Verification

When Koko sends a response (via `_responseUrl`), it includes a `signature`. You must verify it using **Koko's RSA Public Key**.

**String to verify:**
```
orderId + trnId + status
```

**Example:**
```
400702f7ec3q588eq435zfc8c396d3ecd3306aSUCCESS
```

This string is encrypted using **Koko's private key**. You decrypt and verify it using the **Koko public key** shared during onboarding.

**Java Reference:**
```java
byte[] data = dataString.getBytes();
byte[] signature = Base64.decodeBase64(request.getSignature());
boolean isValid = RsaVerify.verify(data, signature, merchantPluginDetail.getMerchantPublicKey());
```

---

## Callback URLs Reference

---

### Return URL (`_returnUrl`)

Called when payment is **successful or failed**. User is redirected here from Koko.

**Example:** `http://eComm.com/orders/66/returned/3`

Query parameters appended by Koko:

| Parameter | Example | Description |
|-----------|---------|-------------|
| `orderId` | `40070` | Your order ID |
| `trnId` | `f7ec3q588eq435zfc8c396d3ecd3306a` | Koko's transaction ID |
| `status` | `SUCCESS` \| `FAILURE` | Payment result |

---

### Cancel URL (`_cancelUrl`)

Called when the user **cancels** the payment on Koko's page.

**Example:** `http://eComm.com/orders/66/cancel/3`

Query parameters appended by Koko:

| Parameter | Example | Description |
|-----------|---------|-------------|
| `orderId` | `400702` | Your order ID |
| `trnId` | `f7ec3q588eq435zfc8c396d3ecd3306a` | Koko's transaction ID |
| `status` | `CANCELED` | Always `CANCELED` |

---

### Response URL (`_responseUrl`)

> 🔒 **Most secure method.** This is a server-to-server POST from Koko's backend — independent of user browser redirection.

**Recommended:** Always implement `_responseUrl` for reliable payment confirmation. Relying only on `_returnUrl` is not 100% secure.

**Method:** `HTTP POST`
**Content-Type:** `application/x-www-form-urlencoded`

Parameters sent by Koko:

| Parameter | Example | Description |
|-----------|---------|-------------|
| `orderId` | `400702` | Your order ID |
| `trnId` | `f7ec3q588eq435zfc8c396d3ecd3306a` | Koko's transaction ID |
| `status` | `SUCCESS` | Payment status |
| `desc` | `2 orders` | Currently `""` — reserved |
| `signature` | *(RSA Base64)* | Verify using Koko's public key |

---

## Full Code Examples

### PHP — Create Order

```php
<?php

function generateSignature(array $params, string $privateKeyPath): string {
    $dataString = $params['_mId'] . $params['_amount'] . $params['_currency'] .
                  $params['_pluginName'] . $params['_pluginVersion'] .
                  $params['_returnUrl'] . $params['_cancelUrl'] .
                  $params['_orderId'] . $params['_reference'] .
                  $params['_firstName'] . $params['_lastName'] .
                  $params['_email'] . $params['_description'] .
                  $params['api_key'] . $params['_responseUrl'];

    $privateKey = openssl_pkey_get_private(file_get_contents($privateKeyPath));
    openssl_sign($dataString, $signature, $privateKey, OPENSSL_ALGO_SHA256);

    return base64_encode($signature);
}

$params = [
    '_mId'           => 'YOUR_MERCHANT_ID',
    'api_key'        => 'YOUR_API_KEY',
    '_amount'        => '1500.00',
    '_currency'      => 'LKR',
    '_orderId'       => 'ORDER_' . time(),
    '_reference'     => 'REF_' . time(),
    '_firstName'     => 'Kasun',
    '_lastName'      => 'Perera',
    '_email'         => 'kasun@example.com',
    '_description'   => '3 items',
    '_pluginName'    => 'customapi',
    '_pluginVersion' => '1.0.1',
    '_returnUrl'     => 'https://yoursite.lk/payment/return',
    '_cancelUrl'     => 'https://yoursite.lk/payment/cancel',
    '_responseUrl'   => 'https://yoursite.lk/payment/webhook',
];

$dataString = $params['_mId'] . $params['_amount'] . $params['_currency'] .
              $params['_pluginName'] . $params['_pluginVersion'] .
              $params['_returnUrl'] . $params['_cancelUrl'] .
              $params['_orderId'] . $params['_reference'] .
              $params['_firstName'] . $params['_lastName'] .
              $params['_email'] . $params['_description'] .
              $params['api_key'] . $params['_responseUrl'];

$params['dataString'] = $dataString;
$params['signature']  = generateSignature($params, '/path/to/merchant_private_key.pem');

$ch = curl_init('https://prodapi.paykoko.com/api/merchants/orderCreate');
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query($params));
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/x-www-form-urlencoded']);

$response = curl_exec($ch);
curl_close($ch);

$result = json_decode($response, true);
// Redirect customer to $result['paymentUrl'] or handle accordingly
```

---

### PHP — Verify Response Signature

```php
<?php

// _responseUrl webhook endpoint
function verifyKokoSignature(string $orderId, string $trnId, string $status, string $signature, string $kokoPublicKeyPath): bool {
    $dataString = $orderId . $trnId . $status;
    $publicKey  = openssl_pkey_get_public(file_get_contents($kokoPublicKeyPath));
    $decodedSig = base64_decode($signature);

    $result = openssl_verify($dataString, $decodedSig, $publicKey, OPENSSL_ALGO_SHA256);
    return $result === 1;
}

// Read incoming POST
$orderId   = $_POST['orderId']   ?? '';
$trnId     = $_POST['trnId']     ?? '';
$status    = $_POST['status']    ?? '';
$signature = $_POST['signature'] ?? '';

if (verifyKokoSignature($orderId, $trnId, $status, $signature, '/path/to/koko_public_key.pem')) {
    if ($status === 'SUCCESS') {
        // Mark order as paid in your DB
        // e.g., updateOrderStatus($orderId, 'paid');
    }
    http_response_code(200);
    echo 'OK';
} else {
    http_response_code(400);
    echo 'Signature verification failed';
}
```

---

## Error Handling

| HTTP Status | Meaning | Action |
|-------------|---------|--------|
| `200 OK` | Request successful | Process response |
| `400 Bad Request` | Invalid parameters or signature | Check dataString order and signing |
| `401 Unauthorized` | Wrong or missing credentials | Verify `_mId` and `api_key` |
| `500 Internal Server Error` | Koko server error | Retry with exponential backoff |

### Common Mistakes

- ❌ **Wrong dataString order** — the order is not alphabetical; follow the exact sequence documented above.
- ❌ **Reusing `_orderId`** — always generate a fresh unique ID per transaction.
- ❌ **Skipping `_responseUrl`** — browser redirects alone are insecure; always implement the server-to-server webhook.
- ❌ **Not verifying response signature** — always verify Koko's signature on the `_responseUrl` callback before marking an order as paid.

---

> 📬 **Support:** Contact the Koko Merchant Success team for credentials and environment-specific endpoints.
> 
> 📄 *Documentation compiled from Koko API Docs V1.05 (Payment Integration) and V1.0 (Order View).*
