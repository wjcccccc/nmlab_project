require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Sequelize, DataTypes } = require('sequelize');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Database setup
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: 'database.sqlite' // SQLite database file
});

// Expense Model
const Expense = sequelize.define('Expense', {
  purpose: {
    type: DataTypes.STRING,
    allowNull: false
  },
  amount: {
    type: DataTypes.FLOAT,
    allowNull: false
  },
  currency: {
    type: DataTypes.STRING,
    allowNull: false
  },
  category: {
    type: DataTypes.STRING,
    allowNull: false
  },
  baseAmount: {
    type: DataTypes.FLOAT,
    allowNull: false
  }
});

// Sync database
sequelize.sync()
  .then(() => {
    console.log('Database synced');
  })
  .catch(err => {
    console.error('Error syncing database:', err);
  });

// Routes
app.get('/', (req, res) => {
  res.send('Global Spender Backend is running!');
});

// Get exchange rates
app.get('/exchange-rates', async (req, res) => {
  const API_KEY = process.env.EXCHANGE_RATE_API_KEY;
  const BASE_CURRENCY = 'TWD';
  const commonCurrencies = ['USD', 'JPY', 'EUR', 'GBP', 'KRW', 'CNY'];

  try {
    const response = await fetch(`https://v6.exchangerate-api.com/v6/${API_KEY}/latest/${BASE_CURRENCY}`);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();

    if (data.result === 'success') {
      const rates = {};
      commonCurrencies.forEach(currency => {
        if (data.conversion_rates[currency]) {
          rates[currency] = 1 / data.conversion_rates[currency]; // Convert to TWD per unit of foreign currency
        }
      });
      res.json(rates);
    } else {
      res.status(500).json({ error: 'Failed to fetch exchange rates: ' + data['error-type'] });
    }
  } catch (error) {
    console.error('Error fetching exchange rates:', error);
    res.status(500).json({ error: '無法獲取即時匯率。請檢查您的網路連線或 API 金鑰。' });
  }
});

// Get all expenses
app.get('/expenses', async (req, res) => {
  try {
    const expenses = await Expense.findAll();
    res.json(expenses);
  } catch (error) {
    console.error('Error fetching expenses:', error);
    res.status(500).json({ error: '無法獲取消費記錄。' });
  }
});

// Add a new expense
app.post('/expenses', async (req, res) => {
  try {
    const { purpose, amount, currency, category, baseAmount } = req.body;
    const newExpense = await Expense.create({ purpose, amount, currency, category, baseAmount });
    res.status(201).json(newExpense);
  } catch (error) {
    console.error('Error adding expense:', error);
    res.status(500).json({ error: '無法新增消費記錄。' });
  }
});

// Delete an expense
app.delete('/expenses/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await Expense.destroy({
      where: { id: id }
    });
    if (deleted) {
      return res.status(204).send(); // No content
    }
    throw new Error('Expense not found');
  } catch (error) {
    console.error('Error deleting expense:', error);
    res.status(500).json({ error: '無法刪除消費記錄。' });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
