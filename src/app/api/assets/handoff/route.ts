import { ok, fail, readJson } from "@/lib/api";
import { writeAudit } from "@/lib/audit";
import { db, hydrateSerialDeep, save } from "@/lib/db";

type Body = {
  asset_ids: number[];
  user_id?: number;
  target_system?: string;
};

export async function POST(req: Request) {
  const body = await readJson<Body>(req);
  if (!body.asset_ids?.length) return fail("ต้องระบุ asset_ids");

  const data = db();
  const assets = data.receivingSerials.filter(
    (s) => body.asset_ids.includes(s.id) && s.status === "REGISTERED"
  );

  if (!assets.length) return fail("ไม่มีครุภัณฑ์สถานะ REGISTERED ที่จะส่งต่อ");

  for (const a of assets) a.status = "HANDED_OFF";
  save();

  const payload = assets.map((a) => {
    const deep = hydrateSerialDeep(a);
    return {
      asset_code: a.assetCode,
      qr_code: a.qrCode,
      serial_no: a.serialNo,
      item_name: deep.grDetail?.itemName,
      department: deep.grDetail?.gr?.po?.pr?.department?.name,
      vendor: deep.grDetail?.gr?.po?.vendor?.name,
      po_no: deep.grDetail?.gr?.po?.poNo,
      gr_no: deep.grDetail?.gr?.grNo,
      target_system: body.target_system || "ASSET_MANAGEMENT",
      handed_off_at: new Date().toISOString(),
    };
  });

  await writeAudit({
    entityType: "ASSET",
    entityId: assets[0].id,
    action: "HANDOFF",
    userId: body.user_id,
    afterData: { count: payload.length, target: body.target_system || "ASSET_MANAGEMENT" },
  });

  return ok({
    handed_off: payload.length,
    target_system: body.target_system || "ASSET_MANAGEMENT",
    payload,
  });
}
