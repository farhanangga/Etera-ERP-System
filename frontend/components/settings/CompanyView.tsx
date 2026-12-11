"use client";

import { useState } from "react";
import { useApp } from "@/components/dashboard/app-context";
import { sendApi } from "@/lib/client-api";
import { useRouter } from "next/navigation";
import { Field, fieldCls } from "@/components/ui/Modal";
import { ErrorNote, SaveBar, SettingsPage, Toast, Card, sameJson, useToast } from "./parts";
import type { CompanyData, CompanySettings } from "./types";

const EMAIL_RE = /^\S+@\S+\.\S+$/;

function CompanyForm({ data }: { data: CompanyData }) {
  const { updateUser } = useApp();
  const router = useRouter();
  const { toast, setToast } = useToast();

  const initialCompany: CompanySettings = { ...data.company };
  const [company, setCompany] = useState(initialCompany);
  const [companyDraft, setCompanyDraft] = useState(initialCompany);
  const [companyErr, setCompanyErr] = useState<string>();

  async function saveCompany(e: { preventDefault(): void }) {
    e.preventDefault();
    const c = companyDraft;
    if (!c.name.trim()) return setCompanyErr("Enter the business name.");
    if (c.email.trim() && !EMAIL_RE.test(c.email.trim())) return setCompanyErr("Enter a valid business email.");
    if (!Number.isFinite(c.taxRate) || c.taxRate < 0 || c.taxRate > 100) return setCompanyErr("Tax rate must be between 0 and 100.");
    if (!c.invoicePrefix.trim()) return setCompanyErr("Enter an invoice prefix, e.g. INV.");
    const next = { ...c, name: c.name.trim(), address: c.address.trim(), phone: c.phone.trim(), email: c.email.trim(), taxId: c.taxId.trim(), invoicePrefix: c.invoicePrefix.trim().toUpperCase() };
    const res = await sendApi("PUT", "settings/company", next);
    if (!res.ok) return setCompanyErr(res.message);
    setCompany(next);
    setCompanyDraft(next);
    setCompanyErr(undefined);
    updateUser({ company: next.name }); // nama perusahaan di sidebar ikut berubah
    router.refresh();
    setToast("Company details saved");
  }

  const companyDirty = !sameJson(company, companyDraft);

  return (
    <>
      <Card title="Company details" text="Used on invoices, purchase orders, and reports.">
        <form onSubmit={saveCompany} noValidate className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="c-name" label="Business name">
              <input id="c-name" value={companyDraft.name} onChange={(e) => setCompanyDraft({ ...companyDraft, name: e.target.value })} className={fieldCls(!!companyErr && !companyDraft.name.trim())} />
            </Field>
            <Field id="c-taxid" label="Tax ID / NPWP (optional)">
              <input id="c-taxid" value={companyDraft.taxId} onChange={(e) => setCompanyDraft({ ...companyDraft, taxId: e.target.value })} placeholder="00.000.000.0-000.000" className={fieldCls()} />
            </Field>
          </div>
          <Field id="c-address" label="Address">
            <textarea id="c-address" rows={2} value={companyDraft.address} onChange={(e) => setCompanyDraft({ ...companyDraft, address: e.target.value })} className={`${fieldCls()} h-auto resize-none py-3`} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="c-phone" label="Business phone (optional)">
              <input id="c-phone" value={companyDraft.phone} onChange={(e) => setCompanyDraft({ ...companyDraft, phone: e.target.value })} inputMode="tel" className={fieldCls()} />
            </Field>
            <Field id="c-email" label="Business email (optional)">
              <input id="c-email" type="email" value={companyDraft.email} onChange={(e) => setCompanyDraft({ ...companyDraft, email: e.target.value })} className={fieldCls(!!companyErr && !!companyDraft.email && !EMAIL_RE.test(companyDraft.email))} />
            </Field>
          </div>

          <div className="mt-2 border-t border-[color:var(--ink)]/10 pt-5">
            <h3 className="text-sm font-black">Billing defaults</h3>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field id="c-currency" label="Currency">
              <select id="c-currency" value={companyDraft.currency} onChange={(e) => setCompanyDraft({ ...companyDraft, currency: e.target.value })} className={`${fieldCls()} cursor-pointer`}>
                <option value="IDR">IDR – Rupiah</option>
              </select>
            </Field>
            <Field id="c-tz" label="Time zone">
              <select id="c-tz" value={companyDraft.timezone} onChange={(e) => setCompanyDraft({ ...companyDraft, timezone: e.target.value })} className={`${fieldCls()} cursor-pointer`}>
                {data.timezones.map((z) => (
                  <option key={z.value} value={z.value}>
                    {z.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="c-tax" label="Tax rate / PPN (%)">
              <input id="c-tax" type="number" min={0} max={100} step="0.1" inputMode="decimal" value={Number.isNaN(companyDraft.taxRate) ? "" : companyDraft.taxRate} onChange={(e) => setCompanyDraft({ ...companyDraft, taxRate: e.target.value === "" ? NaN : Number(e.target.value) })} className={fieldCls(!!companyErr && !(companyDraft.taxRate >= 0 && companyDraft.taxRate <= 100))} />
            </Field>
            <Field id="c-prefix" label="Invoice prefix" hint={`e.g. ${companyDraft.invoicePrefix.trim().toUpperCase() || "INV"}-2201`}>
              <input id="c-prefix" maxLength={8} value={companyDraft.invoicePrefix} onChange={(e) => setCompanyDraft({ ...companyDraft, invoicePrefix: e.target.value })} className={`${fieldCls(!!companyErr && !companyDraft.invoicePrefix.trim())} uppercase`} />
            </Field>
          </div>

          <ErrorNote>{companyErr}</ErrorNote>
          <SaveBar dirty={companyDirty} onReset={() => (setCompanyDraft(company), setCompanyErr(undefined))} />
        </form>
      </Card>
      <Toast message={toast} />
    </>
  );
}

export default function CompanyView({ data }: { data: CompanyData }) {
  return (
    <SettingsPage title="Company" text="Your business details and billing defaults." perm="settings:company">
      <CompanyForm data={data} />
    </SettingsPage>
  );
}
