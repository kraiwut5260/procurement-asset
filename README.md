# AssetProcure — ระบบจัดซื้อครุภัณฑ์

Workflow: **PR → Budget Check → Approval → RFQ → Quotation Compare → PO → GR → Asset**

## Tech stack

- Next.js (App Router) + TypeScript + Tailwind
- JSON file store (`data/db.json`) — ไม่ใช้ Prisma
- REST API ภายใต้ `/api/*`

## เริ่มใช้งาน

```bash
cd procurement-asset
npm install
npm run db:reset
npm run dev
```

เปิด [http://localhost:3000](http://localhost:3000)

## หน้าจอหลัก

| หน้า | path |
|------|------|
| Dashboard | `/` |
| Master Data | `/master` |
| Budget | `/budget` |
| Purchase Request | `/pr` |
| Approval | `/approvals` |
| RFQ / Quotation | `/rfq` |
| Purchase Order | `/po` |
| Goods Receiving | `/gr` |
| Asset Registration | `/assets` |
| Invoice | `/invoice` |
| Payment | `/payment` |

## ตัวอย่าง flow

1. สร้าง PR ที่ `/pr/new` แล้วกดส่งอนุมัติ
2. อนุมัติที่ `/approvals`
3. สร้าง RFQ → ส่ง → รับใบเสนอราคา → เลือกผู้ขาย
4. สร้าง PO → อนุมัติ → ส่งผู้ขาย
5. ตรวจรับที่ `/gr/new` (รองรับ partial + serial ไม่ซ้ำ)
6. ขึ้นทะเบียนครุภัณฑ์ที่ `/assets` แล้วส่งต่อ Asset Management
7. สร้าง Invoice → Verify (3-way) → อนุมัติ → Payment

## Business rules ที่ใส่ไว้แล้ว

- ตรวจงบประมาณก่อนสร้าง/ส่ง PR
- PO อ้างอิงเฉพาะ PR ที่ `APPROVED`
- GR รับหลายครั้งได้ แต่ยอดสะสมไม่เกินจำนวนสั่ง
- Serial Number ห้ามซ้ำ
- ขึ้นทะเบียน Asset เฉพาะรายการที่ตรวจรับผ่าน
- ชำระเงินต้องผ่าน 3-way match (PO / GR / Invoice)
- Audit log ทุก create/submit/approve/select/pay/handoff
