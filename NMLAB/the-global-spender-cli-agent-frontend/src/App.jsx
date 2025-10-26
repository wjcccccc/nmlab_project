import { useState, useMemo, useEffect } from 'react';

function App() {
  const [item, setItem] = useState('');
  const [amount, setAmount] = useState('');
  const [selectedCurrency, setSelectedCurrency] = useState('USD'); // Default currency
  const [category, setCategory] = useState('餐飲'); // Default category
  const [expenses, setExpenses] = useState([]);
  const [showExchangeRatesModal, setShowExchangeRatesModal] = useState(false); // State for modal visibility
  const [liveExchangeRates, setLiveExchangeRates] = useState({});
  const [loadingExchangeRates, setLoadingExchangeRates] = useState(true);
  const [exchangeRatesError, setExchangeRatesError] = useState(null);
  const [loadingExpenses, setLoadingExpenses] = useState(true);
  const [expensesError, setExpensesError] = useState(null);

  const categories = ['餐飲', '交通', '娛樂', '購物', '住宿', '其他'];
  const commonCurrencies = ['USD', 'JPY', 'EUR', 'GBP', 'KRW', 'CNY'];

  const categoryColors = {
    '餐飲': 'bg-primary',
    '交通': 'bg-success',
    '娛樂': 'bg-warning',
    '購物': 'bg-danger',
    '住宿': 'bg-info',
    '其他': 'bg-secondary',
  };

  // Fetch expenses and exchange rates from backend
  useEffect(() => {
    const fetchInitialData = async () => {
      // Fetch Exchange Rates
      try {
        setLoadingExchangeRates(true);
        const response = await fetch('http://localhost:3001/exchange-rates');
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        setLiveExchangeRates(data);
      } catch (error) {
        console.error('Error fetching exchange rates:', error);
        setExchangeRatesError('無法獲取即時匯率。請檢查後端服務是否運行。');
      } finally {
        setLoadingExchangeRates(false);
      }

      // Fetch Expenses
      try {
        setLoadingExpenses(true);
        const response = await fetch('http://localhost:3001/expenses');
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        setExpenses(data);
      } catch (error) {
        console.error('Error fetching expenses:', error);
        setExpensesError('無法獲取消費記錄。請檢查後端服務是否運行。');
      } finally {
        setLoadingExpenses(false);
      }
    };

    fetchInitialData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!item || !amount || isNaN(amount) || parseFloat(amount) <= 0) {
      alert('請輸入有效的項目和金額。');
      return;
    }

    const parsedAmount = parseFloat(amount);
    const rate = liveExchangeRates[selectedCurrency] || 1; 
    const baseAmount = parsedAmount * rate;

    try {
      const response = await fetch('http://localhost:3001/expenses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          purpose: item,
          amount: parsedAmount,
          currency: selectedCurrency,
          category,
          baseAmount,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const newExpense = await response.json();
      setExpenses([...expenses, newExpense]);

      setItem('');
      setAmount('');
      setSelectedCurrency('USD');
    } catch (error) {
      console.error('Error adding expense:', error);
      alert('無法新增消費記錄。請檢查後端服務是否運行。');
    }
  };

  const handleDeleteExpense = async (id) => {
    try {
      const response = await fetch(`http://localhost:3001/expenses/${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      setExpenses(expenses.filter(exp => exp.id !== id));
    } catch (error) {
      console.error('Error deleting expense:', error);
      alert('無法刪除消費記錄。請檢查後端服務是否運行。');
    }
  };

  const totalSpending = useMemo(() => {
    return expenses.reduce((sum, exp) => sum + exp.baseAmount, 0);
  }, [expenses]);

  const spendingByCategory = useMemo(() => {
    const categoryMap = {};
    expenses.forEach((exp) => {
      if (!categoryMap[exp.category]) {
        categoryMap[exp.category] = 0;
      }
      categoryMap[exp.category] += exp.baseAmount;
    });
    return categoryMap;
  }, [expenses]);

  return (
    <div className="container my-5">
      <h1 className="text-center mb-2">NMLAB's Vibe Coding Project</h1>

      <div className="text-center mb-4">
        <button 
          className="btn btn-info"
          onClick={() => setShowExchangeRatesModal(true)}
        >
          顯示即時匯率
        </button>
      </div>

      {/* Bootstrap Modal for Exchange Rates */}
      <div className={`modal fade ${showExchangeRatesModal ? 'show' : ''}`} style={{ display: showExchangeRatesModal ? 'block' : 'none' }} tabIndex="-1" role="dialog">
        <div className="modal-dialog" role="document">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">即時匯率查詢</h5>
              <button type="button" className="btn-close" onClick={() => setShowExchangeRatesModal(false)} aria-label="Close"></button>
            </div>
            <div className="modal-body">
              {loadingExchangeRates && <p>載入中...</p>}
              {exchangeRatesError && <p className="text-danger">錯誤: {exchangeRatesError}</p>}
              {!loadingExchangeRates && !exchangeRatesError && Object.keys(liveExchangeRates).length === 0 && (
                <p>無匯率資料。</p>
              )}
              {!loadingExchangeRates && !exchangeRatesError && Object.keys(liveExchangeRates).length > 0 && (
                <ul className="list-group mb-4">
                  {commonCurrencies.map(currency => (
                    <li key={currency} className="list-group-item d-flex justify-content-between align-items-center">
                      1 {currency} <span className="badge bg-primary rounded-pill">{liveExchangeRates[currency]?.toFixed(4)} TWD</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setShowExchangeRatesModal(false)}>關閉</button>
            </div>
          </div>
        </div>
      </div>
      {showExchangeRatesModal && <div className="modal-backdrop fade show"></div>}

      <p className="text-center mt-1">請輸入您的消費記錄：</p>
      <form onSubmit={handleSubmit} className="d-flex flex-wrap justify-content-center align-items-end mb-4">
        <div className="mb-2 me-2">
          <label htmlFor="itemInput" className="form-label visually-hidden">項目</label>
          <input
            type="text"
            id="itemInput"
            value={item}
            onChange={(e) => setItem(e.target.value)}
            placeholder="項目 (例如：午餐)"
            className="form-control"
            style={{ maxWidth: '200px' }}
          />
        </div>
        <div className="mb-2 me-2">
          <label htmlFor="amountInput" className="form-label visually-hidden">價錢</label>
          <input
            type="number"
            id="amountInput"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="價錢"
            className="form-control"
            style={{ maxWidth: '100px' }}
          />
        </div>
        <div className="mb-2 me-2">
          <label htmlFor="currencySelect" className="form-label visually-hidden">使用貨幣</label>
          <select
            id="currencySelect"
            value={selectedCurrency}
            onChange={(e) => setSelectedCurrency(e.target.value)}
            className="form-select"
            style={{ maxWidth: '120px' }}
          >
            {commonCurrencies.map((curr) => (
              <option key={curr} value={curr}>
                {curr}
              </option>
            ))}
          </select>
        </div>
        <div className="mb-2 me-2">
          <label htmlFor="categorySelect" className="form-label visually-hidden">類別</label>
          <select
            id="categorySelect"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="form-select"
            style={{ maxWidth: '120px' }}
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
        <div className="mb-2">
          <button type="submit" className="btn btn-primary">新增</button>
        </div>
      </form>

      <h2 className="text-center mt-4 mb-3">消費記錄</h2>
      {loadingExpenses && <p className="text-center">載入中...</p>}
      {expensesError && <p className="text-danger text-center">錯誤: {expensesError}</p>}
      {!loadingExpenses && !expensesError && expenses.length === 0 ? (
        <p className="text-center">目前沒有消費記錄。</p>
      ) : (
        <ul className="list-group mb-4" style={{ maxWidth: '600px', margin: '0 auto' }}>
          {expenses.map((exp) => (
            <li key={exp.id} className="list-group-item d-flex justify-content-between align-items-center">
              <div>
                {exp.purpose} - {exp.amount} {exp.currency} (約 {exp.baseAmount.toFixed(2)} TWD)
                <span className={`badge ${categoryColors[exp.category] || 'bg-secondary'} ms-2`}>類別: {exp.category}</span>
              </div>
              <button 
                className="btn btn-danger btn-sm"
                onClick={() => handleDeleteExpense(exp.id)}
              >
                刪除
              </button>
            </li>
          ))}
        </ul>
      )}

      <h2 className="text-center mt-4 mb-3">總花費：<span className="badge bg-success">{totalSpending.toFixed(2)} TWD</span></h2>

      <h2 className="text-center mt-4 mb-3">各類別花費</h2>
      {Object.keys(spendingByCategory).length === 0 ? (
        <p className="text-center">目前沒有類別花費記錄。</p>
      ) : (
        <ul className="list-group" style={{ maxWidth: '400px', margin: '0 auto' }}>
          {Object.entries(spendingByCategory).map(([cat, amount]) => (
            <li key={cat} className="list-group-item d-flex justify-content-between align-items-center">
              {cat}: <span className={`badge ${categoryColors[cat] || 'bg-info'} rounded-pill`}>{amount.toFixed(2)} TWD</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default App;
