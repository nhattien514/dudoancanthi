import { Router, Request, Response } from "express";
import pool from "../db";

const router = Router();

// GET /api/spin/check?phone=...
router.get("/check", async (req: Request, res: Response) => {
  const { phone } = req.query;
  if (!phone || typeof phone !== "string") {
    res.status(400).json({ success: false, error: "phone required" });
    return;
  }
  try {
    const result = await pool.query(
      "SELECT id FROM spin_results WHERE phone = $1",
      [phone]
    );
    res.json({ alreadySpun: result.rows.length > 0 });
  } catch (err) {
    res.status(500).json({ success: false, error: "Lỗi kiểm tra" });
  }
});

// POST /api/spin
router.post("/", async (req: Request, res: Response) => {
  const { phone, prizeIndex, prizeName } = req.body;
  if (!phone || prizeIndex === undefined || !prizeName) {
    res.status(400).json({ success: false, error: "phone, prizeIndex, prizeName required" });
    return;
  }
  try {
    const result = await pool.query(
      `INSERT INTO spin_results (phone, prize_index, prize_name)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [phone, Number(prizeIndex), String(prizeName)]
    );
    res.status(201).json({ success: true, id: result.rows[0].id });
  } catch (err) {
    if ((err as NodeJS.ErrnoException & { code?: string }).code === "23505") {
      res.status(409).json({ success: false, error: "Số điện thoại này đã tham gia quay thưởng." });
      return;
    }
    res.status(500).json({ success: false, error: "Lỗi lưu kết quả" });
  }
});

// POST /api/spin/register
router.post("/register", async (req: Request, res: Response) => {
  const { phone, fullName } = req.body;
  if (!phone || !fullName) {
    res.status(400).json({ success: false, error: "phone, fullName required" });
    return;
  }
  try {
    const result = await pool.query(
      `UPDATE spin_results
       SET full_name = $1, registered_at = now()
       WHERE phone = $2
       RETURNING id`,
      [String(fullName), String(phone)]
    );
    if (result.rows.length === 0) {
      res.status(404).json({ success: false, error: "Không tìm thấy kết quả quay" });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: "Lỗi cập nhật" });
  }
});

// GET /api/spin/winners — danh sách người đã đăng ký nhận thưởng
router.get("/winners", async (_req: Request, res: Response) => {
  try {
    const result = await pool.query(
      `SELECT full_name, phone, prize_name, prize_index, registered_at
       FROM spin_results
       WHERE full_name IS NOT NULL
       ORDER BY registered_at DESC`
    );
    res.json({ winners: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, error: "Lỗi tải danh sách" });
  }
});

export default router;
