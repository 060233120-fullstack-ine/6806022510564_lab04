// ทุกฟังก์ชันที่คุยกับ API อยู่ไฟล์นี้ที่เดียว component ไม่เรียก fetch เอง
// อย่าลืม export หน้าฟังก์ชัน
//
// CP1
//   - getItems(): Promise<Equipment[]>   GET /api/items
//     ตรวจ res.ok ถ้าไม่ใช่ให้ throw new Error(`โหลดไม่สำเร็จ (${res.status})`)
//
// CP3 (ถ้า res.ok เป็น false ให้ throw ข้อความจาก server คือ body.message)
//   - addRequest(name)              POST   /api/items             ส่ง { name }
//   - borrowRequest(id, userId)     POST   /api/items/:id/borrow  ส่ง { userId }
//   - returnRequest(id)             POST   /api/items/:id/return
//   - removeRequest(id)             DELETE /api/items/:id
//   ทำสำเร็จแล้ว server ตอบ 204 ไม่มีเนื้อหา (ยกเว้นเพิ่ม) จึงไม่ต้อง res.json()

import type { Equipment } from "./types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isEquipment(value: unknown): value is Equipment {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "number" &&
    typeof value.name === "string" &&
    (value.status === "available" || value.status === "borrowed") &&
    (value.borrowedBy === undefined || typeof value.borrowedBy === "string")
  );
}

async function ensureOk(res: Response, fallback: string): Promise<void> {
  if (res.ok) return;
  let message = `${fallback} (${res.status})`;
  try {
    const body: unknown = await res.json();
    if (isRecord(body) && typeof body.message === "string" && body.message !== "") {
      message = body.message;
    }
  } catch {
    // ไม่มีเนื้อหา JSON ในคำตอบ error ให้ใช้ข้อความเริ่มต้น
  }
  throw new Error(message);
}

export async function getItems(): Promise<Equipment[]> {
  const res = await fetch("/api/items");
  if (!res.ok) {
    throw new Error(`โหลดไม่สำเร็จ (${res.status})`);
  }
  const data: unknown = await res.json();
  if (!Array.isArray(data)) {
    throw new Error("ข้อมูลจาก server ไม่ถูกต้อง");
  }
  const items: Equipment[] = [];
  for (const entry of data) {
    if (!isEquipment(entry)) {
      throw new Error("ข้อมูลอุปกรณ์จาก server ไม่ถูกต้อง");
    }
    items.push(entry);
  }
  return items;
}

export async function addRequest(name: string): Promise<void> {
  const res = await fetch("/api/items", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  await ensureOk(res, "เพิ่มไม่สำเร็จ");
}

export async function borrowRequest(id: number, userId: string): Promise<void> {
  const res = await fetch(`/api/items/${id}/borrow`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId }),
  });
  await ensureOk(res, "ยืมไม่สำเร็จ");
}

export async function returnRequest(id: number): Promise<void> {
  const res = await fetch(`/api/items/${id}/return`, {
    method: "POST",
  });
  await ensureOk(res, "คืนไม่สำเร็จ");
}

export async function removeRequest(id: number): Promise<void> {
  const res = await fetch(`/api/items/${id}`, {
    method: "DELETE",
  });
  await ensureOk(res, "ลบไม่สำเร็จ");
}
