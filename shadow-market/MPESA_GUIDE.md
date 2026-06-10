# M-Pesa Integration Guide (Daraja API)

This guide outlines the steps to integrate M-Pesa STK Push into the Shadow Market website.

## 1. Prerequisites
1.  **Developer Account**: Create an account at [Daraja Portal](https://developer.safaricom.co.ke/).
2.  **App Creation**: Create a new app to get your `Consumer Key` and `Consumer Secret`.
3.  **Lipa Na M-Pesa Online**: Ensure this API is enabled for your app.

## 2. Backend Implementation (Node.js/Express)

You must use a backend to keep your credentials secret.

### Get Access Token
```javascript
const axios = require('axios');
const auth = Buffer.from(`${consumerKey}:${consumerSecret}`).toString('base64');

async function getAccessToken() {
  const res = await axios.get('https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials', {
    headers: { Authorization: `Basic ${auth}` }
  });
  return res.data.access_token;
}
```

### Trigger STK Push
```javascript
async function initiateSTKPush(phoneNumber, amount) {
  const token = await getAccessToken();
  const timestamp = new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, 14);
  const password = Buffer.from(`${shortcode}${passkey}${timestamp}`).toString('base64');

  const payload = {
    BusinessShortCode: shortcode,
    Password: password,
    Timestamp: timestamp,
    TransactionType: "CustomerPayBillOnline",
    Amount: amount,
    PartyA: phoneNumber,
    PartyB: shortcode,
    PhoneNumber: phoneNumber,
    CallBackURL: "https://yourdomain.com/callback",
    AccountReference: "ShadowMarket",
    TransactionDesc: "Payment for product"
  };

  const res = await axios.post('https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest', payload, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return res.data;
}
```

## 3. Handling Callbacks
Safaricom will send a POST request to your `CallBackURL` with the transaction results.
- **Success**: Update order status to "Paid".
- **Fail**: Notify the user.

## 4. Production Transition
1.  Apply for Go-Live on the Daraja portal.
2.  Replace sandbox URLs with production URLs.
3.  Use your actual Paybill/Till number and Passkey.
