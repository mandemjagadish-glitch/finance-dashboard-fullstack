import { useEffect, useState } from "react";
import "./App.css";

const API_URL = "http://127.0.0.1:8000";

function App() {
  const [transactions, setTransactions] = useState([]);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState("Income");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [editingId, setEditingId] = useState(null);
  const startEdit = (item) => {
  setEditingId(item.id);
  setName(item.name);
  setAmount(String(item.amount));
  setType(item.type);
};
  const updateTransaction = async (e) => {
  e.preventDefault();

  const value = Number(amount);

  if (
    !name.trim() ||
    !Number.isFinite(value) ||
    value <= 0 ||
    !/^\d+(\.\d{1,2})?$/.test(amount)
  ) {
    setError("Enter a valid name and amount.");
    return;
  }

  try {
    setError("");

    const response = await fetch(
      `${API_URL}/transactions/${editingId}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name: name.trim(),
          amount: value,
          type: type
        })
      }
    );

    if (!response.ok) {
      throw new Error("Failed to update transaction");
    }

    setEditingId(null);
    setName("");
    setAmount("");
    setType("Income");

    await fetchTransactions();
  } catch (err) {
    console.error(err);
    setError("Could not update transaction.");
  }
};

  // Fetch transactions from FastAPI
  const fetchTransactions = async () => {
    try {
      setError("");

      const response = await fetch(`${API_URL}/transactions`);

      if (!response.ok) {
        throw new Error("Failed to fetch transactions");
      }

      const data = await response.json();
      setTransactions(data);
    } catch (err) {
      console.error(err);
      setError("Unable to connect to FastAPI.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  // Calculate totals
  const income = transactions
    .filter((item) => item.type === "Income")
    .reduce((total, item) => total + Number(item.amount), 0);

  const expenses = transactions
    .filter((item) => item.type === "Expense")
    .reduce((total, item) => total + Number(item.amount), 0);

  const balance = income - expenses;
  const filteredTransactions = transactions.filter((item) => {
  const matchesSearch = item.name
    .toLowerCase()
    .includes(search.toLowerCase());

  const matchesFilter =
    filter === "All" || item.type === filter;

  return matchesSearch && matchesFilter;
});

  const total = income + expenses;

  const incomePercentage =
    total > 0 ? (income / total) * 100 : 0;

  const expensePercentage =
    total > 0 ? (expenses / total) * 100 : 0;

  const formatMoney = (value) =>
    `₹${Number(value).toLocaleString("en-IN")}`;

  // Add transaction
  const addTransaction = async (e) => {
    e.preventDefault();

    const value = Number(amount);

    if (!name.trim() || !Number.isFinite(value) || value <= 0) {
      setError("Enter a valid transaction name and amount.");
      return;
    }

    try {
      setError("");

      const response = await fetch(`${API_URL}/transactions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name: name.trim(),
          amount: value,
          type: type
        })
      });

      if (!response.ok) {
        throw new Error("Failed to add transaction");
      }

      setName("");
      setAmount("");

      await fetchTransactions();
    } catch (err) {
      console.error(err);
      setError("Could not add transaction.");
    }
  };

  // Delete transaction
  const deleteTransaction = async (id) => {
    try {
      setError("");

      const response = await fetch(
        `${API_URL}/transactions/${id}`,
        { method: "DELETE" }
      );

      if (!response.ok) {
        throw new Error("Failed to delete transaction");
      }

      await fetchTransactions();
    } catch (err) {
      console.error(err);
      setError("Could not delete transaction.");
    }
  };

  return (
  <div className="app-layout">

    <aside className="sidebar">
      <h2>💰 FinanceHub</h2>

      <nav>
        <a href="#dashboard">📊 Dashboard</a>
        <a href="#transactions">💳 Transactions</a>
        <a href="#analytics">📈 Analytics</a>
      </nav>

      <div className="sidebar-footer">
        <p>Finance Dashboard</p>
        <small>Built by Jagadish</small>
      </div>
    </aside>

    <main className="dashboard" id="dashboard">

      <h1>💰 Finance Dashboard</h1>
      <p>Welcome back, Jagadish!</p>

      {error && <p role="alert">{error}</p>}

      {/* Finance Cards */}
      <div className="cards">

        <div className="card">
          <h2>Total Balance</h2>
          <h1>{formatMoney(balance)}</h1>
        </div>

        <div className="card">
          <h2>Total Income</h2>
          <h1>{formatMoney(income)}</h1>
        </div>

        <div className="card">
          <h2>Total Expenses</h2>
          <h1>{formatMoney(expenses)}</h1>
        </div>

      </div>

      {/* Add Transaction */}

{/* Add / Update Transaction */}
<div className="transaction-form">

  <h2>
    {editingId === null
      ? "Add Transaction"
      : "Edit Transaction"}
  </h2>

  <form
    onSubmit={
      editingId === null
        ? addTransaction
        : updateTransaction
    }
  >

    <input
      type="text"
      placeholder="Transaction Name"
      value={name}
      onChange={(e) => setName(e.target.value)}
    />

    <input
      type="number"
      placeholder="Amount"
      min="0.01"
      step="0.01"
      value={amount}
      onChange={(e) => setAmount(e.target.value)}
    />

    <select
      value={type}
      onChange={(e) => setType(e.target.value)}
    >
      <option value="Income">Income</option>
      <option value="Expense">Expense</option>
    </select>

    <button type="submit">
      {editingId === null
        ? "Add Transaction"
        : "Update Transaction"}
    </button>

    {editingId !== null && (
      <button
        type="button"
        onClick={() => {
          setEditingId(null);
          setName("");
          setAmount("");
          setType("Income");
          setError("");
        }}
      >
        Cancel
      </button>
    )}

  </form>
</div>


      {/* Recent Transactions */}
      <div className="transactions" id="transactions">

        <h2>Recent Transactions</h2>
<div className="search-filter">

  <input
    type="text"
    placeholder="Search transactions..."
    value={search}
    onChange={(e) => setSearch(e.target.value)}
  />

  <select
    value={filter}
    onChange={(e) => setFilter(e.target.value)}
  >
    <option value="All">All Transactions</option>
    <option value="Income">Income</option>
    <option value="Expense">Expense</option>
  </select>

</div>


        {loading ? (
          <p>Loading transactions...</p>
        ) : (
          <div className="table-wrapper">

            <table>
              <thead>
                <tr>
                  <th>Transaction</th>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredTransactions.map((item) => (
                  <tr key={item.id}>
                    <td>{item.name}</td>
                    <td>{item.type}</td>
                    <td>{formatMoney(item.amount)}</td>

<td>
  <button
    className="edit-btn"
    onClick={() => startEdit(item)}
  >
    Edit
  </button>

  <button
    className="delete-btn"
    onClick={() => deleteTransaction(item.id)}
  >
    Delete
  </button>
</td>


                  </tr>
                ))}
              </tbody>
            </table>

            {transactions.length === 0 && (
              <p>No transactions yet.</p>
            )}

          </div>
        )}

      </div>

      {/* Income vs Expenses Chart */}
      <div className="chart-section" id="analytics">

        <h2>Income vs Expenses</h2>

        <div className="chart-item">
          <p>Income: {incomePercentage.toFixed(1)}%</p>

          <div className="progress-bar">
            <div
              className="income-progress"
              style={{ width: `${incomePercentage}%` }}
            ></div>
          </div>
        </div>

        <div className="chart-item">
          <p>Expenses: {expensePercentage.toFixed(1)}%</p>

          <div className="progress-bar">
            <div
              className="expense-progress"
              style={{ width: `${expensePercentage}%` }}
            ></div>
          </div>
        </div>

      </div>

    </main>
  </div>
);
}

export default App;
