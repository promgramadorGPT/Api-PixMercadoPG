const express = require("express");
const cors = require("cors");
const { MercadoPagoConfig, Payment } = require("mercadopago");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());

// Mercado Pago
const client = new MercadoPagoConfig({
  accessToken: process.env.MP_TOKEN
});

const payment = new Payment(client);

// Criar PIX
app.post("/criar-pix", async (req, res) => {
  try {
    const { valor, pedidoId } = req.body;

    const result = await payment.create({
      body: {
        transaction_amount: Number(valor),
        description: `Pedido #${pedidoId}`,
        payment_method_id: "pix",
        payer: {
          email: "teste@email.com"
        }
      }
    });

    const pix = result.point_of_interaction.transaction_data;

    res.json({
      paymentId: result.id,
      qrCode: pix.qr_code,
      qrCodeBase64: pix.qr_code_base64
    });

  } catch (err) {
    console.log(err);
    res.status(500).json({ error: err.message });
  }
});

// Status
app.get("/status/:id", async (req, res) => {
  try {
    const result = await payment.get({
      id: req.params.id
    });

    res.json({
      status: result.status
    });

  } catch (err) {
    console.log(err);
    res.status(500).json({ error: err.message });
  }
});

// Start server
app.listen(3000, () => {
  console.log("🔥 API rodando na porta 3000");
});
