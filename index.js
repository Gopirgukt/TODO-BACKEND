// index.js
const express = require("express");
const cors = require("cors");
const { v4: uuidv4 } = require("uuid");
const db = require("./database");

const app = express();
const PORT = process.env.PORT || 5000;

// Allow only your frontend origin (safer than '*')
app.use(cors({ origin: "http://localhost:3000" }));
app.use(express.json());

// GET /todos
app.get("/todos", (req, res) => {
  db.all("SELECT id, text, completed FROM todos", [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    const todos = rows.map((r) => ({ ...r, completed: !!r.completed }));
    res.json(todos);
  });
});

// POST /todos
app.post("/todos", (req, res) => {
  const { text, completed } = req.body;
  if (!text || text.trim() === "") {
    return res.status(400).json({ error: "Text is required" });
  }
  const id = uuidv4();
  const comp = completed ? 1 : 0;
  db.run(
    "INSERT INTO todos (id, text, completed) VALUES (?, ?, ?)",
    [id, text, comp],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.status(201).json({ id, text, completed: !!comp });
    }
  );
});

// PUT /todos/:id  (update completed or text)
app.put("/todos/:id", (req, res) => {
  const { id } = req.params;
  const { completed, text } = req.body;

  // build dynamic update fields
  const fields = [];
  const values = [];

  if (typeof completed !== "undefined") {
    fields.push("completed = ?");
    values.push(completed ? 1 : 0);
  }
  if (typeof text !== "undefined") {
    if (text.trim() === "")
      return res.status(400).json({ error: "Text cannot be empty" });
    fields.push("text = ?");
    values.push(text);
  }

  if (fields.length === 0) {
    return res.status(400).json({ error: "No fields to update" });
  }

  values.push(id); // for WHERE

  const sql = `UPDATE todos SET ${fields.join(", ")} WHERE id = ?`;
  db.run(sql, values, function (err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0)
      return res.status(404).json({ error: "Todo not found" });

    // Return updated row
    db.get(
      "SELECT id, text, completed FROM todos WHERE id = ?",
      [id],
      (err2, row) => {
        if (err2) return res.status(500).json({ error: err2.message });
        res.json({ ...row, completed: !!row.completed });
      }
    );
  });
});

// DELETE /todos/:id
app.delete("/todos/:id", (req, res) => {
  const { id } = req.params;
  db.run("DELETE FROM todos WHERE id = ?", [id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0)
      return res.status(404).json({ error: "Todo not found" });
    res.status(204).send();
  });
});

app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});
