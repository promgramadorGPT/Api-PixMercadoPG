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

// ==========================================
// ⚡ ROTA 1: Criar PIX
// ==========================================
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

// ==========================================
// 💳 ROTA 2: Criar Pagamento com Cartão (Blindada)
// ==========================================
app.post("/criar-pagamento-cartao", async (req, res) => {
  try {
    // Pegando as variáveis do corpo da requisição
    const { token, valor, parcelas, bandeira, email, pedidoId } = req.body;

    // Se não enviar o token seguro do front-end, barra aqui
    if (!token || !valor) {
      return res.status(400).json({ error: "Token ou valor inválidos." });
    }

    const result = await payment.create({
      body: {
        transaction_amount: Number(valor),
        token: token,
        description: `Pedido Loja #${pedidoId || 'encomenda'}`,
        installments: Number(parcelas || 1),
        payment_method_id: bandeira,
        payer: {
          email: email || "teste_cartao@email.com"
        }
      }
    });

    // Retorna a resposta simplificada para o front-end
    res.json({
      paymentId: result.id,
      status: result.status, 
      statusDetail: result.status_detail
    });

  } catch (err) {
    console.log("Erro rota cartao:", err);
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 🔍 ROTA 3: Verificar Status
// ==========================================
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
