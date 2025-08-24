const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const bodyParser = require("body-parser");

const app = express();
app.use(cors());
app.use(bodyParser.json());

// Kết nối MySQL
const db = mysql.createConnection({
  host: "localhost",
  user: "root", // user mặc định XAMPP
  password: "", // nếu có mật khẩu thì thêm
  database: "hospital_db",
});

db.connect((err) => {
  if (err) {
    console.error("MySQL connection error:", err);
  } else {
    console.log("MySQL connected!");
  }
});

// API lấy danh sách lịch hẹn
app.get("/appointments", (req, res) => {
  db.query("SELECT * FROM appointments", (err, results) => {
    if (err) res.status(500).send(err);
    else res.json(results);
  });
});

// API thêm lịch hẹn
app.post("/appointments", (req, res) => {
  const data = req.body;
  const sql =
    "INSERT INTO appointments (patientName, patientId, phone, department, doctor, date, time, status, symptoms) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";
  db.query(
    sql,
    [
      data.patientName,
      data.patientId,
      data.phone,
      data.department,
      data.doctor,
      data.date,
      data.time,
      "pending",
      data.symptoms,
    ],
    (err, result) => {
      if (err) res.status(500).send(err);
      else res.json({ id: result.insertId, ...data, status: "pending" });
    }
  );
});

// API cập nhật trạng thái
app.put("/appointments/:id/status", (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  db.query(
    "UPDATE appointments SET status=? WHERE id=?",
    [status, id],
    (err) => {
      if (err) res.status(500).send(err);
      else res.json({ message: "Status updated" });
    }
  );
});

// API cập nhật hồ sơ khám bệnh
app.put("/appointments/:id/record", (req, res) => {
  const { id } = req.params;
  const { diagnosis, prescription } = req.body;
  db.query(
    "UPDATE appointments SET diagnosis=?, prescription=?, status='completed' WHERE id=?",
    [diagnosis, prescription, id],
    (err) => {
      if (err) res.status(500).send(err);
      else res.json({ message: "Record updated" });
    }
  );
});

// Start server
app.listen(5000, () => {
  console.log("Server is running on http://localhost:5000");
});
