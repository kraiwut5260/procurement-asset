"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { Card, EmptyState, PageHeader, Table, Td, Th } from "@/components/ui";

type Master = {
  categories: { code: string; name: string }[];
  types: { code: string; name: string }[];
  brands?: { code: string; name: string }[];
  units: { code: string; name: string }[];
  vendors: { code: string; name: string; phone: string | null; email: string | null }[];
  departments: { code: string; name: string }[];
  employees: {
    code: string;
    firstName: string;
    lastName: string;
    role: string;
    department: { name: string };
  }[];
};

export default function MasterPage() {
  const [data, setData] = useState<Master | null>(null);

  useEffect(() => {
    api<Master>("/api/master").then(setData).catch(console.error);
  }, []);

  if (!data) return <div className="text-sm text-muted">กำลังโหลด...</div>;

  return (
    <div>
      <PageHeader
        title="Master Data"
        description="ประเภทครุภัณฑ์ หน่วยนับ ผู้ขาย หน่วยงาน และพนักงาน"
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="border-b border-border px-4 py-3 font-display text-sm font-semibold">
            ประเภท / ชนิดครุภัณฑ์
          </div>
          <Table>
            <thead>
              <tr>
                <Th>Category</Th>
                <Th>Types</Th>
              </tr>
            </thead>
            <tbody>
              {data.categories.map((c) => (
                <tr key={c.code}>
                  <Td>
                    {c.code} — {c.name}
                  </Td>
                  <Td className="text-xs text-muted">
                    {data.types.map((t) => `${t.code} ${t.name}`).join(" · ")}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>

        <Card>
          <div className="border-b border-border px-4 py-3 font-display text-sm font-semibold">
            หน่วยนับ
          </div>
          {data.units.length === 0 ? (
            <EmptyState text="ไม่มีข้อมูล" />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>รหัส</Th>
                  <Th>ชื่อ</Th>
                </tr>
              </thead>
              <tbody>
                {data.units.map((u) => (
                  <tr key={u.code}>
                    <Td>{u.code}</Td>
                    <Td>{u.name}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>

        <Card>
          <div className="border-b border-border px-4 py-3 font-display text-sm font-semibold">
            ผู้ขาย (Vendor)
          </div>
          <Table>
            <thead>
              <tr>
                <Th>รหัส</Th>
                <Th>ชื่อ</Th>
                <Th>ติดต่อ</Th>
              </tr>
            </thead>
            <tbody>
              {data.vendors.map((v) => (
                <tr key={v.code}>
                  <Td>{v.code}</Td>
                  <Td>{v.name}</Td>
                  <Td className="text-xs text-muted">
                    {v.phone || "-"}
                    <br />
                    {v.email || "-"}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>

        <Card>
          <div className="border-b border-border px-4 py-3 font-display text-sm font-semibold">
            หน่วยงาน / พนักงาน
          </div>
          <Table>
            <thead>
              <tr>
                <Th>พนักงาน</Th>
                <Th>หน่วยงาน</Th>
                <Th>บทบาท</Th>
              </tr>
            </thead>
            <tbody>
              {data.employees.map((e) => (
                <tr key={e.code}>
                  <Td>
                    {e.code} {e.firstName} {e.lastName}
                  </Td>
                  <Td>{e.department.name}</Td>
                  <Td>{e.role}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      </div>
    </div>
  );
}
