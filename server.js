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
// 💳 ROTA 2: Criar Pagamento com Cartão (Corrigida e Sincronizada)
// ==========================================
app.post("/criar-pagamento-cartao", async (req, res) => {
  try {
    // 🔄 Sincronizado com os nomes exatos que o Brick envia do Front-end
    const { token, amount, installments, paymentMethodId, payer, email, pedidoId } = req.body;

    // Validação de segurança inicial
    if (!token || !amount) {
      return res.status(400).json({ error: "Token ou valor (amount) inválidos." });
    }

    const result = await payment.create({
      body: {
        transaction_amount: Number(amount), // Captura o valor correto
        token: token,
        description: `Pedido Loja #${pedidoId || 'encomenda'}`,
        installments: Number(installments || 1), // Captura as parcelas corretas
        payment_method_id: paymentMethodId, // Captura a bandeira correta (ex: 'visa', 'master')
        payer: {
          email: email || "teste_cartao@email.com",
          // 🔥 Adiciona os dados reais coletados pelo formulário seguro para passar no Antifraude:
          identification: payer?.identification || undefined, 
          first_name: payer?.first_name || undefined
        }
      }
    });

    console.log(`💳 Transação processada. ID: ${result.id} | Status: ${result.status} | Detalhe: ${result.status_detail}`);

    // Retorna a resposta limpa para o front-end tratar no alert
    res.json({
      paymentId: result.id,
      status: result.status, 
      statusDetail: result.status_detail
    });

  } catch (err) {
    console.log("Erro rota cartao:", err);
    // Se o Mercado Pago rejeitar por algum campo, capturamos o erro interno da API deles
    const errMsg = err.message || "Erro interno no processamento do cartão.";
    res.status(500).json({ error: errMsg });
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
