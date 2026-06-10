import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import axios from 'axios';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// In-memory store for transaction statuses (Replace with DB in production)
const transactions = new Map();

// Middleware to get Daraja Access Token
async function getAccessToken(req, res, next) {
  try {
    const consumerKey = process.env.DARAJA_CONSUMER_KEY;
    const consumerSecret = process.env.DARAJA_CONSUMER_SECRET;
    
    if (!consumerKey || !consumerSecret) {
      console.warn('[WARN] MISSING DARAJA CREDENTIALS - MOCKING TOKEN');
      req.darajaToken = 'mock_token';
      return next();
    }

    const auth = Buffer.from(`${consumerKey}:${consumerSecret}`).toString('base64');
    const response = await axios.get('https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials', {
      headers: { Authorization: `Basic ${auth}` }
    });
    
    req.darajaToken = response.data.access_token;
    next();
  } catch (error) {
    console.error('Error generating token:', error.response?.data || error.message);
    res.status(500).json({ error: 'Failed to authenticate with M-Pesa' });
  }
}

// Health Check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ONLINE', message: 'Shadow Market Backend Active' });
});

// STK Push Endpoint
app.post('/api/checkout', getAccessToken, async (req, res) => {
  let { phone, amount, area } = req.body;

  if (!phone || !amount) {
    return res.status(400).json({ error: 'Phone and amount are required.' });
  }

  // Mask phone for zero-retention logging (e.g., 254712345678 -> 2547****5678)
  const maskedPhone = phone.length >= 10 ? `${phone.substring(0, 4)}****${phone.substring(phone.length - 4)}` : 'UNKNOWN';

  // Format phone to 254... if it starts with 0
  if (phone.startsWith('0')) {
    phone = '254' + phone.slice(1);
  }

  const shortcode = process.env.DARAJA_SHORTCODE || '174379';
  const passkey = process.env.DARAJA_PASSKEY || 'bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919';
  const callbackUrl = process.env.DARAJA_CALLBACK_URL;

  // Format Timestamp YYYYMMDDHHmmss
  const timestamp = new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, 14);
  const password = Buffer.from(`${shortcode}${passkey}${timestamp}`).toString('base64');

  const payload = {
    BusinessShortCode: shortcode,
    Password: password,
    Timestamp: timestamp,
    TransactionType: "CustomerPayBillOnline",
    Amount: Math.ceil(amount), // M-Pesa requires integers
    PartyA: phone,
    PartyB: shortcode,
    PhoneNumber: phone,
    CallBackURL: callbackUrl,
    AccountReference: "ShadowMarket",
    TransactionDesc: `Payment for product [${area || 'Unknown'}]`
  };

  try {
    // If running without real credentials/callback, mock the response
    if (!callbackUrl || req.darajaToken === 'mock_token') {
      const mockId = "ws_CO_" + Math.random().toString(36).substr(2, 9);
      transactions.set(mockId, { status: 'PENDING' });
      
      console.log(`[STK PUSH SIMULATED] ID: ${mockId}, Phone: ${maskedPhone}, Amount: ${amount}, Area: ${area || 'Not provided'}`);
      
      // Auto-resolve mock after 10 seconds
      setTimeout(() => {
        transactions.set(mockId, { 
          status: 'SUCCESS', 
          receipt: 'MOCK' + Math.random().toString(36).substr(2, 5).toUpperCase(),
          deadDrop: area ? `Lat: ${(Math.random() * 2 - 1).toFixed(4)}, Long: ${(Math.random() * 2 + 36).toFixed(4)}` : 'Pending Coordinates'
        });
        console.log(`[MOCK WEBHOOK RECEIVED] ID: ${mockId} marked as SUCCESS. Phone purged.`);
      }, 10000);

      return res.json({ CheckoutRequestID: mockId, ResponseCode: "0" });
    }

    const response = await axios.post('https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest', payload, {
      headers: { Authorization: `Bearer ${req.darajaToken}` }
    });

    const checkoutRequestId = response.data.CheckoutRequestID;
    transactions.set(checkoutRequestId, { status: 'PENDING' });
    console.log(`[STK PUSH SENT] ID: ${checkoutRequestId}. Phone: ${maskedPhone} purged from memory.`);
    
    res.json(response.data);
  } catch (error) {
    console.error('STK Push Error:', error.response?.data || error.message);
    res.status(500).json({ error: 'Failed to initiate STK Push' });
  }
});

// Daraja Webhook Callback Endpoint
app.post('/api/mpesa/callback', (req, res) => {
  console.log('[WEBHOOK] Received payload from Safaricom');
  
  if (!req.body || !req.body.Body || !req.body.Body.stkCallback) {
    return res.status(400).json({ error: 'Invalid payload structure' });
  }

  const result = req.body.Body.stkCallback;
  const checkoutRequestId = result.CheckoutRequestID;
  const resultCode = result.ResultCode;

  if (resultCode === 0) {
    // Payment Success
    const receiptItem = result.CallbackMetadata.Item.find(item => item.Name === 'MpesaReceiptNumber');
    transactions.set(checkoutRequestId, { status: 'SUCCESS', receipt: receiptItem.Value });
    console.log(`[PAYMENT SUCCESS] ID: ${checkoutRequestId}, Receipt: ${receiptItem.Value}`);
  } else {
    // Payment Failed or Cancelled
    transactions.set(checkoutRequestId, { status: 'FAILED', reason: result.ResultDesc });
    console.log(`[PAYMENT FAILED] ID: ${checkoutRequestId}, Reason: ${result.ResultDesc}`);
  }

  // Acknowledge receipt to Daraja
  res.json({ ResultCode: 0, ResultDesc: "Accepted" });
});

// Polling Endpoint for Frontend
app.get('/api/checkout/status/:id', (req, res) => {
  const status = transactions.get(req.params.id);
  if (!status) {
    return res.status(404).json({ error: 'Transaction not found' });
  }
  res.json(status);
});

app.listen(PORT, () => {
  console.log(`[SYSTEM] Backend listening on port ${PORT}`);
});
