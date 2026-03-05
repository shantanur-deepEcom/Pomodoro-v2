import express from "express";
import cors from "cors";
import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

app.post("/", async (req, res) => {
  try {
    const { task, start_time, end_time } = req.body;

    console.log(req.body);

    const [result] = await db.execute(
      "INSERT INTO pomodoro (task, start_time, end_time) VALUES (?, ?, ?)",
      [task, start_time, end_time]
    );

    res.json({
      message: "Saved",
      insertId: result.insertId,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "DB error" });
  }
});

app.get("/tasks", async (req, res) => {
  try {
    const { start, end } = req.query;

    // If no filter, return all
    if (!start || !end) {
      const [rows] = await db.execute(
        "SELECT * FROM pomodoro ORDER BY id DESC"
      );
      return res.json(rows);
    }

    // Convert dates to full-day datetime boundaries
    const startDt = `${start} 00:00:00`;
    const endDt = `${end} 23:59:59`;

    const [rows] = await db.execute(
      `SELECT * FROM pomodoro
       WHERE start_time BETWEEN ? AND ?
       ORDER BY id DESC`,
      [startDt, endDt]
    );

    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "DB error", details: err.message });
  }
});

app.listen(3000, () => {
  console.log("Server running on 3000");
});